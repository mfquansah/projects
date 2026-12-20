# CourtIQ — Basketball Intelligence Studio
## Product brief and implementation specification

**Owner:** Michael Quansah  
**Purpose:** Independent sports intelligence portfolio prototype  
**Flagship experience:** Story Engine  
**Secondary experience:** Performance Studio  
**Status:** Proposed implementation; no completed data integrations or empirical results are claimed.

## 1. Executive summary

CourtIQ transforms basketball play-by-play data into timely, explainable stories and interactive performance insights.

The primary audience is a sports media producer preparing to cover a basketball game, supported by a secondary experience for coaches, analysts and data partners. A single normalized basketball data foundation powers an intelligent story discovery and ranking engine, a game replay, supporting visualizations and reusable analytical metrics.

The signature experience: a user selects a real historical basketball game, presses play, and watches the application surface meaningful developments as the game unfolds. Clicking an insight reveals the exact underlying events, metrics and visual evidence. The user can turn an insight into a concise on-air talking point or a short editorial draft.

We are demonstrating how a sports data product could help people discover the story inside the game rather than merely showing scores and box scores.

The prototype relates to two Genius Sports opportunities previously discussed:
- Story Engine opportunity: https://www.geniussports.com/careers/job/8228790003/
- Principal Product Manager, Basketball Products: https://www.geniussports.com/careers/job/7990147003/

Build an original independent product. Do not imply affiliation with Genius Sports, the NBA, any team or any data supplier, or claim insight into their proprietary systems or roadmap. The product is not a betting tool.

## 2. Motivation and opportunity

Sports generate large volumes of structured data, yet identifying the most meaningful developments in a game can be labor intensive. Box scores summarize what happened; raw play-by-play data records individual events. Neither necessarily explains what changed, why it matters to an audience, or which moments deserve attention.

For a producer, the problem is discovering an accurate, interesting story quickly enough to use during a broadcast. For an analyst, it is understanding changes in team and player performance and verifying the evidence behind an interpretation. For a data provider, it is building reusable intelligence that can power multiple downstream products.

CourtIQ explores a shared product architecture where:
- One game event pipeline provides a consistent view of the game.
- A rules-based analytical engine identifies candidate insights.
- A relevance and ranking layer prioritizes meaningful moments.
- Generative AI or deterministic editorial templates express those insights in appropriate language.
- Every published insight is grounded in evidence.
- The same underlying data supports performance analysis and reusable integrations.

This is a data product with an AI-assisted storytelling layer, not an LLM that guesses what happened in a basketball game.

## 3. Users and jobs to be done

| User | Job to be done | Product outcome |
|---|---|---|
| Broadcast producer | Tell an interesting, accurate story during a game | Ranked, timely, evidence-backed story cards |
| Commentator / journalist | Turn complex statistics into audience-friendly language | Concise on-air copy and longer editorial variants |
| Team analyst / coach | Understand changes in performance across a game | Score timeline, shot distribution, player and lineup indicators where supported |
| Data product partner | Consume reliable, consistently defined information | Shared event schema, derivations, evidence IDs |
| Product leader | Understand commercial potential and technical feasibility | Clear product architecture, quality controls and roadmap |

### Core user story

As a sports producer covering a basketball game, I want to see the most important developments as they occur, understand why each is interesting, and quickly access a verified talking point, so I can deliver a compelling and accurate experience to viewers.

## 4. MVP priorities and non-goals

### P0 — Story Engine, required for launch

1. Fetch/import actual historical basketball data from an authorized, documented source.
2. Normalize game events and verify completeness, order and score reconciliation.
3. Offer at least one validated complete game; aim for three to five curated games with varied story patterns.
4. Interactive historical replay with play/pause, speed, period selection and seek.
5. Compute chronological score and lead changes, scoring runs and other supported signals using only events available at the current replay point.
6. Generate ranked story cards with headline, supporting facts, importance, and evidence.
7. Inspect supporting events and a chart synchronized to the selected story.
8. Show concise on-air copy and a longer editorial version, using verified facts.
9. Deliver a small Performance Studio view and Data Explorer using the same normalized source.
10. Public case-study/methodology page plus documented provenance and limitations.

