"""SYNTHETIC demo game generator.

Everything here is fictional: teams STF/GRC, players are jersey numbers, events are produced by a seeded
random process. It exists so the product can be demonstrated publicly without any third-party data.
It is never presented as real basketball. The raw rows follow the same schema as the real feed so the game
goes through the *identical* normalize -> validate -> detect -> rank -> narrate -> verify pipeline.

The storyline is scripted through a 'heat' schedule (shooting-probability offsets) and the seed was chosen
by search so the generated game shows a comeback; see find_seed() and DEMO_SEED.
"""
from __future__ import annotations
import argparse, json, math, os, random
import numpy as np
import pandas as pd
from .normalize import normalize_game
from .validate import validate_events
from .build_game import assemble, build_stories, teams_of
from .narrate import verify_all

GENERATOR_VERSION = "0.1.0"
GAME_ID = 99000001
HOME, AWAY = ("STF", 9000001), ("GRC", 9000002)
TEAM_NAMES = {"STF": "Stamford Knights", "GRC": "Greenwich Cardinals"}  # fictional clubs; not any real organization
DEMO_SEED = 63  # first seed meeting meets_story_criteria(), found with `python -m pipeline.synthetic --find`
REAL_NBA_TRICODES = set("ATL BOS BKN CHA CHI CLE DAL DEN DET GSW HOU IND LAC LAL MEM MIA MIL MIN NOP NYK OKC ORL PHI PHX POR SAC SAS TOR UTA WAS".split())

ROSTER = {  # jersey numbers and usage weights (no names)
    "STF": ([3, 11, 7, 23, 15, 5, 9, 30], [0.24, 0.20, 0.17, 0.15, 0.10, 0.06, 0.05, 0.03]),
    "GRC": ([1, 8, 14, 22, 4, 12, 31, 0], [0.26, 0.19, 0.16, 0.14, 0.10, 0.07, 0.05, 0.03]),
}

def pid(team, num): return (900100 if team == "STF" else 900200) + num + 1

def heat(team, period, rem):
    """Shooting-probability offset that scripts the storyline (home STF leads early, GRC surges, STF comes back late)."""
    if team == "STF":
        if period == 1: return 0.10 if rem > 360 else 0.0
        if period == 2: return -0.04
        if period == 3: return -0.12
        return 0.16 if rem <= 600 else -0.08
    if period == 1: return -0.05
    if period == 2: return 0.12 if rem <= 360 else 0.0
    if period == 3: return 0.14 if rem > 240 else 0.0
    return -0.14 if rem <= 600 else 0.0

def _clock(rem): return f"PT{int(rem // 60):02d}M{rem % 60:05.2f}S"

def _shot_xy(rng, kind):
    """Fictional shot location in tenths of feet, basket at origin; geometry matches real court lines."""
    if kind == "3pt":
        if rng.random() < 0.24:  # corner three
            return rng.choice([-1, 1]) * rng.uniform(222, 245), rng.uniform(-30, 80)
        phi = math.radians(rng.uniform(-72, 72)); r = rng.uniform(242, 275)
        x, y = r * math.sin(phi), r * math.cos(phi)
        if abs(x) > 245: x = math.copysign(245, x)
        return x, max(y, 95.0)
    zone = rng.random()
    if zone < 0.45: phi = rng.uniform(0, 2 * math.pi); r = rng.uniform(0, 35); return r * math.cos(phi), abs(r * math.sin(phi)) - 5
    if zone < 0.70: return rng.uniform(-75, 75), rng.uniform(40, 130)
    phi = math.radians(rng.uniform(-75, 75)); r = rng.uniform(85, 215); return r * math.sin(phi), r * math.cos(phi)

def generate_raw(seed: int) -> pd.DataFrame:
    rng = random.Random(seed); rows = []; n = 0; sc = {"STF": 0, "GRC": 0}

    def add(period, rem, typ, sub=None, team=None, num=None, result=None, xy=None, poss=0):
        nonlocal n; n += 1
        t = team; rows.append(dict(
            gameId=GAME_ID, actionNumber=n, orderNumber=n * 10, period=period, clock=_clock(rem), actionType=typ, subType=sub,
            teamId=(HOME[1] if t == "STF" else AWAY[1]) if t else None, teamTricode=t, personId=pid(t, num) if (t and num is not None) else 0,
            playerNameI=f"{t} #{num}" if (t and num is not None) else None, shotResult=result,
            scoreHome=sc["STF"], scoreAway=sc["GRC"], xLegacy=round(xy[0]) if xy else None, yLegacy=round(xy[1]) if xy else None,
            shotDistance=round(math.hypot(*xy) / 10, 1) if xy else None, possession=poss, edited="synthetic"))

    def shooter(team):
        nums, w = ROSTER[team]; return rng.choices(nums, weights=w)[0]

    for period in range(1, 5):
        rem = 720.0; add(period, rem, "period", "start")
        off = "STF" if period in (1, 4) else "GRC"
        while rem > 0.5:
            d = rng.uniform(7, 23)
            if rem - d < 0.5: d = rem
            rem = max(0.0, rem - d); de = "GRC" if off == "STF" else "STF"; poss = HOME[1] if off == "STF" else AWAY[1]
            r = rng.random(); num = shooter(off)
            if r < 0.12:
                add(period, rem, "turnover", rng.choice(["bad pass", "lost ball", "traveling"]), off, num, poss=poss); off = de
            elif r < 0.22:
                add(period, rem, "foul", "personal", de, shooter(de), poss=poss)
                last_made = False
                for i in (1, 2):
                    made = rng.random() < 0.78; sc[off] += int(made)
                    add(period, rem, "freethrow", f"{i} of 2", off, num, "Made" if made else "Missed", poss=poss); last_made = made
                if last_made: off = de
                else:
                    if rem > 0 and rng.random() < 0.2: add(period, rem, "rebound", "offensive", off, None if rng.random() < 0.3 else shooter(off), poss=poss)
                    else:
                        add(period, rem, "rebound", "defensive", de, None if rng.random() < 0.3 else shooter(de), poss=poss); off = de
            else:
                kind = "3pt" if rng.random() < 0.38 else "2pt"
                p_make = (0.365 if kind == "3pt" else 0.53) + heat(off, period, rem)
                p_make = min(0.8, max(0.15, p_make)); made = rng.random() < p_make
                if made: sc[off] += 3 if kind == "3pt" else 2
                add(period, rem, kind, "Jump Shot" if kind == "3pt" or rng.random() < 0.5 else "Layup", off, num, "Made" if made else "Missed", _shot_xy(rng, kind), poss)
                if made: off = de
                else:
                    rb_t = rem if rem <= 0 else max(0.0, rem - 1.0)
                    if rng.random() < 0.27: add(period, rb_t, "rebound", "offensive", off, None if rng.random() < 0.15 else shooter(off), poss=poss)
                    else:
                        add(period, rb_t, "rebound", "defensive", de, None if rng.random() < 0.15 else shooter(de), poss=poss); off = de
        add(period, 0.0, "period", "end")
    add(4, 0.0, "game", "end")
    return pd.DataFrame(rows)

