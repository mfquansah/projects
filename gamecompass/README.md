# GameCompass

**Live demo: https://gamecompass-nu.vercel.app** · Portfolio prototype for explainable game discovery and personalization.

![Discovery page](docs/screenshots/discover.png)

**What it is.** A working recommender (popularity, content similarity, item-item collaborative filtering, hybrid ranking with diversity) behind a discovery page, a Game Night mode for groups, and a page that explains every result. Each recommendation shows its reason and its evidence.

**Look at these first**
1. `/` Overview, then `/case-study`: a product perspective on game discovery, with the ideas, risks and how I would test them.
2. `/demo` (discovery) and `/game-night`: the working prototype.
3. `/behind` (Evaluation) and `docs/methodology.md`: the test protocol and results, including where the model did not beat popularity.

**Honest limits.** Independent prototype built with generative AI under my direction. Not an Amazon Luna product or a live cloud-gaming service. Offline recommendation results do not establish online customer or business impact. The public site runs on a CC0 Wikidata catalog (content-only, not evaluated offline); the Steam research data and model stay private because the data has no stated license.

| Game Night | Mobile |
|---|---|
| ![Game Night](docs/screenshots/game-night.png) | ![Mobile](docs/screenshots/mobile.png) |

## Status
| Area | State |
|---|---|
| Data preflight, preprocessing, chronological split | Done (UCSD Steam v2; counts in `data/manifests/preflight_report.json`) |
| Engine (Python reference + TypeScript port, golden parity) | Done |
| Offline evaluation + cold-item fix | Done; see `docs/methodology.md` |
| Discovery UI, detail, feedback, Game Night, "Behind the recommendations" | Done (local) |
| Public catalog | Built from Wikidata (CC0): 1,214 games, content-only, not evaluated offline (`docs/methodology.md`) |
| Public deployment | **Not deployed.** Needs owner approval. The Steam-derived model must never be deployed (no stated license) |
| Online experiment | Plan only (`docs/experiment-plan.md`) |

## Public catalog reproduction
```bash
python3 data/raw/wikidata/fetch2.py        # rate limited, ~15 min
python3 recommender/wikidata_catalog.py
python3 recommender/export_public.py
python3 data/raw/wikidata/fetch3.py && python3 data/raw/wikidata/commons.py   # image and license metadata
python3 recommender/build_media.py
```

## Reproduce (you need your own copy of the permitted data)
```bash
python3 -m venv .venv && .venv/bin/pip install -r requirements.txt
mkdir -p data/raw/ucsd   # place steam_games.json.gz and steam_reviews.json.gz from the UCSD page (sha256 in data/manifests/preflight_report.json)
.venv/bin/python recommender/ingest.py --raw data/raw/ucsd --out data/manifests      # preflight report
(cd recommender && ../.venv/bin/python preprocess.py --raw ../data/raw/ucsd --out ../data/processed)
(cd recommender && ../.venv/bin/python evaluate.py && ../.venv/bin/python evaluate_fix.py)  # ~7 min each on 4 CPUs
(cd recommender && ../.venv/bin/python export.py && ../.venv/bin/python export_results.py)
.venv/bin/python -m pytest tests -q                                                   # 13 Python tests
cd web && npm install && npm test && npm run build && npx next start -p 3100          # 59 web tests
```
Pinned: Python 3.13, numpy 2.3, scipy 1.16, pandas 2.3, scikit-learn 1.7; Node 22, Next 16.5.3, React 19.3.1, Vitest 5.1.2. Seed 13. Protocol constants are in `recommender/config.py`.

## Layout
`recommender/` offline pipeline and engine, `web/` Next.js app (`lib/recommend/` runtime engine), `docs/` brief, methodology, sources and rights, experiment plan, mockup, `data/manifests/` aggregate reports, `tests/` Python tests.

## Known limits
Review-based engagement signal (not likes); retrospective metadata; no player counts, age ratings or session lengths; intent parsing is a keyword dictionary; Game Night has no offline evaluation; fonts not bundled. See `docs/methodology.md`.
