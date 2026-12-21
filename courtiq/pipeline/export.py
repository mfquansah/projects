"""Export derived games to web/public/games/. LOCAL ONLY while public display rights are unresolved
(web/public/games/ is gitignored). Refuses to export a game that lacks verification or has failures."""
from __future__ import annotations
import argparse, json, os

SELECTION = {  # selection rationale recorded from computed signals (docs/games.md); shown in the recap only
    22400889: "Regulation finish decided by 2 points; computed signals show a 23-point deficit overcome by the winner.",
    22400826: "Overtime game; computed signals show a 25-point deficit overcome by the winner and 9 lead changes.",
    22401189: "Double overtime; the largest comeback in the 2024-25 regular-season file (a 27-point deficit overcome by the winner).",
    22401102: "Individual performance: one player scored 61 points (derived from events); double overtime, a 1-point finish and 21 lead changes.",
    22400786: "Back-and-forth regulation game with 32 lead changes (the most of any regulation game in the file) and no large comeback.",
}

SOURCE = {
    "dataset": "shufinskiy/nba_data (cdnnba_2024, nbastats_2024, shotdetail_2024)", "commit": "46488f0f8e1cab58fc1256511ea808166a443a15", "retrieved": "2026-12-20",
    "sha256": {"cdnnba_2024.tar.xz": "35a82e6b29821adb22b8474dea8c51e08847d8e00690d1d5ffde7d000e0087d1", "nbastats_2024.tar.xz": "8f370da00ad0a6d4157921bd161d56ea32647a165d906516f2b36384a6a4989a", "shotdetail_2024.tar.xz": "950100f9c84fe750ae2ac8eaeb82d24cdfb9f60a9ed04ceaa66f64789d7c216e"},
    "license": "Repository code is Apache-2.0; that does not establish rights to the underlying NBA data.", "rights": "NOT cleared for public display. Local evaluation only.",
    "season_sweep": "2026-12-20: 1,230 games swept; 1,227 pass all hard checks, 3 blocked (22400322, 22400326, 22400334).",
    "cross_feed": "Rebound/turnover event counts match the second feed in 1,222/1,230 and 1,226/1,230 games (differences of 1-2 events). Located shots: 219,529/219,529; every 3PT >= 21.9 ft and every 2PT <= 24.0 ft from the basket.",
    "unavailable": ["Possession IDs (only a possession team indicator)", "Lineups/stints and minutes (starters not listed)", "Plus/minus", "Official box-score reconciliation (checked only against other feeds from the same provider)", "Tracking or player-movement data"],
}

def payload_from_derived(d, source):
    """Web payload for one derived game. Result fields are removed; counts/details travel as recap-only."""
    ver = d["verification"]
    if ver["failed"] or not ver["checked"]: raise SystemExit(f"{d['game'].get('game_id')}: verification not clean; refusing export")
    g = dict(d["game"])
    for k in ("final_home_score_source", "final_away_score_source", "periods"): g.pop(k, None)  # no result/overtime field in replay payload
    q = d["quality"]
    quality = {"checks": [{"name": c["name"], "severity": c["severity"], "passed": c["passed"]} for c in q["checks"]],
               "recap": {"checks": q["checks"], "n_events": q["n_events"], "events_by_type": q["events_by_type"], "missing_rate": q["missing_rate"],
                         "player_attribution": q["player_attribution"], "fg_located": q["fg_located"]},
               "source": source}
    return {"schema_version": d["schema_version"], "game": g, "versions": d["versions"], "events": d["events"], "stories": d["stories"],
            "verification": {"checked": ver["checked"], "failed": ver["failed"]}, "quality": quality}

def export(derived_dir, out_dir, game_ids):
    os.makedirs(out_dir, exist_ok=True); index = []
    for gid in game_ids:
        d = json.load(open(os.path.join(derived_dir, f"{gid}.json")))
        payload = payload_from_derived(d, SOURCE); g = payload["game"]
        json.dump(payload, open(os.path.join(out_dir, f"{gid}.json"), "w"), separators=(",", ":"))
        index.append({"game_id": gid, "game_date": g["game_date"], "home": g["home_abbr"], "away": g["away_abbr"], "base": "games", "synthetic": False,
                      "selection_recap_only": SELECTION.get(gid, ""), "public_export_permitted": g["public_export_permitted"]})
    json.dump({"games": index}, open(os.path.join(out_dir, "index.json"), "w"), indent=1)
    return index

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--derived", default="data/derived"); ap.add_argument("--out", default="web/public/games")
    ap.add_argument("--games", type=int, nargs="+", required=True); a = ap.parse_args()
    print(export(a.derived, a.out, a.games))
