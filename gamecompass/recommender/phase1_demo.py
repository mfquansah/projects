"""Phase 1: fit on TRAIN window only, then run real recommendations end to end. Writes data/manifests/phase1_report.json"""
import json, time, hashlib, numpy as np, datetime as dt
import config as C
from engine import *

P = "../data/processed"
cat = load_catalog(f"{P}/catalog.json"); z = np.load(f"{P}/interactions.npz")
day = lambda s: int(np.datetime64(s, "D").astype(int))
tr = z["day"] <= day(C.TRAIN_END); va = (z["day"] > day(C.TRAIN_END)) & (z["day"] <= day(C.VAL_END)); te = z["day"] > day(C.VAL_END)
split = {"train": int(tr.sum()), "val": int(va.sum()), "test": int(te.sum()),
         "train_users": int(len(np.unique(z["user"][tr]))), "train_items": int(len(np.unique(z["item"][tr]))),
         "cat_items": cat.n, "train_cutoff": C.TRAIN_END, "val_end": C.VAL_END}
print(split)
pop = Popularity(z["user"][tr], z["item"][tr], cat.n)
t = time.time(); cf = ItemItemCF(z["user"][tr], z["item"][tr], cat.n); fit_s = time.time() - t
split["cf_fit_seconds"] = round(fit_s); split["items_with_cf_neighbors"] = int(cf.has_neighbors.sum())
print("cf fit", fit_s, "items w/ neighbors", cf.has_neighbors.sum())
rec = Recommender(cat, pop, cf, model_version=f"{C.PREPROCESS_VERSION}-train{C.TRAIN_END}-seed{C.SEED}")
np.savez_compressed(f"{P}/cf_train.npz", nbr=cf.nbr, sim=cf.sim, support=cf.support, pop=pop.score)

def find(title):
    m = [(int(pop.users[i]), i) for i, g in enumerate(cat.games) if g["title"].lower() == title.lower()]
    return cat.ids[max(m)[1]] if m else None
def show(label, req):
    out = rec.recommend(req); print("\n==", label)
    for o in out: print(f'{o["rank"]:>2} {o["title"][:38]:<38} s={o["score"]:.2f} c={o["components"]["content"]} f={o["components"]["cf"]} | {[r["code"] for r in o["reasons"]]}')
    return out
res = {}
res["cold_start"] = show("cold start (no input) -> eligible popularity", Request(limit=8))
liked = [find(t) for t in ("Overcooked", "Portal 2")]; print("resolved liked ids:", liked)
res["liked"] = show("likes Overcooked + Portal 2", Request(liked=[g for g in liked if g], limit=8))
res["intent_coop"] = show("intent: relaxing/casual + Local Co-op required (hard)", Request(intent_tags=["relaxing", "casual"], required_specs=["Local Co-op"], limit=8))
g2 = [find(t) for t in ("Invisible, Inc.", "Hollow Knight")]
res["liked_tactics"] = show("likes Invisible, Inc. + Hollow Knight", Request(liked=[g for g in g2 if g], limit=8))
res["liked_hide"] = show("same likes, hide top result", Request(liked=[g for g in liked if g], hidden=[res["liked"][0]["game_id"]], limit=8))
neigh = {}
for tname in ("Overcooked", "Portal 2", "Hollow Knight", "Invisible, Inc.", "Stardew Valley"):
    g = find(tname)
    if g is None: neigh[tname] = "not in catalog"; continue
    i = cat.ix[g]; neigh[tname] = [(cat.games[j]["title"], round(float(s), 3), int(c)) for j, s, c in zip(cf.nbr[i][:5], cf.sim[i][:5], cf.support[i][:5]) if j >= 0]
print("\nCF neighbours:", json.dumps(neigh, indent=1))
t = time.time(); [rec.recommend(Request(liked=[g for g in liked if g], limit=10)) for _ in range(20)]
lat = (time.time() - t) / 20
json.dump({"split": split, "model_version": rec.version, "sample_requests": {k: [{"title": o["title"], "score": o["score"], "components": o["components"], "reasons": o["reasons"]} for o in v] for k, v in res.items()},
           "cf_neighbors": neigh, "mean_latency_s_20_runs_warm": round(lat, 3)}, open("../data/manifests/phase1_report.json", "w"), indent=1)
print("latency/request (warm, incl. python eligibility loop):", round(lat, 3))
