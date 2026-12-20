from evalcore import *
report = {"protocol": {"train_end": C.TRAIN_END, "val_end": C.VAL_END, "min_hours": C.MIN_HOURS, "seed": C.SEED, "K": K,
                       "history_cap": 20, "cold_item_threshold_train_users": 5, "cf": {"min_cooc": C.CF_MIN_COOC, "shrink": C.CF_SHRINK, "topk": C.CF_TOPK}},
          "env": {"python": platform.python_version(), "machine": platform.machine(), "cpus": __import__("os").cpu_count()}}
t0 = time.time()
# ---- VALIDATION: tune hybrid weights (never touches test) ----
Uv, cohv, sv = build_cohorts(window(tr_end, va_end), tr_end); report["validation_cohorts"] = sv
vusers = sample(cohv["returning"], 600) + sample(cohv["sparse"], 400)
grid = [(0.45, 0.35, 0.15), (0.30, 0.50, 0.20), (0.20, 0.60, 0.20), (0.50, 0.30, 0.20), (0.10, 0.70, 0.20), (0.35, 0.35, 0.30), (0.60, 0.20, 0.20), (0.40, 0.40, 0.20)]
vres = []
for wc, wf, wp in grid:
    a, _ = evaluate(vusers, Uv, "hybrid", w={"content": wc, "cf": wf, "pop": wp}, lam=1.0)
    vres.append({"weights": {"content": wc, "cf": wf, "pop": wp}, "ndcg@10": a["ndcg@10"], "recall@10": a["recall@10"]}); print("val", wc, wf, wp, round(a["ndcg@10"], 4), flush=True)
best = max(vres, key=lambda r: (r["ndcg@10"], -abs(r["weights"]["content"] - .45)))
report["validation_grid"] = vres; report["frozen_weights"] = best["weights"]
for nm in ("popularity", "content", "cf"):
    a, _ = evaluate(vusers, Uv, nm); report.setdefault("validation_baselines", {})[nm] = {"ndcg@10": a["ndcg@10"], "recall@10": a["recall@10"]}
print("frozen", best, "val secs", round(time.time() - t0), flush=True)
# ---- TEST (weights frozen) ----
Ut, coht, st = build_cohorts(window(va_end, 10**9), va_end); report["test_cohorts"] = st
FW = best["weights"]
models = {"popularity": dict(name="popularity"), "content": dict(name="content"), "collaborative": dict(name="cf"),
          "hybrid_initial_w_mmr0.8": dict(name="hybrid", w=C.HYBRID_WEIGHTS, lam=0.8),
          "hybrid_tuned_no_mmr": dict(name="hybrid", w=FW, lam=1.0), "hybrid_tuned_mmr0.8": dict(name="hybrid", w=FW, lam=0.8)}
sizes = {"returning": 2000, "sparse": 2000, "new": 2000, "item_cold": 1500}; res = {}
for cname, n in sizes.items():
    users = sample(coht[cname], n); res[cname] = {}
    for mname, kw in models.items():
        if cname == "new" and mname not in ("popularity", "hybrid_tuned_mmr0.8"): continue
        a, rows = evaluate(users, Ut, **kw)
        a["ci95_recall@10"] = boot(rows, "recall@10"); a["ci95_ndcg@10"] = boot(rows, "ndcg@10"); res[cname][mname] = a
        print(cname, mname, {k: round(v, 4) for k, v in a.items() if isinstance(v, float)}, flush=True)
report["test_results"] = res
# ---- hard-constraint check: independent re-verification against raw catalog fields ----
viol = tot = 0; ru = sample(coht["returning"], 300)
for u, _ in ru:
    h = hist(u); r = Request(liked=[cat.ids[i] for i in h[:20]], seen=[cat.ids[i] for i in h[20:]], universe=Ut, limit=K, required_specs=["Local Co-op"])
    for x in rec.recommend(r):
        tot += 1; viol += "Local Co-op" not in cat.games[cat.ix[x["game_id"]]]["specs"]
report["constraint_check"] = {"requests": len(ru), "results": tot, "violations": viol, "constraint": "required spec 'Local Co-op'"}
# ---- latency ----
lat = []; sm = sample(coht["returning"], 300)
for u, _ in sm:
    t = time.perf_counter(); run_model("hybrid", u, Ut, w=FW, lam=0.8); lat.append(time.perf_counter() - t)
report["latency_ms"] = {"requests": len(lat), "first_request": lat[0] * 1e3, "p50_warm": float(np.percentile(lat[1:], 50) * 1e3), "p95_warm": float(np.percentile(lat[1:], 95) * 1e3), "note": "in-process Python, hybrid+MMR, single thread, history<=20"}
report["total_seconds"] = round(time.time() - t0)
json.dump(report, open("../data/manifests/evaluation_report.json", "w"), indent=1); print("done", report["total_seconds"])
