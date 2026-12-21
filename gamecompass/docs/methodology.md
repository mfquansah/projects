# GameCompass methodology and offline results (Phase 2)

Source: UCSD Steam Video Game and Bundle Data v2 (Kang & McAuley; Wan & McAuley; Pathak et al.), no license stated, so raw data
and trained artifacts are private; only aggregates are published. Reproduce: `recommender/ingest.py`, `preprocess.py`, `evaluate.py`.
Full numbers: `data/manifests/evaluation_report.json`.

## Protocol (fixed before results were seen)
- **Positive signal:** a review with >= 2.0 hours played. This is an *engagement* signal, not a like or recommendation (v2 has no rating field). Duplicate user-item rows deduped (earliest kept).
- **Chronological split:** train <= 2017-06-30; validation 2017-07-01..09-30; test >= 2017-10-01 (data ends 2018-01-05). All models fit on train only.
- **Users:** history = train positives (latest 20 used as "liked"); all history is excluded from results. Targets = window positives not in history. Unobserved items are not negatives.
- **Universe:** catalog games with known release date on or before the window start (26,767 of 32,131 for test). Full-universe ranking; no sampled negatives.
- **Cohorts (test):** returning (>=5 prior positives; 62,024 eligible), sparse (1-4; 144,586), new (0; 232,280), item-cold (targets with <=5 train users; 49,557). Deterministic samples (seed 13): 2,000 users per cohort, 1,500 item-cold.
- **Tuning:** 8 hybrid weight settings compared on validation only (1,000 users); best NDCG@10 frozen (content 0.30, CF 0.50, popularity 0.20) before the test run. The brief's initial weights (0.45/0.35/0.15) are reported too.
- **CIs:** user-bootstrap, 300 resamples, 95%.

## Test results, K=10 (recall / NDCG, 95% CI on NDCG)
| Cohort | Popularity | Content | Item-item CF | Hybrid (tuned, MMR 0.8) |
|---|---|---|---|---|
| Returning | 0.057 / **0.038** [.033,.045] | 0.026 / 0.016 [.012,.020] | 0.052 / 0.034 [.029,.039] | 0.053 / 0.031 [.027,.035] |
| Sparse | 0.064 / 0.034 [.028,.039] | 0.029 / 0.020 [.015,.025] | 0.067 / **0.039** [.032,.045] | 0.071 / 0.038 [.032,.045] |
| New (no history) | 0.101 / 0.065 [.057,.074] | n/a | n/a | same as popularity (fallback) |
| Item-cold | 0 | **0.021 / 0.011** | 0 | 0 |

Other: catalog coverage@10 across 2,000 returning users: popularity 0.2%, CF 3.0%, hybrid 2.6%, content 7.9%. Intra-list diversity (1 - mean TF-IDF cosine): content 0.56, hybrid 0.72 with MMR vs 0.68 without. Hard-constraint check: 0 violations in 3,000 results (300 requests, required spec "Local Co-op"). Latency: p50 12.8 ms, p95 13.5 ms (in-process Python, single thread, warm, history <= 20).

## What this shows
- **Personalization did not beat popularity for returning users.** Popularity's NDCG@10 (0.038) is at least as high as the hybrid's (0.031), with overlapping intervals. The tuned hybrid is a large improvement over the initial hypothesised weights (0.027) but not over the baseline.
- **Sparse users:** CF and hybrid+MMR are about equal to popularity (overlapping CIs). No demonstrated lift.
- **Item cold start:** only the content model retrieves any cold-item positives; CF and popularity score zero by construction. The hybrid at the tuned weights also scores ~0 there, so its cold-item behaviour is a known weakness to fix (e.g. a content/exploration slot).
- **Diversity/coverage trade-off is real:** MMR 0.8 raised diversity at no measurable relevance cost; popularity recommends ~0.2% of the catalog.

## Limitations
- Offline proxy only; no claim about first play, retention or any business outcome.
- Reviews are an engagement signal skewed toward popular games and apparently the most recent reviews per game (e.g. Stardew Valley has none before the cutoff), which favours popularity and makes the split harsher for some titles.
- Tags, genres and specs are a retrospective scrape (~2018), not as-of snapshots (time-varying metadata leakage risk). Only release date is used for the as-of universe.
- Items with unknown release dates (about 6% of catalog) are excluded from the universe; 78,671 held-out targets fell outside it.
- 2,000-user samples per cohort; cohort users are those who reviewed in the window, so they are active reviewers.
- Test windows use train-only history; no refit on train+validation.
- The catalog has no player counts or age ratings, so Game Night can verify play mode only.

## Cold-item fix (follow-up)
The hybrid scored ~0 on cold items because a low-support item's popularity rank counted as a near-zero component. Seven predeclared variants
were compared on **validation only** (rule: maximise item-cold NDCG@10 provided returning and sparse NDCG@10 keep >= 95% of the unmodified hybrid).
Treating popularity as unavailable below 5 train users found many more cold items (val item-cold NDCG 0.040) but roughly halved returning/sparse NDCG, so
it was inadmissible. Chosen: **1 reserved result slot** for the best content-matched low-support title, labelled "new_title_content_match".