### P1 — once core experience is excellent

- Additional historical games and comparative context across games.
- Validated shot chart with real spatial coordinates and documented axes.
- Player and lineup/stint comparisons, if data genuinely supports them.
- Story approval workflow, audience/focus filters and export.
- Optional genuine LLM-generated editorial copy and a measured quality comparison to templates.
- Versioned reusable insight API and quality instrumentation.

### Explicit non-goals

No live sports feed for MVP, odds or betting advice, copyrighted broadcast footage or scraped game video, private tracking data, fictional player movement presented as real, team-specific tactical recommendations without evidence, unvalidated win-probability curves, large-scale production streaming infrastructure, login/sign-up, or a generic chatbot.

Do not spread effort across five equally elaborate modules. The Story Engine is the product's focal point; Performance and Data are supporting views. The data quality feature is a practical source health drawer and reproducible validation report, not a separate artificial evaluation dashboard.

## 5. Real data strategy — verify before designing the UI

Use actual historical men's basketball events if available with appropriate rights. Source availability is not proof that the source permits public redistribution. Verify dataset terms/license, originating provider restrictions, attribution requirements, and whether derived outputs and public demos are permitted. Do not invent a license or assume a software package license covers its underlying data. If rights are unclear, keep raw data private/local and do not publish restricted records. Use a permitted sample or user-supplied authorized data instead; clearly label synthetic fixtures as development testing only. Do not publish a fake real-data experience.

Candidate sources (discovered during research; not yet downloaded or cleared):

1. **Vladislav Shufinskiy's historical NBA/WNBA dataset**
   - Repo: https://github.com/shufinskiy/nba_data
   - Schema: https://github.com/shufinskiy/nba_data/blob/main/description_fields.md
   - Kaggle mirror: https://www.kaggle.com/datasets/brains14482/nba-playbyplay-and-shotdetails-data-19962021
   - Documents play-by-play and shot data from NBA stats endpoints and pbpstats, covering historical seasons, including 2024/25 in its repository documentation. Some versions/files differ. Inspect the current actual archive and source terms before downloading or publishing.
2. **SportsDataverse / hoopR**
   - https://github.com/sportsdataverse/hoopR
   - https://github.com/sportsdataverse/hoopR-data
   - Historical game index and play-by-play loaders; useful fallback depending on data rights and coverage. The wrapper's software license does not automatically license the underlying NBA or ESPN data.
3. **pbpstats**
   - https://github.com/dblackrun/pbpstats
   - Parsing library offering event enrichment, possession and lineup information, useful if those records are available and permitted. Do not assume derived lineups are correct without testing against sample games.
4. **Additional candidate**
   - https://github.com/ramirobentes/nba_data
   - Documents downloadable Parquet files for events, possessions and lineup stints. License/permission and schema must be independently checked before public use.

Start by inspecting source documentation and selecting a small completed game sample. Prefer a downloadable historical archive or a legitimately offered data file over runtime endpoint scraping. Do not circumvent rate limits, authentication, site controls or terms. Do not build a frontend dependent on unstable NBA data endpoints. If permissions require attribution, include it in Sources and each game's detail. Keep source URL, archive version/checksum, extraction time and transformation version in a provenance manifest.

### Game selection

Pick a recent completed season with complete records; 2023–24 or 2024–25 is a reasonable starting point given candidate archive coverage. Choose games based on computed signals (not predetermined fictional narratives): a close finish, a significant comeback or lead swing, and an interesting individual/team performance. Record actual game IDs, dates, scores and selection rationale. Verify final scores independently against an authorized game summary if available. Never invent matchups, athletes or outcomes and label them real.

Store only the minimum authorized dataset needed for the MVP. Use plain team abbreviations and typography rather than official branding, logos or athlete photos unless independently licensed.

### Data access preflight (first deliverable)

Before building frontend:
- Check source access and rights for local evaluation, public display and derived metrics.
- Download/import one real game, capture exact source/version and schema, normalize it.
- Print actual record counts, missing field rates, first/last event, periods, score reconciliation and final score.
- Report which capabilities are supported: scoring, player attribution, play types, substitutions, possession IDs, shot coordinates.
- Identify any blockers. If no permissible data is available, ask the owner for an authorized dataset rather than shipping a false real-data experience.

