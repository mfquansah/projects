# Methodology (Phase 1, v0.1.0)

All numbers below are deterministic outputs of `pipeline/`. Weights and thresholds are **proposed heuristics**, not empirically optimized or tuned to editorial preferences.

## Time and score
- Clocks count down. Regulation periods are 720 s, overtime periods 300 s. `elapsed_s = start_of_period + (period_length - remaining)`.
- Events are ordered by source `orderNumber`, then `actionNumber`. Score state is validated against points on every event.
- Lead change: a switch between nonzero leaders. Ties do not reset the previous leader (A leads, tie, A leads again is not a change). The first lead of the game is not a lead change.

## Detectors (see `pipeline/detect_stories.py`)
Each runs only on the event prefix up to the as-of scoring event.
| Category | Rule |
|---|---|
| scoring_run | Max net points (team minus opponent) over a window that starts on the team's own basket and ends at the as-of event, span <= 180 s of game time; net >= 8. "Unanswered" only if opponent points == 0. |
| lead_change | A lead change at the as-of event where the previous leader led by >= 4 at some point in the prior 300 s. |
| comeback | Max deficit >= 10 observed so far and cut >= 8 from it, emitted at the team's own baskets until it leads by more than 2. States: trailing / tied / leading. Never described as complete while trailing; no prediction. |
| player_burst | Player scored >= 10 in 300 s and >= 50% of the team's points in that window. |
| late_pressure | Margin <= 5 in the last 5:00 of Q4 or any overtime. One evolving story per period. |
Not implemented: shooting shift (kept out of v1), lineup association (no reliable starters or stints in this source).

Continuing stories are merged into one evolving story (a run that extends, a comeback that deepens). Each update is an immutable snapshot; later snapshots never change earlier ones.

## Ranking (`pipeline/rank_stories.py`)
`total = 0.35 impact + 0.25 context + 0.20 novelty + 0.20 evidence`, each in [0,1].
- Impact = clip((value - lo)/(hi - lo)): run net 8-20; lead-change previous max lead 4-12; comeback points cut 8-22; player points 10-25; late pressure 1 - margin/6.
- Context = 0.5 x min(elapsed/2880, 1) + 0.5 x (1 - min(|margin|, 20)/20).
- Novelty = 1 - 0.25 x (prior distinct stories of the same category and subject in the last 300 s), floored at 0.
- Evidence = min(1, scoring events in evidence / (minimum + 2)). A candidate below the minimum (2-3 depending on category) is **ineligible**, not scored zero.
- Tie-break: (-total, created sequence, story id). Feed shows the latest snapshot at or before the replay cursor, with a "why this surfaced" breakdown.
- No cooldown beyond merging and novelty is implemented.

## Narration
Templates only (`method: template`). No LLM is used and no model-generated copy exists. Each story has a headline, an on-air copy (first sentence group), and a longer studio note.

## Verification (`pipeline/narrate.py: verify_snapshot`)
For every eligible snapshot, numbers are recomputed from the evidence events alone (points by side, net, end score, deficits, lead state) and compared to the facts; evidence must precede the as-of point; key numbers must appear in the copy; "straight/unanswered" wording requires opponent points == 0.
**Limit:** the verifier shares the same normalized events as the detectors, so it proves internal consistency and traceability, not correctness against an official source.

## No future leakage
Tests (`tests/test_stories.py`): for synthetic games and one real game, the feed computed from a truncated prefix equals the full-game stories clipped to the same cursor; visible snapshots never cite later evidence. Detectors receive team identity only, never final scores.

## Story Engine 2.0 (presentation layer; detection and verification unchanged)

- **Audiences** (Broadcast, Journalist, Team analyst, Social, All) re-weight and filter the same detected stories and change card depth and terminology. Weights live in `web/lib/stories.ts`. Audience is separate from content format.
- **Lifecycle** (New, Developing, Updated, Completed) is computed from the replay prefix only: New if first seen under 20 game-seconds ago; lead changes are instant events and become Completed; Completed when no material update for 90 game-seconds; Updated with at least two snapshots and a change in the last 20 seconds; otherwise Developing. These thresholds are product judgements, not validated.
- **Relevance** is shown as a plain description; raw component scores appear only in the evidence view.
- **Formats** (on-air, editorial, social, analytical) are deterministic templates over verified facts. Edited text that introduces numbers absent from the verified copy is flagged "not automatically verified". No language model is involved.
- **Sharing.** Each synthetic-demo story update has a static, prerendered page at `/story/<story_id>_<as_of_sequence>/` generated at build time, with Open Graph / Twitter metadata and a `/og/<id>.png` card. Pages are immutable snapshots: they never change as the replay continues. Real-data games have no link because their source data is not cleared for public display; copy-text and PNG download work locally only. There is no server, account or analytics.
- **Graphics** are drawn client-side on a canvas (1200x675, 1080x1080) from the verified story; synthetic graphics carry a synthetic banner.
- **Saved stories** live in the browser's localStorage per game. Halftime reports only use stories at or before halftime; game recaps are available only after opening the completed-game recap. Compositions are templates over saved copy and add no new facts.
- **Guided replay** fast-forwards the real data at 15x until the first real story appears; nothing is scripted.
