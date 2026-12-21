"""Normalise the bounded Wikidata snapshot (CC0 structured facts) into the public catalog + coverage report.
Inputs: data/raw/wikidata/{q1.json,p_*.json} (fetched with documented queries, rate-limited, generic User-Agent).
Outputs: data/catalog_public/games.json (committable) and data/manifests/wikidata_coverage.json.
Missing values stay missing (unknown), never false. Titles are Wikidata English labels; no images or article text are used."""
import json, hashlib, collections, datetime as dt, os
RAW = "../data/raw/wikidata"; OUT = "../data/catalog_public"; MAN = "../data/manifests"
q1 = json.load(open(f"{RAW}/q1.json"))["results"]["bindings"]
ids = list(dict.fromkeys(b["item"]["value"].rsplit("/", 1)[1] for b in q1))  # an item can have several Steam IDs; keep one row per Wikidata item
steam = {b["item"]["value"].rsplit("/", 1)[1]: b["steam"]["value"] for b in q1}; sl = {b["item"]["value"].rsplit("/", 1)[1]: int(b["sl"]["value"]) for b in q1}
def load(n):
    d = collections.defaultdict(set)
    for i, v in json.load(open(f"{RAW}/p_{n}.json")): d[i].add(v)
    return d
L, D, G, M, P, E, PG, DV = [load(n) for n in ("label", "date", "genre", "mode", "platform", "esrb", "pegi", "developer")]
SPEC = {"single-player video game": "Single-player", "multiplayer video game": "Multi-player", "co-op mode": "Co-op", "shared/splitscreen multiplayer": "Shared/Split Screen",
        "hotseat": "Local Multi-Player", "multiplayer online game": "Online Multi-Player", "two-player video game": "Multi-player", "massively multiplayer online game": "MMO"}
TAGMODE = {"player versus player": "PvP", "player versus environment": "PvE", "bot multiplayer": "Bot Multiplayer", "lan multiplayer": "LAN Multiplayer", "survival mode": "Survival Mode"}
ESRB = {"Everyone": ("E", 0), "Kids to Adults": ("E", 0), "Everyone 10+": ("E10+", 1), "Teen": ("T", 2), "Mature 17+": ("M", 3), "Adults Only 18+": ("AO", 4)}
cap = lambda s: s[:1].upper() + s[1:]
games, dropped = [], collections.Counter()
for i in ids:
    if not L.get(i): dropped["no_english_label"] += 1; continue
    title = sorted(L[i])[0]
    specs, tags = [], []
    for m in sorted(M.get(i, [])):
        k = m.lower()
        if k in SPEC: specs.append(SPEC[k])
        elif k in TAGMODE: tags.append(TAGMODE[k])
        else: tags.append(cap(m))
    if "co-op mode" in {m.lower() for m in M.get(i, [])} : pass
    genres = sorted(cap(g) for g in G.get(i, []))
    esrb = sorted({ESRB[v][0] for v in E.get(i, []) if v in ESRB}, key=lambda c: [x[0] for x in ESRB.values()].index(c)); pegi = sorted(v.replace("PEGI ", "") for v in PG.get(i, []))
    date = min(D[i])[:10] if D.get(i) else None
    games.append({"game_id": i, "title": title, "release_date": date, "genres": genres, "tags": sorted(set(genres + tags)), "specs": sorted(set(specs)),
                  "esrb": esrb, "pegi": pegi, "platforms": sorted(cap(p) for p in P.get(i, [])), "developer": sorted(DV.get(i, [])) and sorted(DV[i])[0] or None,
                  "url": f"https://www.wikidata.org/wiki/{i}", "steam_app_id": steam.get(i), "sitelinks": sl[i], "early_access": False})
    if not specs: dropped["_no_mode_listed_kept"] += 1
games.sort(key=lambda g: (-g["sitelinks"], g["game_id"]))
json.dump({"source": "Wikidata (CC0 structured data)", "retrieved": "2026-12-20", "games": games}, open(f"{OUT}/games.json", "w"), indent=0, ensure_ascii=False)
h = lambda f: hashlib.sha256(open(f"{RAW}/{f}", "rb").read()).hexdigest()
n = len(games); cnt = lambda f: sum(1 for g in games if f(g))
cov = {"retrieved": "2026-12-20", "endpoint": "https://query.wikidata.org/sparql (POST, one query per property, 65 s spacing, generic User-Agent)", "selection": "instance of video game (Q7889) with a Steam application ID (P1733), top 1500 by Wikipedia sitelink count",
       "licence": "Wikidata structured data is CC0 (https://www.wikidata.org/wiki/Wikidata:Licensing). No images, article text or third-party assets used.",
       "candidates": len(ids), "kept_with_english_label": n, "dropped": dict(dropped), "snapshot_sha256": {f: h(f) for f in sorted(os.listdir(RAW)) if f.startswith("p_") or f == "q1.json"},
       "coverage": {"genre": cnt(lambda g: g["genres"]), "release_date": cnt(lambda g: g["release_date"]), "any_mode": cnt(lambda g: g["specs"] or any(t in ("PvP", "PvE", "Bot Multiplayer", "LAN Multiplayer") for t in g["tags"])),
                    "single_player": cnt(lambda g: "Single-player" in g["specs"]), "multiplayer_or_coop": cnt(lambda g: any(s in g["specs"] for s in ("Multi-player", "Co-op", "Local Multi-Player", "Shared/Split Screen", "Online Multi-Player", "MMO"))),
                    "co_op": cnt(lambda g: "Co-op" in g["specs"]), "same_room_listed": cnt(lambda g: any(s in g["specs"] for s in ("Local Multi-Player", "Shared/Split Screen"))), "online_listed": cnt(lambda g: any(s in g["specs"] for s in ("Online Multi-Player", "MMO"))),
                    "esrb": cnt(lambda g: g["esrb"]), "pegi": cnt(lambda g: g["pegi"]), "esrb_or_pegi": cnt(lambda g: g["esrb"] or g["pegi"]), "platforms": cnt(lambda g: g["platforms"]), "developer": cnt(lambda g: g["developer"]),
                    "conflicting_esrb": cnt(lambda g: len(g["esrb"]) > 1)},
       "esrb_distribution": collections.Counter(c for g in games for c in g["esrb"]), "distinct_genres": len({x for g in games for x in g["genres"]}),
       "known_gaps": ["No player counts", "No session length", "No popularity or play data (sitelinks measure documentation, not play)", "Same-room play recorded for very few games", "Platform is compatibility metadata, not cloud/service availability", "Release date is the earliest recorded; precision varies"]}
json.dump(cov, open(f"{MAN}/wikidata_coverage.json", "w"), indent=1); print(json.dumps({k: cov[k] for k in ("candidates", "kept_with_english_label", "coverage", "esrb_distribution", "distinct_genres")}, indent=1))