## 6. Shared data model and intelligence layer

Implement a deterministic pipeline with a stable canonical schema. Keep raw source fields separate from normalized fields and preserve mappings.

### Core entities

**Game**
- game_id, season, game_date, league, home_team_id, away_team_id, status, periods, final_home_score, final_away_score, source_id, provenance_version.

**Event**
- unique event_id; game_id; stable chronological sequence; period; game clock in seconds remaining; elapsed game seconds; event_type/subtype; team_id; player_id nullable; points nullable; home_score_after / away_score_after nullable; shot_result nullable; shot_value nullable; x/y nullable; coordinate_system nullable; possession_id nullable; source event reference; normalization warnings.

**DerivedMetric**
- metric_id; game_id; as_of_sequence; metric_definition/version; scope (team/player/lineup/game); time interval; value; denominator/unit; source event IDs or range; coverage/quality status.

**StoryCandidate**
- story_id; game_id; category; as_of_sequence; interval; subject; fact IDs; significance features; ranking score/version; eligibility status; generated/rendered copy; generation method and version; verification status; limitations.

**SourceManifest**
- source URL, retrieval date, file/version/checksum, license/permission status, source attribution, normalization version, coverage and validation report.

**Shot/Lineup** (only if source provides sufficient data)
- Shot: event_id, shooter, team, made/missed, value, coordinates, coordinate convention, shot-zone classification.
- Stint: start/end sequence, five player IDs per team, points for/against and possessions if reliably available; provenance and completeness status.

Use explicit nulls rather than invented values. Do not treat missing coordinates as (0,0) or infer player positioning from shot data. Use event order and game clock correctly: basketball clocks count down, overtime period duration differs from regulation, same-clock events need stable tie-breaking. Handle score corrections and duplicates explicitly. Never merge sources on names alone; join via verified IDs and event mappings.

### Architecture

```
Authorized historical event source
  -> import + provenance
  -> normalize + validate + reconcile
  -> timeline and game state
  -> deterministic metrics
  -> candidate story detection
  -> relevance ranking and de-duplication
  -> verified narrative rendering
  -> Story Engine / Performance Studio / Data Explorer
```

Create a pure analytical core that the frontend and any future API can consume. For MVP, precompute canonical events and per-game story candidates locally, export small versioned JSON files, and render only the subset at or before the replay cursor. Data must be derived from actual game records; testing fixtures stay separate from public content.

## 7. Story Engine — signature experience

### Game replay

User selects a game and sees a scoreboard, period/game clock, score margin chart and story feed. Controls: play, pause, 1x/5x/15x speed (tune for usability), step next/previous, jump to quarter, scrub timeline, reset. Default start view can show an exciting historical moment with a clear “Jump to start” action. Keep all views synchronized to one as-of event sequence.

**No future leakage:** During replay, never show a final score, later event, cumulative full-game statistic, narrative depending on future outcomes, or story generated using future context until those events have occurred in the replay. Hide total outcome from replay mode; make completed-game recap an explicitly separate mode. Precomputation is acceptable if each result is calculated solely from the available prefix of events. Use cutoff-aware metadata and unit tests for this.

### Candidate detection (v1)

Start with a few reliable and interpretable rule families rather than trying to explain everything:
- **Scoring run:** team outscoring opponent over a bounded chronological interval. Example threshold: 8+ net points over <=3 elapsed minutes; tune using actual sample distribution. Compute exact team points and opposing points in interval. Never describe a run as unanswered unless opposing points are zero.
- **Lead swing:** meaningful change in score differential across a fixed interval, or lead changing after a verified scoring event. Treat ties and initial 0–0 correctly.
- **Comeback in progress:** reduction of a previously observed deficit. Show start/end deficit and time window. Do not call a comeback completed until lead/tie threshold is met; do not predict final victory.
- **Player scoring burst:** player contributes a substantial share of team points within a time window if individual attribution exists.
- **Shooting shift:** compare supported windows on made/attempted field goals, 3P accuracy or shot mix with minimum sample size. Do not include free throws in FG attempts; define any missing/ambiguous outcomes.
- **Late-game pressure:** small score margin late in regulation or overtime, with contextual verified facts. No win odds without an independently developed/calibrated model.
- **Lineup change association (optional):** compare actual validated on-court stints before/after substitution, only when personnel and interval data is complete. Say coincided with, never caused.

