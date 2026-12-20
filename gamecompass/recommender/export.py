"""Export a SUBSET model for the web runtime + golden cases from the Python engine (offline/online consistency tests).
Outputs go to ../web/public/data (gitignored: derived from data with no stated redistribution license)."""
import json, os, numpy as np, config as C
from engine import *

N_GAMES = 1500; OUT = "../web/public/data"; os.makedirs(OUT, exist_ok=True)
P = "../data/processed"; full = load_catalog(f"{P}/catalog.json"); z = np.load(f"{P}/interactions.npz")
tr_end = int(np.datetime64(C.TRAIN_END, "D").astype(int)); tr = z["day"] <= tr_end
cnt = np.bincount(z["item"][tr], minlength=full.n)
usable = [i for i in range(full.n) if full.games[i]["tags"] and full.games[i]["genres"] and full.games[i]["title"]]
sel = sorted(sorted(usable, key=lambda i: (-cnt[i], i))[:N_GAMES])
remap = {old: new for new, old in enumerate(sel)}
games = [full.games[i] for i in sel]
cat = Catalog(games)
m = np.isin(z["item"][tr], sel)
u, it = z["user"][tr][m], np.array([remap[i] for i in z["item"][tr][m]])
pop = Popularity(u, it, cat.n); cf = ItemItemCF(u, it, cat.n)
FW = json.load(open("../data/manifests/evaluation_report.json"))["frozen_weights"]
CFG = {"weights": FW, "mmr_lambda": 0.8, "cold_slots": 1, "cold_threshold": 5, "candidate_pool": 200, "limit": 10}
version = f"subset{N_GAMES}-{C.PREPROCESS_VERSION}-train{C.TRAIN_END}-seed{C.SEED}"
rec = Recommender(cat, pop, cf, version)

X = cat.X.tocsr(); X.sort_indices()
vecs = [[[int(j), round(float(v), 6)] for j, v in zip(X.indices[X.indptr[i]:X.indptr[i + 1]], X.data[X.indptr[i]:X.indptr[i + 1]])] for i in range(cat.n)]
art = {"model_version": version, "config": CFG, "vocab": cat.vocab.tolist(),
       "games": [{"id": g["game_id"], "title": g["title"], "release": g["release_date"], "genres": g["genres"], "tags": g["tags"],
                  "specs": g["specs"], "url": g["url"], "developer": g["developer"], "train_users": int(pop.users[i])} for i, g in enumerate(games)],
       "vecs": vecs, "pop": [round(float(x), 6) for x in pop.score],
       "cf": {"nbr": cf.nbr.tolist(), "sim": [[round(float(x), 6) for x in r] for r in cf.sim], "support": cf.support.tolist()}}
json.dump(art, open(f"{OUT}/model.json", "w"), separators=(",", ":"))

rng = np.random.default_rng(C.SEED); ids = cat.ids; cases = []
tagpool = ["relaxing", "casual", "puzzle", "co-op", "strategy", "rpg", "indie", "horror", "racing", "sandbox"]
for k in range(40):
    n = int(rng.integers(0, 4)); liked = [ids[i] for i in rng.choice(cat.n, n, replace=False)] if n else []
    req = {"liked": liked, "hidden": [ids[i] for i in rng.choice(cat.n, int(rng.integers(0, 3)), replace=False)],
           "disliked": [ids[int(rng.integers(0, cat.n))]] if k % 5 == 0 else [],
           "intent_tags": list(rng.choice(tagpool, int(rng.integers(0, 3)), replace=False)) if k % 2 else [],
           "required_specs": ["Local Co-op"] if k % 7 == 0 else [], "any_specs": []}
    r = Request(**{**req, **{"limit": 10, "mmr_lambda": 0.8, "weights": FW, "cold_slots": 1}})
    out = rec.recommend(r)
    cases.append({"request": req, "expected": [{"id": o["game_id"], "mode": o["mode"], "reasons": [x["code"] for x in o["reasons"]]} for o in out]})
json.dump({"model_version": version, "cases": cases}, open(f"{OUT}/golden.json", "w"))
print("exported", cat.n, "games; vocab", len(cat.vocab), "; items with CF neighbours", int(cf.has_neighbors.sum()), "; size MB", round(os.path.getsize(f"{OUT}/model.json") / 1e6, 2))
