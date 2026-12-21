"""Build per-game derived outputs (LOCAL ONLY: data/derived/ is gitignored; source rights for public display unresolved)."""
from __future__ import annotations
import argparse, json, os
import pandas as pd
from .normalize import load_game_raw, normalize_game
from .validate import validate_events, cross_check, count_crosscheck
from .detect_stories import detect_all, DETECTOR_VERSION
from .rank_stories import rank_stories, RANKING_VERSION
from .narrate import narrate, verify_all

def teams_of(meta):
    return {k: meta[k] for k in ("home_team_id", "away_team_id", "home_abbr", "away_abbr")}

def build_stories(ev, teams):
    st = detect_all(ev, teams); rank_stories(st); narrate(st); return st

EVENT_COLS = ["event_id", "sequence", "period", "clock_remaining_s", "elapsed_s", "event_type", "event_subtype", "team_abbr", "player_id", "player_name", "points", "shot_result", "shot_value", "home_score_after", "away_score_after", "x", "y"]

def assemble(ev, meta, checks, stories, ver, public_export_permitted):
    """Derived-game dict shared by the real-data build and the synthetic demo build."""
    quality = {"checks": checks, "n_events": int(len(ev)), "events_by_type": ev.event_type.value_counts().to_dict(),
               "missing_rate": {k: round(float(v), 3) for k, v in ev[["player_id", "team_id", "x", "y", "shot_result"]].isna().mean().items()},
               "player_attribution": f"{int(ev.player_id.notna().sum())}/{len(ev)}", "fg_located": f"{int(ev.x.notna().sum())}/{int(ev.event_type.isin(['2pt','3pt']).sum())}",
               "periods": int(ev.period.max())}
    return {"schema_version": "0.1.0", "game": {**meta, "public_export_permitted": public_export_permitted}, "versions": {"detector": DETECTOR_VERSION, "ranking": RANKING_VERSION},
            "events": json.loads(ev[EVENT_COLS].to_json(orient="records")), "stories": stories, "verification": ver, "quality": quality}

def build(raw_dir, game_id, out_dir):
    raw = load_game_raw(os.path.join(raw_dir, "cdnnba_2024.csv"), game_id)
    ev, meta = normalize_game(raw)
    checks = validate_events(ev, meta, raw)
    hard = [c["name"] for c in checks if c["severity"] == "hard" and not c["passed"]]
    if hard: raise SystemExit(f"game {game_id} blocked: hard validation failures {hard}")
    sh = pd.concat([c[c.GAME_ID == game_id] for c in pd.read_csv(os.path.join(raw_dir, "shotdetail_2024.csv"), chunksize=200_000, low_memory=False)])
    meta["game_date"] = str(sh.GAME_DATE.iloc[0]) if len(sh) else None
    nb = pd.concat([c[c.GAME_ID == game_id] for c in pd.read_csv(os.path.join(raw_dir, "nbastats_2024.csv"), usecols=["GAME_ID", "EVENTNUM", "EVENTMSGTYPE", "SCORE"], chunksize=200_000, low_memory=False)])
    checks += cross_check(ev, meta, nb, sh) + count_crosscheck(ev, nb)
    teams = teams_of(meta); stories = build_stories(ev, teams); ver = verify_all(stories, ev, teams)
    os.makedirs(out_dir, exist_ok=True)
    out = assemble(ev, meta, checks, stories, ver, public_export_permitted=False)
    p = os.path.join(out_dir, f"{game_id}.json"); json.dump(out, open(p, "w"), default=str)
    return stories, ver, ev, p

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--raw-dir", required=True); ap.add_argument("--game-id", type=int, required=True); ap.add_argument("--out", default="data/derived")
    a = ap.parse_args(); st, ver, ev, p = build(a.raw_dir, a.game_id, a.out)
    print(f"{p}: {len(st)} stories, {sum(len(s['snapshots']) for s in st)} snapshots; verification {ver['checked']} checked / {ver['failed']} failed")