### Significance and ranking

Start with a deterministic, editable policy. Score eligible candidates on a normalized 0–1 scale:
- 35% game impact (size of score swing/run or relevant metric change)
- 25% context (period, proximity to end, score closeness)
- 20% novelty (avoid repeating the same story)
- 20% evidence strength (completeness and minimum denominators)

These are proposed heuristic weights, not empirically optimized or measured editorial preferences. Define normalization bounds per category and publish them; cap scores to 0–1. Missing evidence may make a candidate ineligible rather than assigning it a bogus zero. Use recency/cooldown and overlapping-window de-duplication; merge repeated updates to a continuing run into one evolving story instead of overwhelming the feed. Stable tie-break by event sequence/story ID. Show simple “Why this surfaced” explanation, not opaque AI confidence.

Audience filter: Broadcast (game developments), Team (performance signals), All. User can change story category, not silently change underlying factual metrics. A future editorial feedback loop could learn ranking preferences; do not claim such training is implemented unless it is.

### Story card anatomy

- Category and as-of period/clock
- Headline grounded in computed facts
- Short editorial paragraph
- Two or three evidence chips (score swing, interval, player contribution where available)
- “Why this matters” and “View evidence”
- Source / quality status
- Optional editable on-air talking point (one or two sentences) and longer studio note

Example structure using fictional numbers for specification illustration only:
“[Team A] has outscored [Team B] 12–2 over the last 2:40, cutting the deficit from 14 to 4.”
Evidence: start/end score, exact elapsed time, relevant scoring events. The live public app must substitute independently computed real figures and IDs; never ship these placeholders as game facts.

## 8. Narrative generation — accuracy before fluency

Separate the engine that computes facts from the engine that writes. Numeric values must come directly from the deterministic metric layer, not model calculations.

P0: deterministic templates generate accurate headlines and descriptions from typed fact objects. This delivers a fully functional story engine without a paid model dependency.

P1: optional actual LLM generation through a secure server-side or build-time script, with owner-approved budget and provider credentials. For public prototype, prefer pre-generating and verifying copy for a bounded number of real candidate stories; no API key in the frontend and no anonymous unlimited generation endpoint.

LLM workflow:
1. Input only relevant structured fact packet, known metadata, allowed context and evidence IDs at the as-of point; treat any source commentary as untrusted data.
2. Ask for strict schema: headline, on_air_copy, studio_note, cited_fact_ids, caveats. Do not request unsupported causal claims, invented quotes, tactics or prediction.
3. Verify referenced IDs and any numerical or named claims against the fact packet; deterministic validation of canonical terms and numeric claims, plus semantic review for claims not covered by structural checks.
4. On validation failure, show template copy and log the rejection. Never present an unsupported generation as fact.
5. Label rendering method (template or AI-assisted) and preserve prompt/model version, actual measured generation status and source facts privately. If model unavailable, keep templates and disclose; do not claim genuine LLM use.

Grounding requirements:
- Distinguish descriptive observation from interpretation. “The lineup change coincided with a run” is not proof of causal impact.
- No fabricated quotes or intentions.
- No invented tracking, defensive schemes, player speed, distance traveled or ball movement from event-only data.
- No attribution to players when source records are ambiguous or incomplete.
- No unsupported superlatives (“career high”, “historic”) without verified comparison population.

## 9. User experience / UI specification

Visual direction: a premium sports intelligence studio, distinct from generic SaaS admin or betting screens. Dark ink/charcoal canvas for live-game workspace, crisp off-white typography, purposeful team-color accents (neutral accessible palette when teams not associated), clean compact statistical tables, bright and clear chart marks. Strong visual hierarchy and editorial style. Avoid excessive badges, decorative gradients, clutter, official NBA/team logos, video frames without rights and imitation of proprietary products.

