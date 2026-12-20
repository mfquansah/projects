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

def run_model(name, u, U, w=None, lam=1.0, **extra):
    h = hist(u); liked_ix = h[:20].tolist(); seen = np.zeros(cat.n, bool); seen[h] = True; ok = U & ~seen
    if name == "popularity": return topk_from(pop.score, ok)
    if not liked_ix: return topk_from(pop.score, ok)          # no history: popularity fallback for every model
    if name == "content":
        pv = rec.profile_vec(Request(liked=[cat.ids[i] for i in liked_ix]))
        if pv is None: return np.array([], int)
        s = np.asarray((cat.X @ pv.T).todense()).ravel(); return topk_from(s, ok & (s > 0))
    if name == "cf":
        s, av = cf.scores(liked_ix, [1.0] * len(liked_ix), cat.n); return topk_from(s, ok & av)
    r = Request(liked=[cat.ids[i] for i in liked_ix], seen=[cat.ids[i] for i in h[20:]], universe=U, limit=K, weights=w, mmr_lambda=lam, **extra)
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

