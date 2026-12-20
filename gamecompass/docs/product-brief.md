# GameCompass
## Intelligent game discovery & personalization — product brief

**Owner:** Michael Quansah  
**Purpose:** Independent portfolio prototype exploring consumer game discovery, recommendation systems and AI-powered personalization.  
**Target opportunity:** Amazon Luna, Senior Product Manager, Discovery & Personalization (Job 10620493).  
**Status:** Implementation specification; data has not yet been downloaded or models trained.

## 1. Executive summary

GameCompass helps people find games they want to play, whether they are discovering games for the first time, returning to a familiar catalog, or looking for a game that works for an entire group.

The product combines a polished, accessible discovery experience with an actual reusable recommendation service. It uses real game metadata, real historical interaction data where permitted, and explicit preferences and interactions from the demo session. It retrieves eligible games, calculates personalized scores, diversifies results, explains why games are recommended, and updates those recommendations as a user expresses new preferences.

The flagship experience is **Find your next game**, including a distinct **Game Night** mode that helps people select a game for a shared occasion. It works for casual players as well as experienced gamers. A visitor should be able to understand the product and experience recommendations changing within 60 seconds.

This is not a generic AI chatbot, a copy of Amazon Luna, a game-streaming service, or a dashboard with fictitious business results.

## 2. Context and opportunity

The Amazon Luna hiring leader described a mission to make gaming accessible to more people and to rethink how products are built and operated with AI. She values curious, entrepreneurial builders who can solve ambiguous problems at scale. That informs the prototype's priorities: reduce friction for unfamiliar customers, design for everyday contexts rather than only dedicated gamers, and show the underlying engineering and measurement choices.

The job description emphasizes:
- Discovering games that customers want to start and return to.
- Reusable recommendation services and APIs.
- Customer behavior, content attributes, cross-device discovery and signal quality.
- Retrieval, ranking and experimentation.
- Cold-start users and games with sparse historical interactions.
- Assessing generative AI for relevance, quality, latency and cost.
- Translating strategy into technical requirements and delivery.

Source: https://www.amazon.jobs/en/jobs/10620493/senior-product-manager-discovery-personalization-amazon-games

Treat these as publicly described product challenges, not evidence of gaps in Luna's current product. GameCompass is an independent exploration, not affiliated with Amazon. Do not use its brand, recreate its interface, or represent its catalog, customer data or proprietary ranking algorithm.

## 3. Problem and product hypothesis

A large game catalog can become a discovery problem, especially for people who do not know gaming terminology or have little gameplay history. Static genre categories and popularity lists may not account for the user's immediate situation: available time, device, preferred play mode, experience, group composition or desire for something different from previous games.

**Hypothesis:** Combining a lightweight understanding of player intent with transparent recommendation logic can reduce the effort required to find a relevant game and help users confidently choose what to play.

The business hypothesis is that better discovery increases first play and subsequent engagement; that requires an actual online product experiment and cannot be established by an offline prototype. The demo measures ranking quality and preference responsiveness, not first-play or retention uplift.

## 4. Users and jobs to be done

| Persona | Job | Design response |
|---|---|---|
| New/casual player | Find a game without knowing what genres or titles to search | Easy preference setup, plain-language intent, visible reasons |
| Returning player | Discover a relevant next game, not just the most popular games | Personalized ranked rows based on observed preferences |
| Host / family / friends | Choose a game everyone can participate in tonight | Game Night mode with verified play-mode, player-count and content constraints |
| Experienced player | Find novel options consistent with their taste | Related titles, exploration/diversity controls, explicit feedback |
| Product/data lead | Understand and improve recommendation quality | Model comparison, evidence, instrumentation and experiment design |

Primary demo: a new player with limited history, then show the experience adapting through actual feedback. Game Night is the distinctive second path; it directly explores accessibility and shared living-room gaming.

## 5. Scope and product priorities

### P0 — launch-worthy MVP