Test rerun (same samples; not pristine, since the weakness was first seen on test), NDCG@10 before -> after:
returning 0.0312 -> 0.0315; sparse 0.0381 -> 0.0380; item-cold 0.000 -> 0.0051 (recall@10 0.0175). Still below the content-only model on cold items (0.011).
This is a trade-off, not a solution: more cold exposure costs warm relevance. Details: `data/manifests/evaluation_report_v2.json`.

## Game Night (Phase 4)
Implemented in `web/lib/recommend/gamenight.ts` (TypeScript only; the Python engine has no group mode, so there is no Python golden parity for it, only unit tests in `web/tests/gamenight.test.ts` on a synthetic fixture).
- **Evidence tiers.** *Listed* = store spec (Local Co-op, Local Multi-Player, Shared/Split Screen, Online Co-op, Online Multi-Player, Co-op, Multi-player). *Community* = user tag (Local Multiplayer, PvP, Competitive, Team-Based, 4 Player Local). Unknown is never a match.
- **Confirmed** needs every requested attribute listed. **Partly confirmed** allows community tags for some attribute. Competitive has no listed field, so it can never be confirmed.
- **Player count** is not in the source. The only signal is the community tag "4 Player Local"; for >4 people in one room, games with that tag are excluded. Otherwise the card says the cap is not in the source.
- **Age/content ratings** and **session length** are not in the source. Selecting an age rating returns no matches by design and offers an "ignore age" relaxation. No suitability is inferred from genre or art.
- **Group ranking.** Per-person content fit (optional tag picks), blended 0.5 x mean + 0.5 x minimum, then 0.8 x that rank + 0.2 x popularity rank, MMR lambda 0.8. Hard filters are applied first and never traded for taste.
- **No-match flow** lists the most common exclusion reasons and offers only relaxations that would actually produce matches.
- On the 1,500-game subset (4 players, one room, co-op): 895 list or tag multiplayer, 209 same-room, 184 co-op; 87 confirmed and 97 partly confirmed. Not evaluated offline: there is no labeled group data.

## Public catalog (Wikidata)
Built by `recommender/wikidata_catalog.py` and `recommender/export_public.py` from a Wikidata snapshot (CC0), 1,214 games.
- **Content-only.** No play data, so no collaborative component. "Popularity" is replaced by Wikipedia sitelink notability, labelled as documentation breadth, not play.
- **Untuned weights** (content 0.45, popularity 0.15). **Not evaluated offline**: the Steam results do not transfer.
- **Game Night** gains real ESRB filtering (949 of 1,214 rated; the strictest value is used when records conflict, 11 games). Same-room (8 games) and online (2) modes are sparsely recorded, so results there are thin by design. Unknown is never a match.
- Platforms are shown as recorded compatibility, not cloud or service availability.
- Switch: `NEXT_PUBLIC_DATASET=steam` uses the private local Steam model.

## Search wording (intent parsing)
**Search test (40 phrases).** I ran 40 phrases I wrote (10 plain keywords, 12 moods, 8 situations, 3 named games, 7 edge cases) through the real parser, the AI fallback and the public recommender. Results are in `docs/search-test.json`. The ratings are my own judgement, not an independent rater's, and 40 phrases is a smoke test, not a measurement.
- Keyword rules handled 14 phrases. The AI fallback was called for 26 (one call failed on the first try and worked on retry).
- 27 were sensible, 4 weak or unverifiable (for example "no violence at all" cannot be checked, because violence isn't in the data), 3 missed ("a game I can play alone", "party game for a birthday", and "role-playing adventure", which dropped the RPG tag; the last is now fixed), and 6 correctly returned no match or no tags (gibberish, an injection attempt, "free games", "what's the weather", and "funny co-op game", where the catalog has only 2 comedy games and neither is co-op).
- **A ranking defect found by this test.** Before the fix, matching tags did not reliably decide the results: "racing" returned Grand Theft Auto V and The Sims first, though the catalog has 44 racing games. I believe the cause is how the ranker blends content and popularity scores (both are converted to ranks), which lets very popular games with no tag match outrank tagged ones in a small catalog. I did not retune the blend; I fixed the symptom with a filter. The fix is an opt-in `intent_strict` request flag (in both the Python reference and the TypeScript port) that limits results to games carrying at least one requested tag. The demo now uses it, so "racing" returns Crazy Taxi, Re-Volt and F1 games. Offline evaluation does not use intent tags, so its results are unchanged.

**LLM fallback.** If no keyword rule matches, `/api/interpret` asks a small language model (Claude Haiku via Vercel AI Gateway) to choose up to 4 tags from the catalog's own tag list. Replies are validated against that list, so it cannot add tags or games that don't exist; the UI labels the result as an AI guess and every chip is removable. Guards: 120-character input, 600 output tokens, 8 calls per visitor per hour and 300 per day (in-memory, best effort per server instance). It was not evaluated offline. Ranking itself involves no LLM.

The first-pass parser is a keyword dictionary. Where the catalog has no tag for a mood word (Wikidata has no "relaxing", "casual", "funny" or "story"), it falls back to a short list of genres people often pair with it, tells the user it is a guess, and shows each genre as a removable chip. "Challenging" has no such fallback and is reported as ignored. The mapping is a judgment call, was not tuned or evaluated, and is not used when the catalog has the mood tag itself.
