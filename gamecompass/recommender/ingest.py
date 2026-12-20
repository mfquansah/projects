"""Phase 0 preflight: ingest UCSD Steam v2 metadata + reviews, report real counts.

Usage: python recommender/ingest.py --raw data/raw/ucsd --out data/manifests
Raw files stay private (data/raw is gitignored). Review text and usernames are
never written out: usernames are replaced by a salted-hash pseudonymous int id.
"""
import argparse, ast, gzip, hashlib, json, os, collections, datetime as dt

def sha256(p):
    h = hashlib.sha256()
    with open(p, "rb") as f:
        for b in iter(lambda: f.read(1 << 20), b""):
            h.update(b)
    return h.hexdigest()

def rows(path):
    with gzip.open(path, "rt", encoding="utf-8") as f:
        for line in f:
            yield ast.literal_eval(line)

def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--raw", required=True); ap.add_argument("--out", required=True)
    ap.add_argument("--min-hours", type=float, default=2.0)
    a = ap.parse_args()
    os.makedirs(a.out, exist_ok=True)
    gp, rp = f"{a.raw}/steam_games.json.gz", f"{a.raw}/steam_reviews.json.gz"

    games, missing = {}, collections.Counter()
    for g in rows(gp):
        gid = g.get("id")
        if not gid: missing["id"] += 1; continue
        games[gid] = g
        for k in ("title", "release_date", "genres", "tags", "specs", "developer", "publisher"):
            if not g.get(k): missing[k] += 1
    specs = collections.Counter(s for g in games.values() for s in g.get("specs", []))

    salt = b"gamecompass-preflight-v1"
    uid, n, nodate, hours_missing = {}, 0, 0, 0
    joined, dmin, dmax = 0, "9999", "0000"
    items, evt = set(), 0
    pos_users, pos_items = set(), set()
    seen = set(); dup = 0; bad = 0
    per_year = collections.Counter()
    for r in rows(rp):
        n += 1
        try:
            u = hashlib.sha256(salt + r["username"].encode()).hexdigest()[:16]
            pid, d, h = r.get("product_id"), r.get("date"), r.get("hours")
        except Exception:
            bad += 1; continue
        if not d: nodate += 1
        else:
            dmin, dmax = min(dmin, d), max(dmax, d); per_year[d[:4]] += 1
        if h is None: hours_missing += 1
        items.add(pid); uid.setdefault(u, len(uid))
        if pid in games: joined += 1
        if (u, pid) in seen: dup += 1
        else: seen.add((u, pid))
        if h is not None and h >= a.min_hours and pid in games:
            pos_users.add(u); pos_items.add(pid)
    rep = {
        "generated": dt.datetime.utcnow().isoformat() + "Z",
        "sources": {"games": {"file": "steam_games.json.gz", "sha256": sha256(gp), "bytes": os.path.getsize(gp),
                              "url": "https://cseweb.ucsd.edu/~wckang/steam_games.json.gz"},
                    "reviews": {"file": "steam_reviews.json.gz", "sha256": sha256(rp), "bytes": os.path.getsize(rp),
                                "url": "https://cseweb.ucsd.edu/~wckang/steam_reviews.json.gz"}},
        "catalog": {"rows": len(games), "missing_field_counts": dict(missing),
                    "multiplayer_spec_counts": {k: v for k, v in specs.items() if "lti" in k or "o-op" in k or "Co-op" in k}},
        "reviews": {"rows": n, "parse_errors": bad, "distinct_pseudonymous_users": len(uid), "distinct_items": len(items),
                    "rows_joined_to_catalog": joined, "join_rate": round(joined / max(n, 1), 4),
                    "date_min": dmin, "date_max": dmax, "missing_date": nodate, "missing_hours": hours_missing,
                    "duplicate_user_item_rows": dup, "rows_per_year": dict(sorted(per_year.items()))},
        "candidate_positive_signal": {"definition": f"review exists AND hours >= {a.min_hours} AND item in catalog",
                                      "users": len(pos_users), "items": len(pos_items)},
    }
    json.dump(rep, open(f"{a.out}/preflight_report.json", "w"), indent=2)
    print(json.dumps(rep, indent=2))

if __name__ == "__main__":
    main()
