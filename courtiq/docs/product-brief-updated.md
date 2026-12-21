# CourtIQ | Basketball Intelligence Studio
## Updated product brief, portfolio narrative and implementation requirements

**Author:** Michael Quansah  
**Live prototype:** https://courtiq-pink.vercel.app/  
**Portfolio:** https://michaelquansah.com/  
**Revision:** December 21, 2026  
**Purpose:** A lasting product management case study supported by a working prototype, initially relevant to Genius Sports opportunities.

This brief supersedes the original CourtIQ build brief where the two conflict. It preserves the underlying technical specification but changes the hierarchy: **product vision first, prototype as evidence, technical detail available on demand.** Update the existing working website rather than starting over.

---

# PART I | PRODUCT VISION AND STRATEGY

## 1. Purpose and desired impression

CourtIQ is an independent product exploration, not a commercial startup, a generic sports dashboard, or an application-specific pitch deck.

The immediate audience includes product leaders at Genius Sports, especially the Story Engine and Basketball Products teams. The enduring audience is broader: product leaders, engineers, analysts, prospective collaborators and anyone exploring Michael's portfolio, even if they have little interest in basketball.

A visitor should understand three things in 30–45 seconds:

1. The customer problem and why it matters.
2. A thoughtful vision for a sports intelligence platform, including a clear first product bet.
3. Evidence that Michael can turn product strategy into a functioning, measurable technical experience.

The desired impression is: this person understands users, discovers valuable opportunities, makes thoughtful decisions, understands technology, executes, and knows how to measure whether the product works.

Do not state that Michael is an exceptional product manager. Demonstrate it through the quality, reasoning and restraint of the work.

The prototype is tangible evidence of the product thinking, not the primary narrative. Make it accessible in one click. Keep the wider strategic and methodological discussion in the case study.

### Relevant opportunities

- Genius Sports Story Engine: https://www.geniussports.com/careers/job/8228790003/
- Principal Product Manager, Basketball Products: https://www.geniussports.com/careers/job/7990147003/

These roles inform the exploration, but do not make the public site read as an application letter to Genius Sports. Do not claim knowledge of its internal roadmap, customer research, data rights, systems, or business results. No employer logo or implied affiliation.

## 2. Product thesis

Sports data is abundant, but identifying meaningful developments quickly enough to act on them can be difficult. A box score summarizes what happened; play-by-play provides granular events. A layer of intelligence can surface the developments worth paying attention to, connect them to evidence and deliver them in formats appropriate to the audience.

**Vision:** Turn sports data into intelligence that can support multiple customer experiences, with basketball as the initial domain.

**First product bet:** An evidence-backed Story Engine that helps media producers and commentators identify relevant game developments and articulate them quickly.

**Platform hypothesis:** A normalized event foundation, reusable metrics and interpretable relevance ranking could serve broadcasters, analysts and digital partners through different interfaces, rather than rebuilding the same capabilities for each audience.

The prototype explores these hypotheses. It does not establish customer demand, commercial viability, production readiness, or business impact. Those require research and testing.

## 3. Customers and jobs to be done

| Audience | Job to be done | Opportunity |
|---|---|---|
| Broadcast producer | Find a usable story during a fast-moving game | A prioritized feed of timely, evidence-backed moments |
| Commentator or sports journalist | Communicate what changed without losing accuracy | Concise on-air talking points and deeper editorial notes |
| Team analyst | Understand performance changes and inspect the underlying data | Synchronized charts, statistics and event evidence |
| Digital partner | Deliver relevant sports content without independently building the intelligence stack | Reusable, trustworthy insights via integrations |
| Sports fan | Understand why a moment matters, beyond the score | Accessible, contextual narratives |

Prioritize the broadcast producer as the initial customer persona. A prototype is not customer-research evidence; call these proposed needs and validate them with actual users.

**Core user story:** As a producer covering a basketball game, I want to identify the most meaningful developments quickly, understand why they matter and inspect the supporting evidence, so I can confidently use them in coverage.

## 4. Strategy and prioritization

### First: intelligent storytelling

Focus on one high-value workflow: discovering and verifying usable stories as a game unfolds. Validate whether the engine reduces research effort and presents moments producers actually find relevant.

Why first: It exercises the shared event, metrics, ranking and evidence architecture while creating a recognizable end-user experience. It is a hypothesis, not a claim that this is the highest-ROI opportunity for an existing company.

### Next: deepen and personalize

Extend the shared foundation to performance intelligence, different editorial formats and audience-specific ranking. Test whether analysts, broadcasters and fans benefit from distinct definitions of relevance instead of one universal feed.

