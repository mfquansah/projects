"""GameCompass recommendation engine (offline reference implementation).

Components: popularity baseline, TF-IDF content retrieval, item-item collaborative
similarity, hybrid ranking with hard eligibility, MMR diversity, reason codes.
Hard constraints are never traded for score. Unknown metadata never counts as a match.
"""
from dataclasses import dataclass, field
import json, re
import numpy as np, scipy.sparse as sp
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.preprocessing import normalize
import config as C

def _tok(s): return re.findall(r"[a-z0-9]+", s.lower())

def game_doc_tokens(g, tag_w=2, genre_w=2, spec_w=1):
    """Documented feature weighting: title words x1, tags x2, genres x2, specs x1; multiword tags kept as one token."""
    t = _tok(g["title"])
    for k, w in (("tags", tag_w), ("genres", genre_w), ("specs", spec_w)):
        for v in g[k]:
            t += ["%s:%s" % (k[:1], re.sub(r"\W+", "_", v.lower()))] * w
    return t

class Catalog:
    def __init__(self, games):
        self.games = games; self.ids = [g["game_id"] for g in games]
        self.ix = {g: i for i, g in enumerate(self.ids)}; self.n = len(games)
        self.specs = [set(g["specs"]) for g in games]
        self.tagsets = [set(v.lower() for v in g["tags"] + g["genres"]) for g in games]
        self.vec = TfidfVectorizer(analyzer=game_doc_tokens_wrapper(games), sublinear_tf=True, min_df=2, norm="l2")
        self.X = self.vec.fit_transform(range(self.n)).tocsr()      # L2-normalised; metadata only, no interactions
        self.vocab = np.array(sorted(self.vec.vocabulary_, key=self.vec.vocabulary_.get))

def game_doc_tokens_wrapper(games):
    return lambda i: game_doc_tokens(games[i])

def _clean(g):
    import html
    g = dict(g); g["title"] = html.unescape(g["title"])
    for k in ("tags", "genres", "specs"): g[k] = [html.unescape(v) for v in g[k]]
    return g

def load_catalog(path):
    return Catalog([_clean(g) for g in json.load(open(path))["catalog"]])

class Popularity:
    """score = log(1 + distinct positive users) over the TRAIN window only."""
    reason_code = "popular_in_training_window"
    def __init__(self, user, item, n_items):
        self.users = np.bincount(item, minlength=n_items)   # interactions already deduped per (user,item)
        self.score = np.log1p(self.users).astype(np.float32)

class NotabilityPopularity(Popularity):
    """Public catalog has NO play data. Uses a catalog-provided measure (Wikipedia sitelink count), labelled as notability, never as popularity."""
    reason_code = "documented_notability"
    def __init__(self, sitelinks):
        self.users = np.asarray(sitelinks, dtype=np.int64); self.score = np.log1p(self.users).astype(np.float32)

class ItemItemCF:
    """Sparse item-item cosine on a binary user x item matrix with co-occurrence support + shrinkage; top-K per item."""
    def __init__(self, user, item, n_items, min_cooc=C.CF_MIN_COOC, shrink=C.CF_SHRINK, topk=C.CF_TOPK, chunk=400):
        nu = int(user.max()) + 1
        X = sp.csc_matrix((np.ones(len(user), np.float32), (user, item)), shape=(nu, n_items))
        self.n_item_users = np.asarray(X.sum(0)).ravel(); norm = np.sqrt(np.maximum(self.n_item_users, 1))
        self.nbr = np.full((n_items, topk), -1, np.int32); self.sim = np.zeros((n_items, topk), np.float32)
        self.support = np.zeros((n_items, topk), np.int32); Xr = X.tocsr()
        for s in range(0, n_items, chunk):
            cols = np.arange(s, min(s + chunk, n_items))
            co = (X.T @ X[:, cols]).toarray()                  # (n_items, chunk) co-occurrence counts
            for j, c in enumerate(cols):
                col = co[:, j]; col[c] = 0; col[col < min_cooc] = 0
                nz = np.nonzero(col)[0]
                if len(nz) == 0: continue
                sc = col[nz] / (norm[nz] * norm[c]) * (col[nz] / (col[nz] + shrink))
                o = np.lexsort((nz, -sc))[:topk]               # deterministic tie-break by item index
                self.nbr[c, :len(o)] = nz[o]; self.sim[c, :len(o)] = sc[o]; self.support[c, :len(o)] = col[nz[o]]
        self.has_neighbors = (self.nbr[:, 0] >= 0)

    def scores(self, liked, weights, n_items):
        s = np.zeros(n_items, np.float32); avail = np.zeros(n_items, bool)
        for g, w in zip(liked, weights):
            m = self.nbr[g] >= 0
            np.add.at(s, self.nbr[g][m], w * self.sim[g][m]); avail[self.nbr[g][m]] = True
        return s, avail