1. Real catalog: aim for at least 150–300 actual, permitted game records; smaller well-verified sample is better than fabricated metadata.
2. Preference onboarding and natural-language/chip-based discovery.
3. Actual algorithms: popularity baseline from permitted historical interactions, TF-IDF/cosine content retrieval and item-item collaborative similarity trained on real historical data where accessible and permitted. Provide a hybrid ranker that consumes these signals.
4. New-user cold start, returning-session profile and interactive likes, skips, saves, and preference updates.
5. Ranked discovery feed, game detail, transparent recommendation explanations, and context constraints.
6. Game Night guided discovery with a validated subset of multiplayer titles.
7. Reproducible offline held-out evaluation against baselines and honest reporting of results/limitations.
8. A shared recommendation service/library with a typed request/response contract, usable across web, TV-style and mobile surfaces.
9. Public methodology and short product case study.

### P1 — expand after core works
- Actual semantic embeddings or bounded LLM intent parsing when justified by measurable improvements.
- Optional stronger implicit-feedback ALS model or learned re-ranker.
- Cross-device session continuity using separate consented anonymous profile IDs; TV remote/keyboard navigation.
- Additional curated games, correct region/device/service availability from an authorized source.
- More extensive cold-start evaluation; editorial feedback and exploration controls.

### Non-goals
No real game streaming, launch/purchase buttons that misrepresent execution, gameplay video, payment flows, account sign-up, personal identity collection, Amazon integration, production scale infrastructure, claiming access to Luna customers, LLM-only ranking, fabricated recommendation scores or simulated online experiment uplift. Do not build a separate generic AI Evaluation Lab. A concise recommender methodology and actual offline evaluation results are sufficient.

## 6. Data strategy: actual catalog and interaction records

### Primary candidate datasets

**A. UC San Diego / McAuley Lab — Steam Video Game and Bundle Data**
- https://cseweb.ucsd.edu/~jmcauley/datasets.html#steam_data
- https://berd-platform.de/records/6a6ct-e0t27
- Research archive documents reviews, play/purchase/recommendation signals, bundles and pricing. The underlying release is historic, not current player activity.
- Inspect exact files, timestamps, game ID joins, interaction definitions and rights. Obtain the subset necessary for experiments instead of loading the entire large archive indiscriminately. Follow original citation requirements.

**B. Game Recommendations on Steam — Anton Kozyriev (alternative candidate)**
- https://www.kaggle.com/datasets/antonkozyriev/game-recommendations-on-steam
- Inspect current dataset card, files, schema, dates and license; historical recommendations, playtime and game metadata are potential inputs.
- Do not claim the specific license or availability until verified. Respect download authorization and avoid copying mirrors of uncertain origin.

**C. Wikidata structured game metadata**
- https://www.wikidata.org/wiki/Wikidata:Data_access
- https://www.wikidata.org/wiki/Wikidata:Licensing
- Structured Wikidata facts are CC0; useful as a permitted source of game titles, release dates, platforms, genres, modes and identifiers where populated. Not necessarily complete enough alone for game night.
- Fetch a small bounded snapshot using documented data access and reasonable rate limits. Map game IDs with verified external identifiers, not name-only fuzzy matches without review. CC0 structured facts do not automatically grant rights to images, cover art, article text or third-party assets.

### Rights, authenticity and privacy

Candidate datasets are not automatically cleared for redistribution or public hosting. Verify source license, originating terms, permitted local processing, public derived outputs, and attribution. Record what is authorized. Research-only data may be suitable for a local benchmark but not public model artifacts. Do not upload raw user or review records; only publish permitted aggregate metrics, authorized catalog metadata and approved non-identifying item-item/model artifacts. If redistribution rights are unclear, keep the benchmark private, publish only permitted aggregate findings, and use a separate authorized catalog for the public content recommender. Do not invent collaborative results or profiles to cover missing data.

Use pseudonymous internal training IDs; exclude usernames, original profile links, review text and direct identifiers. Keep source snapshots outside public builds. No attempts to re-identify historical users.