### Later: distribution and scale

Explore data APIs, embeddable experiences and partner integrations; extend to additional sports only after validating the basketball experience. Adapt sport-specific event and metric definitions rather than assuming every sport has the same story mechanics.

### Commercial hypothesis

A reusable intelligence layer could create value by:
- Reducing time spent searching and verifying information.
- Increasing the amount of relevant, usable content that can be produced.
- Supporting additional product surfaces and partner integrations without duplicating core analytical infrastructure.

Investigate willingness to adopt, workflow fit, integration cost, content rights, latency requirements and commercial models before prioritizing investment. Do not invent revenue, pricing, market sizing or customer adoption.

### What not to prioritize yet

Do not add a live feed, betting features, speculative win probabilities, broad multi-sport support, a generic chatbot, an elaborate AI evaluation dashboard, or more features merely to make the prototype look impressive. Do not attempt to recreate existing Genius Sports products. Focus on a coherent product experience and demonstrable product judgment.

---

# PART II | WEBSITE AND ACTUAL PUBLIC COPY

## 5. Information architecture

Four primary navigation items:
- **Overview**
- **Product Case Study**
- **Try CourtIQ**
- **About Me**

The overview is the main public entry page, not a product dashboard. The case study is a deeper professional explanation. Try CourtIQ opens the existing interactive application, with Story Engine, Performance Studio and Data Explorer available inside it. About Me opens a small bio page and link to the personal website.

Use existing routes/components wherever practical; avoid a full rebuild. Preserve existing direct demo links and ensure navigation works on mobile, browser back/forward and refresh. Keep technical methodology and source details linkable from the case study and relevant demo evidence panels.

### Reading hierarchy

- First screen (5–10 seconds): product idea, purpose and clear next actions.
- Overview (30–45 seconds): problem, vision, first bet, what was built, one compact evidence statement.
- Case study (2–4 minutes): why, customer opportunities, product choices, architecture, validation, proposed impact, roadmap and unanswered questions.
- Demo: interactive proof, not mandatory to understand the project.
- About Me: brief personal introduction, no resume duplication.

Do not repeat a full case study on the homepage. Use concise section titles, one idea per block, a simple visual diagram and limited cards. The copy below is the approved direction; shorten for layout if needed without changing claims.

## 6. Overview — actual content

### Hero

**See the story inside the game.**

An exploration of how sports data can become timely stories, performance intelligence and richer experiences for broadcasters, teams and digital partners.

Primary CTA: **Try CourtIQ**  
Secondary CTA: **Explore the case study**

Small note: Independent product exploration by Michael Quansah.

Place both buttons prominently above the fold. Show a concise, authentic preview of the existing working product. Avoid a stock marketing hero, decorative badges or unnecessary explanation.

### Motivation

**Beyond the box score**

Sports generate enormous amounts of data, but much of its value depends on how quickly people can turn it into something meaningful.

I wanted to explore how a shared intelligence platform could help broadcasters tell better stories, analysts understand performance, and partners build richer experiences from the same data.

CourtIQ explores that opportunity, with basketball as the starting point.

### Vision

**Build the intelligence once. Deliver value across multiple experiences.**

Design a simple, readable diagram:

```
Sports data
     ↓
Shared intelligence layer
Normalization • Metrics • Relevance • Evidence
     ↓
Broadcasters       Teams & analysts       Digital partners
Timely stories     Performance insight    Reusable capabilities
```

Do not present the downstream partner API as an already shipped integration. The shared architecture is implemented in the prototype to the extent evidenced; broader distribution is a vision.

### Strategy

**Where I would start**

Start with storytelling, validate whether it improves a real editorial workflow, then build on the same foundation.

Use a simple three-stage line, not three large cards:
- **First:** Meaningful, evidence-backed stories.
- **Next:** Performance intelligence and audience-specific relevance.
- **Later:** Partner integrations and additional sports.

Use a compact link to the deeper strategic reasoning.

### What I built

**Making the vision tangible**

A working prototype that identifies and ranks game developments, lets users replay a game, and connects each insight to the evidence behind it.

Three concise experiences:
- Story Engine: discover significant moments.
- Performance Studio: explore performance.
- Data Explorer: inspect the underlying evidence.

Show a genuine screenshot or small interactive preview from the existing app, followed by **Try CourtIQ**.

### Evidence

**Built on a foundation of trust**

Game events are normalized and checked before stories are generated. Numerical claims are computed by deterministic rules and linked to supporting events.

Display at most two or three actual verified metrics from the local validation report, with a brief label that identifies the population and scope. Link to methodology. Do not imply that consistency checks demonstrate editorial usefulness.