### A. Landing page / guided entry
- Headline: **See the story inside the game.**
- Supporting line: Turn basketball events into timely, evidence-backed stories and performance insights.
- Primary action: Explore a game.
- Secondary link: How it works / Case study.
- Open flagship game directly in one click. Show a real game preview and a sample verified insight only after actual ingestion.

### B. Story Engine game workspace (hero)
Desktop layout:
- Top: game selector, replay controls, period/clock, scoreboard, historical replay indicator.
- Left/main: score differential or score progression timeline with interactive moment markers and current cursor. Include clear y-axis semantics, points units, and time labels.
- Right: ranked story feed (most valuable stories within as-of context), with categories and expandable evidence.
- Lower/selected detail: interval-level supporting data, event timeline, narrative copy options.

On mobile: scoreboard and replay controls first, then story feed, with timeline and evidence easily accessible. Provide accessible controls, keyboard support, readable labels and avoid color-only encoding.

### C. Performance Studio (supporting view)
- Team comparison: points, field goals made/attempted and percentage, 3-point shots, free throws, rebounds/turnovers where complete.
- Player box-score style table, based on available events; distinguish incomplete/unofficial derived statistics from official box score.
- Team scoring by quarter; lead changes and scoring runs.
- Shot chart if actual validated coordinates exist, with made/missed encoding, orientation and court geometry matching documented units. Never make up shot locations. If coordinates unavailable, use shot-type/zone summaries or scoring timelines and display a concise limitation.
- Lineup analysis optional; show only valid stints with sufficient minutes/possessions and clear denominators.
- Timeline selection should filter supporting analytics consistently. Explicitly label whether viewing current replay state, selected window or full-game recap.

### D. Data Explorer
A compact filterable event inspector: sequence, period, clock, type, player/team where known, score, source reference and derived metrics. Click story -> scroll/filter to its evidence. Allow revealing source/normalization details where rights allow. Avoid publishing raw protected descriptions. Provide normalized minimal records or authorized summaries only.

### E. Data quality & methodology
- Real-game source, permission/attribution, event counts and validation outcomes.
- Flags for gaps, duplicate handling, score mismatch, unmapped shots or incomplete substitutions.
- What is measured vs unavailable.
- Explain metrics, candidate ranking and story verification.
- This is not a separate Eval Lab with fictional performance charts. Include actual quality checks in the workflow and a concise validation report.

### F. Case study
Editorial-style page: problem and opportunity, target users, product choices, demonstration of real historical replay, shared data architecture, ranking and narrative methodology, data quality and limitations, roadmap and commercial extensions. Short enough for a hiring manager to skim. Show only verified results, avoid fictional adoption, revenue or efficiency claims.

## 10. Analytics measurement definitions

Implement and document formulas; use explicit coverage and denominator.

- Team score and differential: cumulative confirmed scoring, reconcile with score fields and official final score where available.
- Lead changes: count changes between nonzero leading team identities; distinguish ties and define first lead treatment explicitly.
- Scoring run: points scored by each team in a bounded event/time interval, net difference and elapsed seconds.
- FG%: made FGs / attempted FGs; 2P and 3P included, FTs excluded. 3P% and FT% separately. Show attempts and undefined/zero-attempt separately.
- eFG% (optional): (FGM + 0.5 × 3PM) / FGA when shot type coverage supports it.
- Turnover count: unambiguous turnover events; avoid double-counting paired steal metadata.
- Rebounds: classify only where supported; do not sum team rebounds into individual attribution.
- Possessions/efficiency (optional): use validated possession IDs or a documented, explicitly labeled estimation formula; do not call an estimate exact. Offensive rating = points per 100 possessions if denominator validated.
- Stint plus/minus: point differential accumulated during validated lineup interval, descriptive only; tiny samples should not drive causal judgments.

No win probability chart, expected points model, player tracking heatmap, or prediction without relevant validated data/model. Add later only with justified methodology.

## 11. Validation and product measurement