Artwork: use appropriately licensed assets with attribution, or design original abstract illustrations/tile patterns using genre and color. Do not scrape/store publisher art without permission. Do not generate imitation game cover art or use logos as the visual identity.

### Catalog truth

A Steam research dataset is not a Luna catalog. Clearly label catalog source and snapshot date. Never infer a game is available on Luna, cloud streaming, a TV, or a specific device from a Steam title/platform alone. Show service availability as unknown or not modeled; link only to verified source pages where appropriate. Do not show current prices or availability based on historical values. Device filtering must use supported metadata and explicitly distinguish platform compatibility from cloud availability.

Game Night requires reliable metadata for local/online multiplayer, local player counts, co-op/competitive modes and content ratings where applicable. Missing values are unknown, not false or true by assumption. Verify a small subset manually from permitted official publisher/store facts where source permits, logging provenance for each fact. Do not infer child suitability from colorful visuals, genre or an LLM. When an age/content filter is requested, exclude unknown or unverified ratings by default. For mixed groups, explain confidence/coverage and distinguish exact from partial matches.

### Data preflight: required first milestone

Before building the polished UI:
- Inspect actual accessible source files and terms.
- Demonstrate import of real catalog rows plus real historical interaction records if available.
- Print actual counts of distinct users/items/events, catalog join rate, time range, missing fields, eligible Game Night records and validation errors.
- Define what a positive signal means (e.g., explicitly recommended review), distinguish interactions from impressions/play sessions, and report limitations.
- Produce source/version/checksum manifest, reproducible preprocessing script and one sample of authorized records.
- If real behavioral data cannot be accessed or used, surface the exact blocker and continue with actual content-based recommendations plus actual demo-session feedback. Do not call it trained collaborative filtering until a real fit is performed.

## 7. Shared personalization architecture

```
Real catalog -> normalization -> searchable content features
Historical interactions -> cleaner -> time split -> train item similarity
Demo preferences + actual session signals + context
    -> hard eligibility filters
    -> candidate retrieval (content + collaborative + popularity)
    -> score normalization and hybrid ranking
    -> diversity re-ranking and seen/hidden handling
    -> explanations from real rule/score contributions
    -> shared API/service -> consumer experiences
    -> actual impression/feedback instrumentation
```

Decouple algorithms from UI. All discovery surfaces call the same core recommend function and use stable catalog IDs. Avoid a hard-coded list per persona. Seeded fictional player scenarios are fine as explicit sample inputs; the system must calculate recommendations from those inputs, not pre-scripted ranked outputs.

### Canonical entities
- Game: game_id, title, release_date, genres, tags, short_factual_description (authorized), developer/publisher where available, supported platforms, verified play modes/player counts, verified age/content rating, source URLs, metadata_version, updated_at, per-field confidence/status.
- Interaction: anonymous source user key, game_id, timestamp, observed event type, recommendation label nullable, consent/source metadata. Historical source semantics kept intact.
- DemoProfile: local anonymous session_id, explicit liked/disliked items, genre/tag preferences, hidden items, context/preferences and recent observed events. Stored locally by default; reset/delete supported.
- DiscoveryContext: intent text, structured desired genres/tags, time preference, group size, play mode, platform requirements, content restrictions, diversity setting.
- ModelVersion: preprocessing version, training window, seed, algorithm, hyperparameters, file hash, metrics and limitations.
- Recommendation: game_id, rank, component scores (nullable), matched reasons, metadata limitations, model_version, context_id, eligibility evidence.
- Event: event_id, session_id, timestamp, surface, request_id, game_id, shown_rank, model_version, event_type, and minimal relevant properties.

API contract (can be in-process typed library and Next.js route; no need for a heavy service):
- POST /api/recommendations — context, profile signals, surface, optional mode and result limit -> ranked candidates, reason codes, model version and constraints.
- GET /api/games/:id — permitted factual metadata and provenance.
- Feedback updates local state and re-runs recommendations; public analytics collection only if consented and explicitly described.
- Public endpoints bounded by request size/result limit; no raw profile IDs or paid LLM endpoint exposed without controls.