Public demo disclosure: The interactive public experience uses a clearly labeled synthetic game. The underlying pipeline was tested locally on historical basketball data; public redistribution rights for the historical records have not been cleared. Preserve this distinction near the demo and source information.

### Closing

Link to **Read the full case study** and **About Me**. Keep the landing page lean. Do not add a lengthy marketing footer or multiple competing CTAs.

## 7. Product Case Study — actual content and structure

Title: **CourtIQ: From sports data to sports intelligence**

Intro:

I wanted to explore what becomes possible when sports data is treated not only as a record of events, but as a foundation for discovering and communicating meaningful insights. CourtIQ allowed me to make that idea tangible through basketball, while thinking about the different users who could benefit from a shared intelligence layer.

### 7.1 The opportunity

A game generates many potentially interesting developments, but relevance depends on who is consuming the information and what they need to do with it. A producer needs a timely talking point; an analyst may want evidence of changing performance; a digital partner may need a reliable reusable insight.

The product opportunity is to identify those developments, prioritize them and provide the evidence required to use them confidently.

Use the customer table from section 3, shortened to three primary groups. Clearly label this an outside-in hypothesis.

### 7.2 Where I would start and why

My first bet would be an evidence-backed storytelling workflow. It offers a focused way to test whether automated discovery helps producers find and verify meaningful moments while establishing an intelligence foundation that other products can reuse.

Explain alternatives and trade-offs:
- Starting with performance analytics could be valuable, but may initially focus on a narrower analytical workflow.
- Starting with a broad platform/API could create flexibility, but risks building infrastructure before validating a specific customer need.
- Starting with Story Engine is a concrete test of end-user value; the architecture should still allow reuse.

The case study should communicate the choice, not assert that this approach is always superior.

### 7.3 How the experience works

Use a single real screenshot or a concise, evidence-linked walkthrough:
1. Select a game and replay it.
2. Watch a significant moment surface.
3. Inspect the underlying events and statistics.
4. Review a concise talking point or fuller narrative.

Public illustration must use the actual implemented synthetic game and clearly label it. Do not present a fabricated example as a historical NBA game. Link to Try CourtIQ.

### 7.4 The intelligence layer

A shared data foundation supports different experiences:
- Normalize and validate source events.
- Compute statistics and detect candidate stories using documented rules.
- Rank candidates by impact, context, novelty and evidence.
- Render narratives using verified facts and link back to source events.

Use one simple architecture diagram; provide technical definitions through expandable content or a methodology subpage. Show that the existing rules and template copy are a deliberate reliability choice. Generative AI can support wording where useful and validated; do not portray the current application as a live LLM storyteller if it uses templates.

### 7.5 Product decisions and trade-offs

| Decision | Why I made it |
|---|---|
| Storytelling first | Establish a clear end-user workflow before expanding the platform. |
| Deterministic numerical facts | Keep statistical accuracy independent of a language model. |
| Ranked stories, not a stream of alerts | Focus attention on meaningful developments and reduce repeated stories. |
| Evidence at the point of use | Make claims inspectable and easier to trust. |
| Historical replay, no future context | Test the product in a time-ordered environment without pretending it is live. |
| Public synthetic demonstration | Make the experience accessible while respecting unresolved real-data redistribution rights. |

Describe only implemented decisions as such. Clearly identify proposed enhancements.

### 7.6 What the prototype demonstrates

The existing site reports locally measured data checks on historical 2024–25 basketball play-by-play, including:
- 1,227 of 1,230 games passing every hard data check.
- 219,529 shot records placed on court with no missing coordinates in the checked population.
- Zero failed checks across 363 story updates in five games.
- Zero future events used in the checked replay.

These are **reported existing measurements**, not newly audited results. Before republishing or rewording, verify them against the actual local run artifacts and clarify population, scope, definitions and exclusions. If an underlying report differs, use the verified values. Do not claim the quality of an entire season from a sample of story checks, or conflate coordinate completeness with accuracy.

The local verifier tests internal consistency. Editorial usefulness, human review and customer impact remain separate and should be stated explicitly. Preserve failure/exception counts and limitations. If rights to publish metrics or derived outputs remain uncertain, review them before publishing.

### 7.7 How I would measure product success

**North-star hypothesis:** Verified, useful stories successfully incorporated into the intended workflow.

For a producer-oriented pilot, measure:
- **Time to first usable story:** median elapsed time from a relevant moment or task start to an accepted story.
- **Story acceptance/use rate:** accepted or used stories divided by eligible stories presented.
- **Trust:** factual error rate and evidence completeness, assessed by independent review.
- **Attention/quality guardrails:** repetitions, irrelevant alerts, missed important moments and time spent verifying claims.
- **System performance:** latency from event to verified insight, ingestion reliability and availability.