We need evidence of the product's reliability, not an elaborate standalone evaluation interface.

### Data validation
Automated checks:
- Unique canonical event IDs and monotonic sequence.
- Valid periods/clock range, including overtime; deterministic handling of ties in clock.
- Score transitions consistent with scoring events and corrections.
- Final score reconciliation and known missing/invalid metadata.
- Shot coordinates within documented court extents when present; no invented coordinates.
- Substitution/stint validity when feature enabled.
- Stable hashes and reproducible import from known source version.

Hard failures (unresolved scoreboard mismatch, broken ordering) prevent publication as a verified game. Noncritical missing optional fields disable dependent insights.

### Story validation
- Use known-answer synthetic unit tests for scoring runs, ties, lead changes, overtime, scoring corrections, clipping to replay cursor, overlapping run de-duplication.
- Independently review at least 15–20 candidate stories across the actual selected games if enough exist; report actual sample size and review criteria, not planned count as completed.
- Verify event IDs, intervals, teams and numerical claims against source-derived records.
- Explicit review criteria: factual accuracy, evidence coverage, timeliness, non-redundancy, editorial usefulness and unsupported causality.
- Record failed checks, abstentions and template fallbacks.
- If LLM mode is used, compare a small paired sample of template vs AI copy, grade factual accuracy and usefulness separately; report observed results and limitations without universal claims.

Product metrics for future real deployment, clearly labeled as proposed targets rather than achieved:
- Median time from game event to verified story surfaced.
- Story acceptance/use rate by producers.
- Time to identify and write a usable story vs baseline workflow.
- Factual error rate and evidence completeness.
- Repetition/irrelevance rejection rate.
- Game coverage and ingestion success.
- Cost per verified story if generative layer used.

For the MVP, measure actual event import, replay, story counts, observed validation results and latency only if instrumented. No invented time savings or engagement.

## 12. Technical implementation

Recommended: Next.js + TypeScript + Tailwind; original responsive interface; charts using a standard charting library or accessible SVG/Canvas where appropriate (court diagram is an analytical visualization, not artwork). Python (pandas/Polars, DuckDB if useful) for offline import, normalization, signal detection and validation. Prefer small versioned JSON exports to avoid database/streaming overhead; reusable data contracts can later support API or database. Keep raw files and restricted/private datasets out of public builds and Git. Deploy permitted datasets and derived outputs as static assets on Vercel.

Suggested repo:
```
courtiq/
  README.md
  docs/
    product-brief.md
    data-sources.md
    methodology.md
    limitations.md
  data/
    raw/                 # gitignored; access-controlled
    fixtures/            # explicitly synthetic tests
    manifests/
  pipeline/
    ingest.py
    normalize.py
    validate.py
    metrics.py
    detect_stories.py
    rank_stories.py
    narrate.py
    export.py
  tests/
  web/
    app/
    components/
    lib/
    public/games/        # only reviewed, permitted exports
```

Define versioned schema for export, including game state snapshots or efficient event prefix indexing, events allowed for public display, candidate facts, story ranking, validation/provenance summary. Export requires explicit permission status and data quality checks. Implement frontend replay from one shared state store; seek must recompute or index state at cutoff. Use stable IDs to deep-link directly to game and story. Avoid exposing final score in replay-mode components or future story entries.

Security/operational: use environment variable names only in docs; secrets server-side; no paid API calls without owner-approved cap; version pin dependencies; handle source fetch errors and broken exports with meaningful empty states. No unsafe arbitrary code execution or public data ingestion needed.

## 13. Build phases

**Phase 0 — Data first**
- Verify data source terms and license. Import one real game.
- Report actual game ID, period/event count, available fields, final score check, permitted display constraints.
- If data or rights unavailable, raise blocker rather than fabricate.

**Phase 1 — Intelligence engine**
- Canonical schemas, time ordering, score state, deterministic metrics, tests.
- Candidate detectors (runs, lead swings, comeback, player scoring where possible), ranking and dedup.
- Template stories; verify against actual game. Export evidence-linked result.