@dataclass
class Request:
    liked: list = field(default_factory=list)          # game_ids
    disliked: list = field(default_factory=list)
    hidden: list = field(default_factory=list)
    seen: list = field(default_factory=list)           # excluded when objective is next-new-game
    intent_tags: list = field(default_factory=list)    # lowercase tags/genres
    required_specs: list = field(default_factory=list) # HARD: every one must be present in verified specs
    any_specs: list = field(default_factory=list)      # HARD: at least one must be present
    intent_strict: bool = False                        # HARD (opt-in): with intent_tags, only games carrying at least one of them are eligible
    release_before: str = None                         # HARD: release_date <= this (as-of); unknown date excluded
    limit: int = 10
    mmr_lambda: float = C.MMR_LAMBDA
    weights: dict = None
    use_cf: bool = True
    candidate_pool: int = 200
    pop_min_support: int = 0                           # popularity treated as UNAVAILABLE (not zero) below this many train users
    cold_slots: int = 0                                # last N slots reserved for content-matched new/low-support titles
    cold_threshold: int = 5
    universe: object = None                            # optional precomputed boolean eligibility mask (as-of universe)

def rank_pct(x, mask):
    """Bounded rank transform in (0,1] over masked entries; ties share the best rank deterministically."""
    out = np.zeros_like(x, dtype=np.float32); idx = np.nonzero(mask)[0]
    if len(idx) == 0: return out
    order = idx[np.argsort(-x[idx], kind="stable")]
    r = np.empty(len(order), np.float32); vals = x[order]
    first = np.r_[True, vals[1:] != vals[:-1]]
    pos = np.arange(len(order)); start = np.maximum.accumulate(np.where(first, pos, 0))
    out[order] = 1.0 - start / len(order); return out