For audience-facing experiences, examine engagement with story-enhanced content, comprehension or satisfaction; for partner distribution, examine adoption and actual integration usage. These are proposed outcomes, not measured achievements.

### 7.8 How I would validate the opportunity

1. Interview and observe producers/analysts to understand existing workflows, decision points, timing and pain points. Identify the user and buyer separately where applicable.
2. Run a structured pilot using historical replay. Compare the current workflow with an assisted workflow. Capture time, story usefulness, errors/omissions and qualitative feedback using a pre-agreed rubric.
3. Test story ranking alternatives and editorial formats using independent reviews, then validate real-time constraints.
4. Decide whether to deepen the producer workflow, expand to more audiences or invest in reusable partner delivery based on evidence.

For a controlled comparison, predefine the analysis unit, metric definitions and assignment scheme (e.g., counterbalanced tasks or randomized assignment by producer/session when feasible). Use comparable game scenarios, avoid the same participant seeing the same game in both conditions without accounting for learning, record sample size and uncertainty. Define MDE/power only once baseline data is available. Do not publish invented improvement percentages.

### 7.9 What comes next

- **First:** Validate usefulness, accuracy and workflow fit for storytelling.
- **Next:** Improve relevance ranking and support distinct audience/analyst needs.
- **Later:** Evaluate partner delivery, broader data coverage and cross-sport adapters.

Questions I'd explore with an actual product team:
1. Which customer workflows have the greatest unmet need for automated intelligence?
2. How should timeliness, editorial relevance and accuracy be balanced?
3. Which intelligence capabilities would create the most reusable value across existing products and integrations?

End with a clear link to the demo and the author. Do not end on a generic job application appeal.

### 7.10 Methodology and limitations

Retain the existing detailed methodology, source provenance, scoring formulas, verification outcomes and known limitations. Include precise definitions, sample counts, references and the public synthetic vs local real-data disclosure.

Use expandable or separate deep-linkable sections. Avoid making the case study primarily a long technical report. Public game data is synthetic pending redistribution permission; do not expose raw historical records or unlicensed images, video or brand assets. Do not label a synthetic game as live or actual historical play.

## 8. About Me — actual content

**Hi, I'm Michael Quansah.**

My background spans product development, analytics, experimentation and AI, with experience at Google and GitLab.

Throughout my career, I've been drawn to understanding users and translating what I learn into useful products. Outside of work, I enjoy exploring ideas, experimenting with technology and building solutions to problems I'm curious about.

CourtIQ is one of those explorations.

**Explore my work:** https://michaelquansah.com/

Use a small, refined layout. Optional link to LinkedIn if already verified; no mandatory photo, résumé timeline or exaggerated claims. Do not turn it into a job pitch.

## 9. Build disclosure and provenance — actual content

I used generative AI throughout this project, from exploring ideas to implementation and testing. I directed the product vision, made the key decisions and reviewed what was produced.

Independent portfolio project. Not affiliated with Genius Sports, the NBA or its teams. The public demo uses synthetic game data; historical-data testing and its limitations are documented separately. The replay is not a live service.

Keep this unobtrusive, but visible near relevant data and claims. Do not assert a rights clearance that has not occurred.

## 10. Visual and experience direction

Create a distinctive editorial sports intelligence identity: refined typography, strong score hierarchy, understated burnt-orange/amber accents, deep ink and neutral palette, purposeful charts and ample breathing room. The existing demo can retain its immersive workspace aesthetic. The overview and case study should feel editorial rather than like an enterprise SaaS marketing site.

- Preserve the existing working app and its visual strengths.
- Visuals should clarify the customer opportunity, architecture or workflow.
- No decorative numbering, filler badges, unnecessary explanatory text or giant generic hero images.
- Use a simple responsive diagram, authentic screenshots and concise roadmap.
- Use meaningful labels, accessible contrast and keyboard navigation.
- Both desktop and mobile must communicate the product story before asking visitors to interact.
- Never use official logos, broadcast footage, third-party images or player likenesses without suitable permission.

## 11. Personal website integration (separate follow-up)

The personal website should become the enduring index of product case studies. Recommend adding a **Product Case Studies** section separate from other experiments. CourtIQ card copy:

**CourtIQ | Basketball Intelligence Studio**  
Exploring how a shared sports intelligence layer can turn game events into timely stories, performance insights and reusable product capabilities.

Actions: Read case study · Try demo

