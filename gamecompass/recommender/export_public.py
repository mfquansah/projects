"""Export the PUBLIC model (Wikidata CC0 catalog, content-only) for the web runtime + golden cases. Safe to commit and publish.
No interaction data exists for this catalog: no collaborative component, popularity is replaced by labelled Wikipedia-sitelink notability.
Weights are the brief's initial untuned hypotheses (0.45 content / 0.15 notability, renormalised); nothing here was evaluated offline."""
import json, os, numpy as np
from engine import *
OUT = "../web/public/data-public"; os.makedirs(OUT, exist_ok=True)
src = json.load(open("../data/catalog_public/games.json")); games = src["games"]
cat = Catalog(games); pop = NotabilityPopularity([g["sitelinks"] for g in games])
CFG = {"weights": {"content": 0.45, "cf": 0.0, "pop": 0.15}, "mmr_lambda": 0.8, "cold_slots": 0, "cold_threshold": 0, "candidate_pool": 200, "limit": 10}
version = "public-wikidata-2026-12-20-content-v1"; rec = Recommender(cat, pop, None, version)
X = cat.X.tocsr(); X.sort_indices()
vecs = [[[int(j), round(float(v), 6)] for j, v in zip(X.indices[X.indptr[i]:X.indptr[i + 1]], X.data[X.indptr[i]:X.indptr[i + 1]])] for i in range(cat.n)]
meta = {"dataset": "wikidata", "source_name": "Wikidata (CC0 structured data)", "retrieved": src["retrieved"], "popularity": "notability", "has_collaborative": False, "has_ratings": True,
        "listing_noun": "Wikidata record", "evidence_phrase": "recorded in Wikidata", "banner": "Independent prototype on a Wikidata snapshot (CC0), retrieved 2026-12-20. No play data and no Luna availability, prices or devices are modeled.",
        "record_label": "Wikidata record"}
art = {"model_version": version, "meta": meta, "config": CFG, "vocab": cat.vocab.tolist(),
       "games": [{"id": g["game_id"], "title": g["title"], "release": g["release_date"], "genres": g["genres"], "tags": g["tags"], "specs": g["specs"], "url": g["url"],
                  "developer": g["developer"], "train_users": int(g["sitelinks"]), "esrb": g["esrb"], "pegi": g["pegi"], "platforms": g["platforms"]} for g in games],
       "vecs": vecs, "pop": [round(float(x), 6) for x in pop.score], "cf": {"nbr": [[-1]] * cat.n, "sim": [[0]] * cat.n, "support": [[0]] * cat.n}}
json.dump(art, open(f"{OUT}/model.json", "w"), separators=(",", ":"))
rng = np.random.default_rng(13); ids = cat.ids; cases = []
tagpool = ["first-person shooter", "role-playing video game", "platform game", "survival horror", "real-time strategy", "adventure video game", "action game"]
for k in range(40):
    n = int(rng.integers(0, 4)); liked = [ids[i] for i in rng.choice(cat.n, n, replace=False)] if n else []
    req = {"liked": liked, "hidden": [ids[i] for i in rng.choice(cat.n, int(rng.integers(0, 3)), replace=False)], "disliked": [ids[int(rng.integers(0, cat.n))]] if k % 5 == 0 else [],
           "intent_tags": list(rng.choice(tagpool, int(rng.integers(0, 3)), replace=False)) if k % 2 else [], "required_specs": ["Co-op"] if k % 7 == 0 else [], "any_specs": []}
    out = rec.recommend(Request(**{**req, "limit": 10, "mmr_lambda": 0.8, "weights": CFG["weights"], "cold_slots": 0}))
    cases.append({"request": req, "expected": [{"id": o["game_id"], "mode": o["mode"], "reasons": [x["code"] for x in o["reasons"]]} for o in out]})
json.dump({"model_version": version, "cases": cases}, open(f"{OUT}/golden.json", "w"))
print("public model:", cat.n, "games, vocab", len(cat.vocab), "MB", round(os.path.getsize(f"{OUT}/model.json") / 1e6, 2), "| empty-result cases:", sum(1 for c in cases if not c["expected"]))
