"""Phase 0 preflight: normalize + validate one real game and print the report. Local-only (reads data/raw)."""
from __future__ import annotations
import argparse, json, hashlib, os, sys
import pandas as pd
from .normalize import load_game_raw, normalize_game, NORMALIZATION_VERSION
from .validate import validate_events, cross_check

def sha256(path):
    h = hashlib.sha256()
    with open(path, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""): h.update(b)
    return h.hexdigest()

def main(argv=None):
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw-dir", required=True); ap.add_argument("--game-id", type=int, required=True)
    ap.add_argument("--out", default=None)
    a = ap.parse_args(argv)
    cdn = os.path.join(a.raw_dir, "cdnnba_2024.csv")
    raw = load_game_raw(cdn, a.game_id)
    ev, meta = normalize_game(raw)
    nb = pd.concat([c[c.GAME_ID == a.game_id] for c in pd.read_csv(os.path.join(a.raw_dir, "nbastats_2024.csv"), chunksize=200_000, low_memory=False)])
    sh = pd.concat([c[c.GAME_ID == a.game_id] for c in pd.read_csv(os.path.join(a.raw_dir, "shotdetail_2024.csv"), chunksize=200_000, low_memory=False)])
    checks = validate_events(ev, meta, raw) + cross_check(ev, meta, nb, sh)
    date = str(sh.GAME_DATE.iloc[0]) if len(sh) else None
    rep = {
        "game": {**meta, "game_date": date},
        "counts": {"events": len(ev), "by_type": ev.event_type.value_counts().to_dict(), "periods": meta["periods"],
                   "first_event": {k: (None if pd.isna(v) else v) for k, v in ev.iloc[0][["event_id","period","clock_remaining_s","event_type"]].items()},
                   "last_event": {k: (None if pd.isna(v) else v) for k, v in ev.iloc[-1][["event_id","period","clock_remaining_s","event_type"]].items()}},
        "missing_rate_canonical": ev.isna().mean().round(3).to_dict(),
        "capabilities": {
            "scoring_state": "supported",
            "player_attribution": f"{int(ev.player_id.notna().sum())}/{len(ev)} events have player_id",
            "shot_coordinates": f"{int(ev.x.notna().sum())}/{int(ev.event_type.isin(['2pt','3pt']).sum())} field goals located",
            "possession_ids": "NOT in source (only possession_team_id indicator)",
            "substitutions": f"{int((ev.event_type=='substitution').sum())} events (in/out per player); starters not listed -> lineups NOT reliably derivable from this file alone",
        },
        "checks": checks,
        "hard_failures": [c["name"] for c in checks if c["severity"] == "hard" and not c["passed"]],
        "provenance": {"source_file": "cdnnba_2024.tar.xz", "extracted_csv_sha256": sha256(cdn), "normalization_version": NORMALIZATION_VERSION},
    }
    s = json.dumps(rep, indent=2, default=str)
    if a.out: open(a.out, "w").write(s)
    print(s)

if __name__ == "__main__":
    main()