Link to the canonical CourtIQ site and verified demo route. Do not duplicate the full case study across both sites. Add other completed case studies as they become ready; do not label unfinished projects as shipped.

This is a suggested follow-up for the personal website, not authorization to alter a separate repository or publish new external content.

---

# PART III | CURRENT PROTOTYPE AND TECHNICAL REQUIREMENTS

## 12. Current state, work plan and release criteria

The existing site is a working prototype with a public synthetic replay and reported local historical-data verification. Preserve the functionality and the data-rights decision. Inspect the repository, actual artifacts and deployed routes before making changes.

### P0: update the portfolio experience

1. Verify current site structure, demo links and factual claims against the implemented project.
2. Update overview hierarchy and exact content, ensuring it is scannable and has direct demo and case-study CTAs.
3. Restructure the existing case study around product vision, customer opportunities, strategy, choices, execution and measurement. Retain methodology details.
4. Add an About Me page with the personal website link.
5. Preserve demo functionality and data-rights labels. Do not rebuild pipelines or add costly services unless necessary to fix a verified issue.
6. Test desktop/mobile, navigation, direct links, layout, synthetic disclosure and metric accuracy before publishing.

### P1: optional future work

Only if the core experience and narrative are solid: legitimate authorized historical sample for public display, more editorial review, more reliable lineup analysis where data supports it, audience-specific ranking and additional game variety. No speculative production claims.

### Release acceptance

- Homepage communicates the customer problem, vision, first bet and proof within a quick scan.
- Working prototype is reachable in one click from hero/navigation, and users can easily return to overview.
- Case study answers vision, opportunity, strategy, execution and measurement without excessive repetition.
- About Me is concise with working portfolio link.
- Existing public synthetic demo remains fully labeled and functional.
- Actual metrics and limitations reconcile with underlying artifacts; uncertain claims removed or qualified.
- Proposed business metrics remain clearly hypothetical.
- No unlicensed historical records, images or private data deployed; actual source attribution preserved.
- No fake features, evaluation results, claims of company affiliation or insider knowledge.
- Existing routes, mobile layout, replay/data evidence and accessibility remain functional.

## 13. Data strategy and rights

The original goal was to use real basketball data where possible. The current separation between local verified historical analysis and public synthetic demonstration is intentional because redistribution rights are unresolved. Do not undo this separation without establishing appropriate permission.

Potential sources, with actual local source and version to be confirmed from repository:
- Historical NBA/WNBA play-by-play and shot details: https://github.com/shufinskiy/nba_data
- Schema: https://github.com/shufinskiy/nba_data/blob/main/description_fields.md
- Alternative historical game loaders: https://github.com/sportsdataverse/hoopR and https://github.com/sportsdataverse/hoopR-data
- Possession/lineup parsing: https://github.com/dblackrun/pbpstats
- Alternative Parquet historical data: https://github.com/ramirobentes/nba_data

Public availability alone is not a redistribution license. Verify terms, upstream provenance, data/derived-output rights and attribution. Keep restricted raw records local and gitignored. Synthetic fixtures are permitted for the demo only when transparently labeled; use fictional team/player identities and do not represent synthetic numbers as real. Never invent a live feed, actual player tracking, coordinates or historical outcome.

Record source/version/checksum, extraction date, event counts, missingness, reconciliation, feature coverage, permission status and transformation version in manifests. If rights later permit public historical replay, verify each game and final score; do not publish until approved.


The following technical sections preserve the original implementation specifications as reference for maintaining the working prototype. They are not instructions to rebuild completed work. The revised scope, rights and public narrative above take precedence.

## 14. Shared data model and intelligence layer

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

## 15. Story Engine and ranking implementation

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

## 16. Narrative generation and grounding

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

## 17. Sports analytics definitions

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

## 18. Verification and product measurement methodology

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

## 19. Technical architecture and reproducibility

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

## 20. Handoff instruction to Claude Code

Treat this updated brief as the source of truth for the existing CourtIQ project. Inspect the current working site and repository first. Preserve the verified technical foundation and working interactive demo. Implement the narrative and navigation updates before considering any expansion of the underlying product.

The goal is a portfolio piece that stands on its own and demonstrates product vision, user understanding, prioritization, technical judgment, execution and analytical rigor to any visitor, including but not limited to hiring managers.

Do not invent personal anecdotes, internal company knowledge, data licenses, performance claims or roadmap commitments. Verify actual local measurements and source evidence before displaying them. Use the approved copy as a starting point; edit for scannability while preserving the intended meaning and qualifications.

After implementation, report the pages changed, link/route checks, desktop/mobile verification, any claims adjusted to match evidence, unresolved blockers and any relevant product trade-offs.