## 8. Real recommendation algorithms — mandatory

Implement actual algorithms in Python (offline training/evaluation) and reuse versioned item-level artifacts and scoring logic in TypeScript at runtime. Unit-test offline/online scoring consistency. A full Python backend is an alternative if required, but favor Vercel-compatible frontend plus precomputed model artifacts for a small catalog.

### A. Baseline: historical popularity

Calculate popularity using counts of observed positive user-item interactions in the training window only, excluding duplicate user-item positives if defined that way. Example score = log(1 + distinct positive users). Optional Bayesian shrinkage for positive-rate estimates if reliable negative counts are available; do not equate missing interactions with dislikes.

Retrieve eligible items in descending popularity with deterministic tie-break. In public mode, if authorized interaction artifacts are unavailable, label a catalog-provided popularity measure as such, or use non-personalized neutral catalog ordering. Do not fabricate popularity.

### B. Content-based recommender

Fit TF-IDF over permitted metadata (title, genres, tags and factual text). Use scikit-learn TfidfVectorizer with documented tokenization, feature weights and vocabulary; normalize vectors. Compute cosine similarity between query/profile vector and game vectors. Build user taste vector as normalized weighted centroid of selected liked-game vectors plus explicit intent/tag features; negative feedback downweights or removes relevant candidates cautiously, while explicit hide excludes item.

Use BM25 or another lexical retrieval method optionally as an additional baseline. Implement sensible taxonomy mapping so casual input (“something relaxing with friends”) maps to known tags and reviewable constraints. If no paid LLM access, use real regex/keyword dictionaries plus query matching and show extracted filters; do not pretend an LLM interpreted the query. AI semantic embeddings can be added with an appropriate licensed model, pinned version and measured value.

Handles cold-start users (explicit preferences, no history) and newly cataloged games (metadata but no historical interactions). If preferences and intent absent, fall back to eligible popularity/diverse collection.

### C. Collaborative item-item recommender

Train actual sparse item-item collaborative similarity on positive historical interactions:
1. Filter users/items according to documented minimums; record coverage losses.
2. Construct sparse binary or documented confidence-weighted user × item matrix **from training only**.
3. Compute item-item cosine similarity with minimum co-occurrence support and shrinkage, e.g. similarity * co_count/(co_count + lambda). Avoid full dense N×N construction for large data; compute bounded top-K neighbors in batches or sparse operations. Do not publish user-level vectors or IDs.
4. Export neighbor scores and support counts for authorized model/catalog artifacts. For a new session, retrieve nearest neighbors of liked items; aggregate weighted scores over history, optionally applying recency. Cold items use content fallback, not random or fake neighbors.
5. Validate known-answer fixture and actual trained artifacts (counts, score distributions, example top neighbors, train cutoff and model hash).

Optional improvement: implicit ALS (confidence-weighted matrix factorization) with real fitting and documented hyperparameters. Do not block MVP on ALS or deep learning; item-item collaborative filtering is a real and interpretable recommendation algorithm.

### D. Hybrid retrieval and ranking

Retrieve union of top content, top collaborative, popularity and exploratory candidates after hard eligibility constraints. Avoid recommending hidden items, respect user-selected constraints and exclude already consumed items where objective is next-new-game discovery. Allow separately labeled “continue/return to favorites” if explicitly requested.

Initial score for an eligible item:
- 0.45 × normalized content relevance
- 0.35 × normalized collaborative relevance
- 0.15 × normalized historical popularity
- 0.05 × context match

These are initial hypotheses; tune weights on validation data, freeze before test. Use explicit fixed normalizations learned from training/validation or bounded rank-based transforms; do not combine incomparable raw scores. If a component missing, renormalize available weights, label fallback, and never treat missing metadata as confirmed compatibility. Hard constraints never traded for higher scores. Optional soft constraints modify relevance only. Return fewer results or offer user-approved relaxation rather than silently violating a hard filter.

