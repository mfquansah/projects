"""Cold-item fix: choose among predeclared variants on VALIDATION ONLY, then rerun test for the chosen one.
Rule (declared before running): maximise validation item-cold NDCG@10 subject to returning and sparse NDCG@10 each
retaining >= 95% of the unmodified frozen hybrid. NOTE: the weakness was first observed on test (evaluation_report.json),
so this test rerun is not pristine; selection used validation only."""
import json, time
from evalcore import *
FW = json.load(open("../data/manifests/evaluation_report.json"))["frozen_weights"]
Uv, cohv, _ = build_cohorts(window(tr_end, va_end), tr_end)
vs = {"returning": sample(cohv["returning"], 600), "sparse": sample(cohv["sparse"], 400), "item_cold": sample(cohv["item_cold"], 500)}
variants = {"baseline": {}, "pop_support5": {"pop_min_support": 5}, "pop_support20": {"pop_min_support": 20},
            "cold_slots1": {"cold_slots": 1}, "cold_slots2": {"cold_slots": 2}, "cold_slots3": {"cold_slots": 3},
            "support5+slots2": {"pop_min_support": 5, "cold_slots": 2}}
val = {}
for vn, kw in variants.items():
    val[vn] = {c: evaluate(u, Uv, "hybrid", w=FW, lam=0.8, **kw)[0]["ndcg@10"] for c, u in vs.items()}; print("val", vn, {k: round(v, 4) for k, v in val[vn].items()}, flush=True)
base = val["baseline"]
ok = [v for v in variants if v != "baseline" and all(val[v][c] >= 0.95 * base[c] for c in ("returning", "sparse"))]
chosen = max(ok, key=lambda v: val[v]["item_cold"]) if ok else "baseline"
print("chosen", chosen, "admissible", ok, flush=True)
Ut, coht, st = build_cohorts(window(va_end, 10**9), va_end)
sizes = {"returning": 2000, "sparse": 2000, "item_cold": 1500}; res = {}
for c, n in sizes.items():
    users = sample(coht[c], n); res[c] = {}
    for label, kw in (("hybrid_before", {}), ("hybrid_after", variants[chosen])):
        a, rows = evaluate(users, Ut, "hybrid", w=FW, lam=0.8, **kw)
        a["ci95_ndcg@10"] = boot(rows, "ndcg@10"); a["ci95_recall@10"] = boot(rows, "recall@10"); res[c][label] = a
        print(c, label, {k: round(v, 4) for k, v in a.items() if isinstance(v, float)}, flush=True)
lat = []
for u, _ in sample(coht["returning"], 300):
    t = time.perf_counter(); run_model("hybrid", u, Ut, w=FW, lam=0.8, **variants[chosen]); lat.append(time.perf_counter() - t)
json.dump({"selection_rule": "max val item_cold NDCG@10 s.t. returning & sparse >= 95% of baseline", "validation": val, "admissible": ok, "chosen": chosen,
           "chosen_params": variants[chosen], "test": res, "latency_ms_p50": float(np.percentile(lat[1:], 50) * 1e3)}, open("../data/manifests/evaluation_report_v2.json", "w"), indent=1)
print("done")
