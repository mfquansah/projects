"""Phase 2: offline chronological evaluation. Models fit on TRAIN only. Weights tuned on VALIDATION, frozen, then run on TEST.
Protocol (pre-declared in config.py + docs/methodology.md):
 - history = user's train-window positives (<= TRAIN_END), most recent 20 used as 'liked'; all history excluded from results.
 - targets = positives in the window that are NOT in history ("next new game"). Unobserved != negative.
 - universe = catalog games with a known release date <= window start (as-of). Full-universe ranking, no sampled negatives.
 - tags/genres/specs are retrospective (scrape ~2018): disclosed leakage risk for time-varying metadata.
"""
import json, time, itertools, platform, numpy as np
import config as C
from engine import *

P = "../data/processed"; K = 10
cat = load_catalog(f"{P}/catalog.json"); z = np.load(f"{P}/interactions.npz")
user, item, dy = z["user"], z["item"], z["day"]
D = lambda s: int(np.datetime64(s, "D").astype(int))
tr_end, va_end = D(C.TRAIN_END), D(C.VAL_END)
rng_master = np.random.default_rng(C.SEED)

def rel_day(s):
    try: return D(s[:10]) if s and len(s) >= 10 else 10**9
    except Exception: return 10**9
REL = np.array([rel_day(g["release_date"]) for g in cat.games])

tr = dy <= tr_end
pop = Popularity(user[tr], item[tr], cat.n)
cf = ItemItemCF(user[tr], item[tr], cat.n)
rec = Recommender(cat, pop, cf, model_version=f"{C.PREPROCESS_VERSION}-train{C.TRAIN_END}-seed{C.SEED}")

# per-user train history (most recent first)
o = np.lexsort((item[tr], -dy[tr], user[tr])); hu, hi = user[tr][o], item[tr][o]
nU = int(user.max()) + 1; hptr = np.r_[0, np.cumsum(np.bincount(hu, minlength=nU))]
hist = lambda u: hi[hptr[u]:hptr[u + 1]]
train_item_users = pop.users

def window(lo, hi_):
    m = (dy > lo) & (dy <= hi_); t = {}
    for u, i in zip(user[m], item[m]): t.setdefault(int(u), set()).add(int(i))
    return t

def build_cohorts(targets, start_day):
    U = (REL <= start_day); stats = {"universe_size": int(U.sum()), "catalog_size": cat.n}
    coh = {"returning": [], "sparse": [], "new": [], "item_cold": []}; dropped = 0; kept = 0
    for u in sorted(targets):
        h = set(hist(u).tolist()); T = {i for i in targets[u] if U[i] and i not in h}
        dropped += len(targets[u]) - len(T) - len(targets[u] & h); kept += len(T)
        if not T: continue
        n = len(h); name = "returning" if n >= 5 else "sparse" if n >= 1 else "new"
        coh[name].append((u, T))
        cold = {i for i in T if train_item_users[i] <= 5}
        if n >= 1 and cold: coh["item_cold"].append((u, cold))
    stats["targets_dropped_not_in_asof_universe"] = int(dropped); stats["targets_kept"] = int(kept)
    stats["eligible_users"] = {k: len(v) for k, v in coh.items()}
    return U, coh, stats

def sample(lst, n):
    if len(lst) <= n: return lst
    idx = np.sort(np.random.default_rng(C.SEED).choice(len(lst), n, replace=False)); return [lst[i] for i in idx]

def topk_from(scores, mask, k=K):
    idx = np.nonzero(mask)[0]; return idx[np.lexsort((idx, -scores[idx]))[:k]]

def run_model(name, u, U, w=None, lam=1.0):
    h = hist(u); liked_ix = h[:20].tolist(); seen = np.zeros(cat.n, bool); seen[h] = True; ok = U & ~seen
    if name == "popularity": return topk_from(pop.score, ok)
    if not liked_ix: return topk_from(pop.score, ok)          # no history: popularity fallback for every model
    if name == "content":
        pv = rec.profile_vec(Request(liked=[cat.ids[i] for i in liked_ix]))
        if pv is None: return np.array([], int)
        s = np.asarray((cat.X @ pv.T).todense()).ravel(); return topk_from(s, ok & (s > 0))
    if name == "cf":
        s, av = cf.scores(liked_ix, [1.0] * len(liked_ix), cat.n); return topk_from(s, ok & av)
    r = Request(liked=[cat.ids[i] for i in liked_ix], seen=[cat.ids[i] for i in h[20:]], universe=U, limit=K, weights=w, mmr_lambda=lam)
    return np.array([cat.ix[o_["game_id"]] for o_ in rec.recommend(r)], int)

def metrics(recs, T):
    out = {}
    for k in (5, 10):
        r = recs[:k]; hit = np.array([i in T for i in r], float); d = 1 / np.log2(np.arange(2, len(r) + 2))
        ideal = (1 / np.log2(np.arange(2, min(len(T), k) + 2))).sum()
        out[f"recall@{k}"] = hit.sum() / len(T); out[f"ndcg@{k}"] = (hit * d).sum() / ideal; out[f"hit@{k}"] = float(hit.sum() > 0)
    out["nres"] = len(recs)
    if len(recs) > 1:
        S = (cat.X[recs] @ cat.X[recs].T).toarray(); n = len(recs); out["ild"] = 1 - (S.sum() - np.trace(S)) / (n * (n - 1))
    return out

def evaluate(cohort, U, name, **kw):
    rows, allrecs = [], set()
    for u, T in cohort:
        recs = run_model(name, u, U, **kw); rows.append(metrics(recs, T)); allrecs.update(recs.tolist())
    agg = {k: float(np.mean([r[k] for r in rows if k in r])) for k in rows[0]}
    agg["coverage@10"] = len(allrecs) / int(U.sum()); agg["users"] = len(rows)
    agg["share_with_results"] = float(np.mean([r["nres"] > 0 for r in rows]))
    return agg, rows

def boot(rows, key, B=300):
    v = np.array([r[key] for r in rows]); rg = np.random.default_rng(C.SEED)
    m = [v[rg.integers(0, len(v), len(v))].mean() for _ in range(B)]; return [float(np.percentile(m, 2.5)), float(np.percentile(m, 97.5))]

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