Re-rank by maximal marginal relevance: choose next candidate maximizing lambda*relevance − (1−lambda)*maximum similarity to already chosen titles, with stable tie-break. Start lambda 0.8, test diversity/relevance trade-off. Genre/popularity distribution can be observed; do not promise fairness or causal outcomes.

### E. Explainability

Return actual reason codes: matched tags, similarity to explicitly liked titles, verified play mode/player count, historically supported co-occurrence where appropriate, and unknown metadata. Do not show “92% match” as a calibrated probability; display ranked relevance score only if labeled, or simple explanation (“Matches your co-op preference and two tags from games you liked”). No fabricated peer claims. Provide concise “Why this game?” with optional technical detail; do not overwhelm consumer UI.

## 9. Cold-start and Game Night — signature scenarios

### Cold-start first session

- Visitor opens site with no history and can browse immediately.
- Choose a few game tastes, preferred mood, experience level or liked real titles; skip allowed.
- Recommendations change based on actual scoring.
- Feedback: like, not interested, save, clear preferences. Distinguish saves and detail views from likes; don't overinterpret accidental clicks. For MVP give explicit likes highest weight and weaker observed clicks a modest transparent weight if used.
- User sees “Because you liked…” and “Discover something different” rows with reasons. Updating a preference recomputes the rankings, not preselected sections.

### Game Night

A guided group context entry with clear selections:
- Number of participants
- Local or online play
- Cooperative vs competitive preference
- Age/content requirements
- Device/platform if verified
- Session time and experience/mood

Group profiles optional: each participant selects genre/tag preferences without login. Compute individual content relevance and aggregate group preference, e.g. blend mean and minimum individual scores so one highly incompatible participant isn't sacrificed. Apply hard shared eligibility first; expose “good for the whole group” only within verified inputs. If group profiles omitted, use group context as a shared profile. No inference of suitability for minors; verified content criteria only. Time fit is soft unless trustworthy session-duration metadata is available; label unknown and let user decide.

Wow flow: a visitor sets a group of four and local co-op, watches the catalog narrow to games with verified multiplayer support, then changes preferences to competitive and sees the ranking respond. If there are insufficient exact matches, clearly show why and offer relaxations. Use actual titles/metadata; no invented player counts.

## 10. Actual offline evaluation and experimental rigor

Purpose: show whether personalization outperforms a simple baseline on a realistic historic proxy, not claim increased Luna first play.

### Dataset split

- Choose one eligible interaction dataset with dated events. Document signal semantics and date precision.
- Prefer global chronological train/validation/test cutoffs; no events after the cutoff in model fitting, popularity, feature aggregates or retrieval artifacts. Where using sequential per-user holdout also explicitly guard against cross-user future leakage and document evaluation protocol.
- Construct user history using only information before their evaluation timestamp. Filter candidate set to released/known eligible games as of that point when timestamped catalog metadata supports it; never use later availability, ratings or future popularity. If historical metadata snapshot unavailable, disclose retrospective metadata leakage risk, avoid time-varying features, and do not assert fully causal/as-of simulation.
- Hold out positive interactions after training for eligible users. Use disjoint validation and test windows. Refit on train+validation only if predeclared and evaluation windows preserved.
- Record minimum history thresholds, users/items excluded, cold-item coverage and candidate-universe size. Do not evaluate on only easy users or silently drop cold items.
- Sample deterministically for computational feasibility (fixed seed and actual counts) and use same evaluation cohort for all models. Prefer full eligible-catalog ranking; if sampled negatives used, document sampling protocol, seed, candidate count, and label results not directly comparable to full-catalog scores. Unobserved items are unknown, not confirmed negative.

### Cohorts

1. Returning users: at least a documented minimum number of prior positive events.
2. Sparse history: one to a few prior observed positive events; report independently.
3. Item cold start: held-out positives for items with zero/few training interactions and sufficient metadata.
4. New user without interaction history: report popularity/context fallback coverage. Do not infer explicit preference onboarding answers from held-out future items. For a separate controlled preference-query test, construct queries from independently reviewed catalog constraints, not future target titles.