class Recommender:
    def __init__(self, cat, pop, cf=None, model_version="dev"):
        self.cat, self.pop, self.cf, self.version = cat, pop, cf, model_version

    def eligible(self, r):
        c = self.cat; ok = np.ones(c.n, bool) if r.universe is None else r.universe.copy()
        for g in r.hidden + r.seen + r.liked + r.disliked:
            if g in c.ix: ok[c.ix[g]] = False
        if r.intent_strict and r.intent_tags:
            want = {re.sub(r"\W+", "_", t.lower()) for t in r.intent_tags}
            for i in range(c.n):
                if ok[i] and not any(re.sub(r"\W+", "_", t) in want for t in c.tagsets[i]): ok[i] = False
        if not (r.required_specs or r.any_specs or r.release_before): return ok
        for i in range(c.n):
            if not ok[i]: continue
            sp_ = c.specs[i]
            if r.required_specs and not all(s in sp_ for s in r.required_specs): ok[i] = False
            elif r.any_specs and not any(s in sp_ for s in r.any_specs): ok[i] = False
            elif r.release_before and not (c.games[i]["release_date"] and c.games[i]["release_date"] <= r.release_before): ok[i] = False
        return ok

    def profile_vec(self, r):
        c = self.cat; parts = []
        for g in r.liked:
            if g in c.ix: parts.append(c.X[c.ix[g]] * 1.0)
        if r.intent_tags:
            v = np.zeros(len(c.vocab), np.float32); idx = {t: i for i, t in enumerate(c.vocab)}
            for t in r.intent_tags:
                for p in ("t", "g"):
                    k = "%s:%s" % (p, re.sub(r"\W+", "_", t.lower()))
                    if k in idx: v[idx[k]] = 1.0
            if v.any(): parts.append(sp.csr_matrix(v / np.linalg.norm(v)) * 1.0)
        if not parts: return None
        v = sum(parts[1:], parts[0]); 
        for g in r.disliked:
            if g in c.ix: v = v - 0.5 * c.X[c.ix[g]] / max(len(parts), 1)
        v = sp.csr_matrix(v); v.data = np.maximum(v.data, 0); v.eliminate_zeros()
        return normalize(v) if v.nnz else None

    def recommend(self, r: Request):
        c = self.cat; ok = self.eligible(r); W = dict(C.HYBRID_WEIGHTS); W.update(r.weights or {})
        pv = self.profile_vec(r); content = np.zeros(c.n, np.float32)
        if pv is not None: content = np.asarray((c.X @ pv.T).todense()).ravel().astype(np.float32)
        liked_ix = [c.ix[g] for g in r.liked if g in c.ix]
        cf = np.zeros(c.n, np.float32); cf_av = np.zeros(c.n, bool)
        if self.cf is not None and r.use_cf and liked_ix: cf, cf_av = self.cf.scores(liked_ix, [1.0] * len(liked_ix), c.n)
        N = r.candidate_pool
        def topn(x, m):
            idx = np.nonzero(m)[0]
            return idx[np.lexsort((idx, -x[idx]))[:N]]
        pool = np.zeros(c.n, bool); mode = "personalized"
        has_c, has_f = bool((ok & (content > 0)).any()), bool((ok & cf_av).any())
        if has_c: pool[topn(content, ok & (content > 0))] = True
        if has_f: pool[topn(cf, ok & cf_av)] = True
        if not (has_c or has_f): mode = "popularity_fallback"
        pool[topn(self.pop.score, ok)] = True                      # popularity retrieval source (low weight)
        popav = pool & (self.pop.users >= r.pop_min_support) if (r.pop_min_support and mode == "personalized") else pool
        comp = {"content": pool & has_c, "cf": pool & cf_av, "pop": popav}
        # bounded rank transform WITHIN the retrieved pool (never raw scores across components)
        s_c = rank_pct(content, comp["content"]); s_f = rank_pct(cf, comp["cf"]); s_p = rank_pct(self.pop.score, comp["pop"])
        total = np.zeros(c.n, np.float32); wsum = np.zeros(c.n, np.float32)
        for name, s in (("content", s_c), ("cf", s_f), ("pop", s_p)):
            if mode == "popularity_fallback" and name != "pop": continue
            total += W[name] * s * comp[name]; wsum += W[name] * comp[name]
        score = np.where(wsum > 0, total / np.maximum(wsum, 1e-9), 0).astype(np.float32); score[~pool] = -1
        top = np.lexsort((np.arange(c.n), -score))[: r.candidate_pool]; top = top[score[top] >= 0]
        n_cold = r.cold_slots if (mode == "personalized" and has_c) else 0
        chosen = self._mmr(top, score, r.mmr_lambda, r.limit - n_cold)
        cold_ids = set()
        if n_cold:
            m = ok & (content > 0) & (self.pop.users <= r.cold_threshold); m[chosen] = False
            extra = topn(content, m)[:n_cold]
            if len(extra) < n_cold:                         # no (or too few) cold candidates: give the slot back to the main list
                chosen = self._mmr(top, score, r.mmr_lambda, r.limit - len(extra))
                extra = [i for i in extra if i not in chosen]
            chosen = chosen + [int(i) for i in extra]; cold_ids = set(int(i) for i in extra)
            for i in extra: s_c[i] = rank_pct(content, comp["content"] | m)[i]
        out = []
        for rank, i in enumerate(chosen, 1):
            out.append({"game_id": c.ids[i], "title": c.games[i]["title"], "rank": rank, "score": float(score[i]),
                        "components": {"content": float(s_c[i]) if (comp["content"][i]) else None,
                                       "cf": float(s_f[i]) if comp["cf"][i] else None, "pop": float(s_p[i]) if comp["pop"][i] else None},
                        "reasons": self._reasons(i, r, liked_ix, content, cf_av, mode) + ([{"code": "new_title_content_match", "train_users": int(self.pop.users[i])}] if i in cold_ids else []), "mode": mode,
                        "model_version": self.version})
        return out

    def _mmr(self, cand, score, lam, k):
        X = self.cat.X; chosen = []; rest = list(cand)
        while rest and len(chosen) < k:
            if not chosen: best = max(rest, key=lambda i: (score[i], -i))
            else:
                S = (X[rest] @ X[chosen].T).toarray().max(1)
                val = lam * score[rest] - (1 - lam) * S
                best = rest[int(np.lexsort((np.array(rest), -val))[0])]
            chosen.append(best); rest.remove(best)
        return chosen

    def _reasons(self, i, r, liked_ix, content, cf_av, mode):
        c = self.cat; out = []
        if mode == "popularity_fallback":
            return [{"code": self.pop.reason_code, "users": int(self.pop.users[i])}]
        if liked_ix:
            sims = (c.X[i] @ c.X[liked_ix].T).toarray().ravel(); j = int(np.argmax(sims))
            if sims[j] > 0:
                shared = sorted(c.tagsets[i] & c.tagsets[liked_ix[j]])[:3]
                out.append({"code": "similar_to_liked", "liked": c.games[liked_ix[j]]["title"], "shared_tags": shared})
        if cf_av[i] and self.cf is not None:
            for g in liked_ix:
                m = np.nonzero(self.cf.nbr[g] == i)[0]
                if len(m): out.append({"code": "liked_by_overlapping_players", "via": c.games[g]["title"],
                                       "co_count": int(self.cf.support[g][m[0]])}); break
        want = {re.sub(r"\W+", "_", t.lower()) for t in r.intent_tags}
        hit = sorted(t for t in c.tagsets[i] if re.sub(r"\W+", "_", t) in want)
        if hit: out.append({"code": "matches_requested_tags", "tags": hit})
        for s in r.required_specs + r.any_specs:
            if s in c.specs[i]: out.append({"code": "verified_spec", "spec": s})
        return out