**Phase 2 — Flagship experience**
- Build polished Story Engine scoreboard, replay, timeline, story feed, evidence interaction.
- Test no lookahead across replay and scrubbing, empty states, mobile/desktop.

**Phase 3 — Supporting experience**
- Performance Studio with verified metrics, shot chart only when source supports it.
- Data Explorer and source quality drawer; extend to three to five games if permitted and validated.

**Phase 4 — AI narrative (optional and bounded)**
- Implement actual model-generated editorial variants with grounding and validation, measure and document results.
- Do not delay a working deterministic product solely for paid AI access.

**Phase 5 — Publish**
- Review all claims, data rights/attribution, evidence exports, links and responsive design.
- Deploy on Vercel, case study and README.
- Produce a 60–90 second hiring manager walkthrough with one real story and evidence.

## 14. Definition of done

- [ ] At least one actual completed basketball game imported, verified and usable in the demo with appropriate permission; ideal three to five games.
- [ ] Real source, game ID, date, actual score and event coverage documented, independently checked where possible.
- [ ] Historical replay correctly labeled; no future leakage when stepping, playing or seeking.
- [ ] Story candidates are computed from real events, ranked transparently, and each story links to supporting facts/events.
- [ ] No invented scores, player statistics, shot coordinates, tracking, predictions, or fake real-time feed.
- [ ] Performance view shows only supported metrics with explicit definitions and denominators.
- [ ] Actual source quality and story validation outcomes reported, with sample sizes and caveats.
- [ ] No unlicensed raw data, team logos, proprietary footage or data provider credentials deployed.
- [ ] If AI copy exists, it was actually generated, checked against fact packet, and has safe fallback; otherwise template mode correctly labeled.
- [ ] Public app usable without signup or API credentials; responsive and intuitive.
- [ ] Case study describes motivation, product trade-offs, architecture and realistic next steps.
- [ ] README documents data sourcing and permission constraints, reproducible local pipeline, test commands and deployment.
- [ ] If rights/access block public real-game replay, disclose exactly what is blocked; do not replace with synthetic content without owner agreement and clear labeling.

## 15. Portfolio positioning and product roadmap

In the first 10 seconds, the hiring manager should see a real basketball game and discover that the engine is finding the story, not simply displaying a spreadsheet. In the next minute, they should see how a story becomes an evidenced, usable broadcast talking point, then see that the same foundation also supports team performance analytics.

The longer-term architecture could enable:
- More leagues and sports via sport-specific event adapters and common story interfaces.
- Publisher/broadcast integrations, editorial workflow and audience-specific narrative formats.
- Data API/embeddable components for partners.
- Comparative player/lineup analytics and advanced models after acquiring appropriate data.
- Editorial feedback, learning-to-rank experiments and reliability monitoring.

The broad platform architecture is a product strategy hypothesis, not a claim that these markets or integrations are validated.

Case study opening (convert to past tense only once implemented):
“I wanted to explore how the enormous volume of information generated during a basketball game could become something more useful than a box score. CourtIQ is an attempt to take real game events, surface meaningful developments as they unfold, and ground every story in evidence. The same data foundation can support performance analytics and other downstream products.”

Disclosure: “An independent portfolio prototype, built with generative AI under my direction. Historical replay is not a live service. Data sources and permitted use are documented. This project is not affiliated with Genius Sports or the NBA.”

## 16. Instruction to Claude Code

Use this brief as the implementation source of truth. Start by inspecting the repository and environment. Verify and successfully ingest one real game before investing in visual polish. Confirm source rights and actual field coverage; do not hardcode fabricated sports data or simulate a live NBA feed. Build the smallest complete experience: actual events -> normalized game state -> detected story -> evidence-linked replay. Then extend to the full MVP.

Use deterministic computation for all numerical game facts, and templates as the reliable baseline. Add real LLM-powered narrative variants only if available and budget approved, with verifiable grounding. Make limitations and missing data explicit.

Report the first milestone with exact source, game ID, available metrics, data validation outcomes, story examples derived from the game, remaining blockers, deployment permissions and next steps. Prefer an exceptional, honest single-game experience over an expansive but shallow platform. Do not create a separate Evaluation Lab just for the sake of having one.