### Metrics

| Metric | Definition / purpose |
|---|---|
| Recall@K | Fraction of held-out positives included in top K, averaged per eligible user. |
| NDCG@K | Rank-discounted relevance divided by ideal DCG; binary labels unless richer relevance justified. |
| Hit Rate@K | Fraction of users with at least one held-out positive in top K. |
| Catalog coverage@K | Unique recommended eligible items / eligible catalog items over evaluated users. |
| Intra-list diversity | Mean pairwise dissimilarity between recommended item vectors; label feature representation. |
| Cold-start coverage | Fraction of sparse/cold requests receiving eligible recommendations, plus relevant offline metrics where labels exist. |
| Constraint violations | Count / rate of returned items violating hard conditions with independently verified fixtures. |
| Latency | Measured p50/p95 recommendation execution over disclosed environment, number of requests and cold/warm distinction. |

Compare popularity, content, collaborative and hybrid on same labels and eligible candidate universe. Show K=5,10 where practical; report actual counts and optionally user-bootstrap confidence intervals if sufficient sample. Evaluate re-ranking with/without diversity. Tune hyperparameters only on validation. Include failures and unavailable metrics; no cherry-picking, fabricated lifts, hand-authored scores or claiming significance without defined analysis. Actual observed outcomes may favor baseline; that is a valuable learning, not a reason to manipulate results.

Run additional hand-reviewed intent and Game Night cases (minimum 10–15 if enough verified data). Score hard-constraint correctness, relevance, metadata provenance and explanation integrity. Keep subjective reviews separate from offline behavioral labels. If optional LLM intent parser used, compare to deterministic parser on same labeled cases, measuring structured extraction accuracy, latency, cost and abstention.

### Online experiment plan (not performed)

Hypothesis: adaptive personalization reduces time to discover a desired game and increases first play vs existing discovery. Proposed A/B randomized by user/account across surfaces, control = existing popularity/discovery, treatment = eligible hybrid recommendations. Primary metric first-play rate within a defined discovery exposure window; secondary time to first play, session starts, D7 return and discovery breadth. Guardrails: load latency, no-result rate, content/eligibility violations, dismiss/hide rate and overconcentration. Define exposure and attribution, power/MDE and experiment duration using observed baseline before launch; no invented baselines. Offline metrics cannot prove this effect.

## 11. Instrumentation and feedback

Emit actual local demo events for recommendation_requested, recommendation_impression (only actually visible/shown under documented rule), game_detail_view, like, hide, saved, filter_change, and game_night_results. Use unique request/model/version/rank/surface identifiers to trace decisions. Record timestamps and minimal anonymous state; no personal profile or raw private intent sent to analytics by default. Provide a reset button. Optional hosted analytics must be clearly disclosed and consented where appropriate.

Track actual demo behavior only; “view details” isn't first play. No fake game launch or gameplay instrumentation. Provide proposed production events for game_launch_requested, stream_started, meaningful_play, return_session in methodology, not as observed demo events.

## 12. UI / visual design direction

Premium, welcoming entertainment discovery experience. Cinematic dark navy/ink background, restrained warm accent, bold readable game titles, generous cards and clear visual hierarchy. Original game artwork treatments or licensed assets as available. Accessible focus indicators and keyboard navigation, especially TV-style browsing. Avoid copying Luna, Steam, Netflix or any proprietary streaming UI. No gratuitous dashboards in consumer surfaces.

### Landing and guided entry
Headline: **Find your next favorite game.**
Supporting copy: Tell us what you feel like playing, discover games that fit, and watch your recommendations evolve.
Primary action: Explore games. Secondary: Plan a game night. A subtle link to How it works.
Immediate browse without login; optional quick preferences. Have a real recommendation result ready on first meaningful action.

