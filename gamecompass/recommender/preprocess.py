"""Build deduplicated positive interactions + normalized catalog. Private outputs in data/processed/."""
import argparse, ast, gzip, hashlib, json, time
import numpy as np
from config import *

def rows(p):
    with gzip.open(p, "rt", encoding="utf-8") as f:
        for line in f:
            yield ast.literal_eval(line)

def main():
    ap = argparse.ArgumentParser(); ap.add_argument("--raw", required=True); ap.add_argument("--out", required=True)
    a = ap.parse_args(); t0 = time.time()
    cat = {}
    for g in rows(f"{a.raw}/steam_games.json.gz"):
        gid, title = g.get("id"), (g.get("title") or g.get("app_name") or "").strip()
        if not gid or not title: continue
        cat[gid] = {"game_id": gid, "title": title, "release_date": g.get("release_date"),
                    "genres": g.get("genres") or [], "tags": g.get("tags") or [], "specs": g.get("specs") or [],
                    "developer": g.get("developer"), "publisher": g.get("publisher"), "url": g.get("url"),
                    "early_access": bool(g.get("early_access"))}
    gids = sorted(cat); gix = {g: i for i, g in enumerate(gids)}
    users, U, I, D, H = {}, [], [], [], []
    seen = {}
    dropped = {"no_hours": 0, "below_min_hours": 0, "not_in_catalog": 0, "duplicate_kept_earliest": 0}
    for r in rows(f"{a.raw}/steam_reviews.json.gz"):
        pid, h, d = r.get("product_id"), r.get("hours"), r["date"]
        if pid not in gix: dropped["not_in_catalog"] += 1; continue
        if h is None: dropped["no_hours"] += 1; continue
        if h < MIN_HOURS: dropped["below_min_hours"] += 1; continue
        u = hashlib.sha256(SALT + r["username"].encode()).hexdigest()[:16]
        ui = users.setdefault(u, len(users)); key = (ui, gix[pid])
        if key in seen:
            dropped["duplicate_kept_earliest"] += 1
            j = seen[key]
            if d < D[j]: D[j] = d
            continue
        seen[key] = len(U); U.append(ui); I.append(gix[pid]); D.append(d); H.append(h)
    days = np.array([np.datetime64(d, "D").astype(int) for d in D], dtype=np.int32)
    np.savez_compressed(f"{a.out}/interactions.npz", user=np.array(U, np.int32), item=np.array(I, np.int32),
                        day=days, hours=np.array(H, np.float32))
    json.dump({"game_ids": gids, "catalog": [cat[g] for g in gids]}, open(f"{a.out}/catalog.json", "w"))
    meta = {"preprocess_version": PREPROCESS_VERSION, "min_hours": MIN_HOURS, "catalog_games": len(gids),
            "positive_interactions": len(U), "users": len(users), "dropped": dropped, "seconds": round(time.time() - t0)}
    json.dump(meta, open(f"{a.out}/preprocess_meta.json", "w"), indent=2); print(json.dumps(meta, indent=2))
if __name__ == "__main__": main()
