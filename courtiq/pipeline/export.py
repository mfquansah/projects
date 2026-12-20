"""Export derived games to web/public/games/. LOCAL ONLY while public display rights are unresolved
(web/public/games/ is gitignored). Refuses to export a game that lacks verification or has failures."""
from __future__ import annotations
import argparse, json, os

SELECTION = {  # selection rationale recorded from computed signals (data/manifests/preflight_*.json, docs/preflight-report.md)
    22400889: "Regulation finish decided by 2 points; computed signals show a 23-point deficit overcome by the winner.",
    22400826: "Overtime game; computed signals show a 25-point deficit overcome by the winner and 9 lead changes.",
}

def export(derived_dir, out_dir, game_ids):
    os.makedirs(out_dir, exist_ok=True); index = []
    for gid in game_ids:
        d = json.load(open(os.path.join(derived_dir, f"{gid}.json")))
        ver = d["verification"]
        if ver["failed"] or not ver["checked"]: raise SystemExit(f"{gid}: verification not clean; refusing export")
        g = dict(d["game"])
        for k in ("final_home_score_source", "final_away_score_source", "periods"): g.pop(k, None)  # no result/overtime field in replay payload
        payload = {"schema_version": d["schema_version"], "game": g, "versions": d["versions"], "events": d["events"], "stories": d["stories"],
                   "verification": {"checked": ver["checked"], "failed": ver["failed"]}}
        json.dump(payload, open(os.path.join(out_dir, f"{gid}.json"), "w"), separators=(",", ":"))
        index.append({"game_id": gid, "game_date": g["game_date"], "home": g["home_abbr"], "away": g["away_abbr"], "selection_recap_only": SELECTION.get(gid, ""), "public_export_permitted": g["public_export_permitted"]})
    json.dump({"games": index}, open(os.path.join(out_dir, "index.json"), "w"), indent=1)
    return index

if __name__ == "__main__":
    ap = argparse.ArgumentParser(); ap.add_argument("--derived", default="data/derived"); ap.add_argument("--out", default="web/public/games")
    ap.add_argument("--games", type=int, nargs="+", required=True); a = ap.parse_args()
    print(export(a.derived, a.out, a.games))