### Discovery home (hero screen)
- Intent input (“What are you in the mood for?”) with plain-language examples.
- Context chips and editable filters; show interpreted constraints.
- Ranked hero recommendation with factual explanation and game detail action.
- “For you”, “Because you liked …” where true, “Something different” and “Game Night” rows using shared recommender. Avoid static fabricated rows or popularity claims.
- Card fields: title, verified genre/mode, factual short description, why recommended, like/save/hide. Unknown compatibility indicated; no false “play now.”
- Upon preference change, update ranked results with subtle transition and meaningful explanation; no artificial streaming animation.

### Game detail
Show real source metadata, verified mode/platform/content fields, similar recommendations using actual similarity and “Why recommended?” panel. External source link if verified. No gameplay capability claim.

### Game Night
Responsive guided group-context interface, ranked matching games, eligibility reasons, unknown-data states and useful partial/no match handling. Make it easy for casual users to change context. For TV mode, test large text, focus order and keyboard/remote-like controls. Mobile users can navigate without desktop layout squeezed into narrow viewport.

### Behind the recommendations / case study
One polished technical page, not separate arbitrary evaluation lab:
- Compare actual model metrics in a compact table and trade-off chart.
- Demonstrate an individual request: inputs -> candidates -> filtering -> ranking score contributions -> output.
- Show real model/data versions, sample size, time range and known limitations.
- Explain cold-start, diversity, reusable service and experiment plan.
- Show data source and attribution.
- Ensure no fake adoption, customer counts, conversion or retention improvement.

## 13. Product success and roadmap

This prototype is successful if:
- A visitor can get meaningful recommendations without prior history within a few interactions.
- Changing a like, hide or context yields an explainable actual ranking change.
- Game Night respects verified constraints or abstains.
- All generated recommendations link back to real catalog records and actual ranking logic.
- We have reproducible measured offline comparison and clear trade-offs (unless behavior data explicitly blocked).
- Product experience and underlying service are both clear within a 90-second walkthrough.

Future opportunities: consented cross-device preference state; service availability adapters; candidate retrieval at larger scale; household/group modeling with privacy; sequential recommendation; learning-to-rank with counterfactual/exposure data; exploration of new titles; content partner integrations. These are hypotheses/roadmap, not delivered features.

## 14. Implementation plan

Recommended stack: Next.js, TypeScript, Tailwind; Python pandas/Polars, scipy sparse, scikit-learn for data/train/evaluation; small reviewed JSON/Parquet artifacts exported for low-latency scoring; localStorage for anonymous preferences; static or serverless Vercel deployment. No heavy backend if unnecessary. Version-pin dependencies. Use approved provider only for optional LLM; no paid calls without owner-approved budget.

Repository:
```
gamecompass/
  README.md
  docs/
    product-brief.md
    sources-and-rights.md
    methodology.md
    experiment-plan.md
  data/
    raw/                  # private, gitignored
    manifests/
    fixtures/             # clearly synthetic test records
  recommender/
    ingest.py
    preprocess.py
    split.py
    train_popularity.py
    train_content.py
    train_collaborative.py
    evaluate.py
    export.py
  tests/
  web/
    app/
    components/
    lib/recommend/
    public/data/           # reviewed permitted catalog/model exports
```

**Phase 0: real data and rights.** Inspect dataset docs, import small real sample, verify IDs/fields and permissions. Publish preflight report. If interaction rights blocked, identify authorized alternative or separate local evaluation from public catalog. No fake data substituted without clear disclosure.

**Phase 1: real engine.** Implement eligible retrieval, popularity, TF-IDF, item-item fitting, hybrid and reranking. Run unit tests on known-answer fixtures and inspect actual outputs from real data. Generate normalized permitted artifact. Record true training/evaluation status.

**Phase 2: evaluation.** Time-based train/validation/test, measure actual model results and cohort differences; export a versioned metrics report. Select settings with validation, not test. Record coverage and limitations. Verify deterministic repeat with seed/hash/tolerance. If unavailable, show not evaluated and why.

**Phase 3: flagship consumer UI.** Real discovery interface and actual feedback-driven recommendations; shared core, detail, reasons. Test with no history and missing metadata. No hard-coded ranked cards.

