"""Aggregate-only results for the public case-study page (no user-level data, no raw records)."""
import json
m = "../data/manifests"; e = json.load(open(f"{m}/evaluation_report.json")); v2 = json.load(open(f"{m}/evaluation_report_v2.json"))
pf = json.load(open(f"{m}/preflight_report.json")); pp = json.load(open("../data/processed/preprocess_meta.json"))
NAMES = {"popularity": "Popularity", "content": "Content (TF-IDF)", "collaborative": "Item-item CF", "hybrid_initial_w_mmr0.8": "Hybrid, initial weights", "hybrid_tuned_no_mmr": "Hybrid, tuned, no diversity", "hybrid_tuned_mmr0.8": "Hybrid, tuned + MMR"}
rows = []
for cohort, models in e["test_results"].items():
    for k, a in models.items():
        rows.append({"cohort": cohort, "model": k, "label": NAMES.get(k, k), "users": a["users"], "recall10": a["recall@10"], "ndcg10": a["ndcg@10"], "hit10": a["hit@10"],
                     "ci_recall10": a["ci95_recall@10"], "ci_ndcg10": a["ci95_ndcg@10"], "coverage10": a["coverage@10"], "ild": a.get("ild"), "share_with_results": a["share_with_results"]})
out = {"protocol": e["protocol"], "env": e["env"], "test_cohorts": e["test_cohorts"], "validation_grid": e["validation_grid"], "frozen_weights": e["frozen_weights"], "rows": rows,
       "constraint_check": e["constraint_check"], "latency_ms": e["latency_ms"],
       "cold_fix": {"chosen": v2["chosen"], "validation": v2["validation"], "test": {c: {k: {"ndcg10": a["ndcg@10"], "recall10": a["recall@10"], "ci_ndcg10": a["ci95_ndcg@10"]} for k, a in d.items()} for c, d in v2["test"].items()}},
       "data": {"reviews": pf["reviews"]["rows"], "users": pf["reviews"]["distinct_pseudonymous_users"], "items": pf["reviews"]["distinct_items"], "date_min": pf["reviews"]["date_min"], "date_max": pf["reviews"]["date_max"],
                "catalog_rows": pf["catalog"]["rows"], "positive_interactions": pp["positive_interactions"], "positive_users": pp["users"], "join_rate": pf["reviews"]["join_rate"],
                "dups": pf["reviews"]["duplicate_user_item_rows"], "sha_games": pf["sources"]["games"]["sha256"], "sha_reviews": pf["sources"]["reviews"]["sha256"]}}
json.dump(out, open("../web/lib/results.json", "w"), indent=1); print("rows", len(rows), "cold_fix chosen", out["cold_fix"]["chosen"])