def meets_story_criteria(ev) -> bool:
    """Seed selection criteria for the demo storyline: home wins by 1-5, trailed by >= 15 at some point, >= 6 lead changes, close late."""
    m = (ev.home_score_after - ev.away_score_after).to_numpy(); fin = m[-1]
    s = np.sign(m); s = s[s != 0]; lc = int((s[1:] != s[:-1]).sum())
    late = ev[(ev.period == 4) & (ev.clock_remaining_s <= 300)]
    late_close = bool(len(late)) and bool(((late.home_score_after - late.away_score_after).abs() <= 5).any())
    return 1 <= fin <= 5 and m.min() <= -15 and lc >= 6 and late_close and int(ev.period.max()) == 4

def find_seed(limit=500):
    for sd in range(limit):
        ev, _ = normalize_game(generate_raw(sd))
        if meets_story_criteria(ev): return sd
    raise RuntimeError("no seed met the criteria")

SYNTHETIC_SOURCE = {
    "dataset": f"Synthetic demo game generated by pipeline/synthetic.py v{GENERATOR_VERSION} (seed {DEMO_SEED})", "commit": "n/a", "retrieved": "generated at build time", "sha256": {},
    "license": "Generated by this project; contains no third-party data and may be published.", "rights": "No third-party rights involved. Fictional teams, players and events.",
    "season_sweep": "Not applicable: there is no real season data behind this demo.",
    "cross_feed": "Not applicable: no second feed exists for a generated game. Internal validation checks (ordering, clocks, score reconciliation, coordinate geometry) were run on it.",
    "unavailable": ["Real basketball events: this game is generated and fictional", "Any claim about real teams, players or results", "Possession IDs, lineups, minutes and plus/minus", "Tracking or player-movement data"],
}
SELECTION_TEXT = "Generated storyline: the home team leads early, trails by a large margin in the third quarter, then comes back late. The seed was searched until the generated game showed that pattern. It is fictional."

def build_demo(out_dir: str, seed: int = DEMO_SEED):
    from .export import payload_from_derived
    raw = generate_raw(seed); ev, meta = normalize_game(raw)
    checks = validate_events(ev, meta, raw)
    hard = [c["name"] for c in checks if c["severity"] == "hard" and not c["passed"]]
    if hard: raise SystemExit(f"synthetic game failed hard checks: {hard}")
    assert not ({meta["home_abbr"], meta["away_abbr"]} & REAL_NBA_TRICODES), "synthetic team code collides with a real NBA tricode"
    if not meets_story_criteria(ev): raise SystemExit(f"seed {seed} does not meet the storyline criteria; run find_seed()")
    meta["game_date"] = "synthetic"; meta["game_id"] = GAME_ID
    teams = teams_of(meta); stories = build_stories(ev, teams); ver = verify_all(stories, ev, teams)
    d = assemble(ev, meta, checks, stories, ver, public_export_permitted=True)
    d["game"]["synthetic"] = True
    payload = payload_from_derived(d, SYNTHETIC_SOURCE)
    os.makedirs(out_dir, exist_ok=True)
    json.dump(payload, open(os.path.join(out_dir, f"{GAME_ID}.json"), "w"), separators=(",", ":"))
    index = {"games": [{"game_id": GAME_ID, "game_date": "synthetic", "home": HOME[0], "away": AWAY[0], "base": "demo", "synthetic": True, "home_name": TEAM_NAMES[HOME[0]], "away_name": TEAM_NAMES[AWAY[0]],
                        "selection_recap_only": SELECTION_TEXT, "public_export_permitted": True}]}
    json.dump(index, open(os.path.join(out_dir, "index.json"), "w"), indent=1)
    return d, ver

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--out", default="web/public/demo"); ap.add_argument("--seed", type=int, default=DEMO_SEED); ap.add_argument("--find", action="store_true")
    a = ap.parse_args()
    if a.find: print("first seed meeting criteria:", find_seed()); raise SystemExit
    d, ver = build_demo(a.out, a.seed)
    last = d["events"][-1]
    print(f"synthetic game {GAME_ID}: {len(d['events'])} events, {len(d['stories'])} stories, verification {ver['checked']} checked / {ver['failed']} failed; final {last['away_score_after']}-{last['home_score_after']}")