**Phase 4: Game Night and TV/web/mobile.** Verify suitable subset, group ranking and hard constraints, no-result flow, mobile and keyboard usability.

**Phase 5: publish.** Case study, source/rights and methodology, compact actual results, README, secure export, responsive checks and Vercel deployment. Optional LLM if it adds demonstrated value.

## 15. Acceptance criteria

- [ ] Real games imported with source, snapshot date, licenses/permissions and field provenance; target 150–300, actual count reported.
- [ ] Real interaction dataset preflight and fitted collaborative artifacts where authorized; explicit unavailable/blocked state otherwise.
- [ ] Actual popularity, content and hybrid retrieval/ranking algorithms run, including item-item component if available; no pre-scripted personalization.
- [ ] Changing likes/hides/intent/group context recomputes ranking; reason codes match actual scores and metadata.
- [ ] Cold-start and sparse-item fallbacks functional; unknown compatibility not guessed.
- [ ] Actual independent holdout evaluation with documented split, metrics, cohort sizes, baselines and no leakage from test data.
- [ ] Game Night verified eligibility and clear abstention/no-result UX; no child suitability assumptions.
- [ ] No claim of Luna availability, real streaming, current catalog, real retention or achieved business lift.
- [ ] No raw private user data or unlicensed content included in public exports; sources visible.
- [ ] Test correct/incorrect scoring, eligibility, feedback, ranking, history cutoff, missing data, tie-break and frontend/offline scoring consistency.
- [ ] Website polished, accessible and responsive; no signup required; reset preferences works.
- [ ] Case study explains actual observed findings, limitations, cost/latency where measured, and real future experiment design.
- [ ] README enables reproduction using permitted data, environment setup, commands, model versions, parameter settings and tests.

## 16. Hiring-manager walkthrough / narrative

90-second suggested flow:
1. Open a new-user session: “I have no gaming history, and I'm looking for something casual to play tonight.”
2. Select preferences or enter natural language. Show real catalog hits and reasons.
3. Like a recommended game, hide another. Observe the actual rankings adapt.
4. Switch to Game Night and set shared constraints. Show verified matches or transparent no-match state.
5. Open “Behind the recommendations.” Show actual popularity/content/collaborative comparisons, cold-start handling, and shared service architecture.
6. Finish with how we'd test first play and retention in a real product, and the next product trade-off.

This demonstrates the customer experience, technical product ownership, analytics/experimentation, AI judgment and entrepreneurial execution that the hiring leader emphasized. It should appeal to an accessibility-minded product leader, not merely demonstrate model complexity.

Case-study opening (use past tense only when implemented):
“I wanted to explore what game discovery could look like for people who don't necessarily identify as gamers. GameCompass takes real game data and a player's preferences, context and feedback to recommend relevant options. Behind the experience is a reusable personalization service that makes the ranking decisions measurable and explainable.”

Disclosure: “Independent prototype built with generative AI under my direction. Catalog and historical interaction sources are documented. This is not an Amazon Luna product or live cloud-gaming service. Offline recommendation results do not establish online customer or business impact.”

## 17. Instruction to Claude Code

Use this brief as the implementation source of truth. Begin by checking the project/environment and real dataset access and permissions. Do not build a visually impressive shell with hardcoded recommendations. First prove a single real end-to-end flow: actual catalog -> actual model/feature preparation -> eligible candidates -> personalized ranking -> explanation -> validated response to preference feedback. Fit collaborative filtering using authorized historical interaction data if available, and actually run the offline benchmark before reporting any scores. Do not claim artificial interaction data represents real players.

If real interaction access is blocked, implement a true content-based recommender and local feedback, mark unavailable components and report the blocker. Keep the work honest, bounded and launchable, and ask the owner only for material decisions (data/permission, paid APIs and deployment). Produce the first milestone report with exact sources, record counts, rights/coverage, algorithms actually run, real outputs, tests and remaining gaps.
