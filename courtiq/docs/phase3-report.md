# Phase 3 report: Performance Studio, Data Explorer, source health (local build)

## What was added
- **Performance Studio:** team comparison (points, FG, FG%, eFG%, 3P, 3P%, FT, FT%, rebounds off/def, turnovers), points by period, lead changes/ties/largest leads, scoring runs, event-derived player table, shot chart with zone table. Metric definitions are on the page.
- **Data Explorer:** filterable event inspector (period, type, team, player/id search, scoring only, newest first) showing normalized minimal records with source reference; per-row normalization details; "Show in Data Explorer" from a story filters to its evidence events.
- **Source health drawer:** source, version, rights status, per-game validation pass/fail, season-level checks, and what is unavailable. Counts and details are recap-only.
- **Scope control:** every analytic is labelled and switchable between "Replay so far", "Selected story window" and (recap only) "Full game".

## Data checks done before building (season-wide, `2024-25`, 1,230 games)
| Check | Result |
|---|---|
| Rebound event counts vs second feed | exact in 1,222/1,230 games; max difference 1 |
| Turnover event counts vs second feed | exact in 1,226/1,230 games; max difference 2 |
| Shots with coordinates | 219,529 of 219,529 |
| 3PT shots at least 21.9 ft from basket | 100% (corner 3s all at \|x\| >= 21.5 ft; above-break all >= 23.2 ft) |
| 2PT shots at most 24.0 ft from basket | 100% |
| Shots beyond the half-court line | 520 (counted, not plotted) |
Both selected games match the second feed exactly on rebound and turnover counts.

## Verification (real browser, 84 assertions, plus the 40+ Phase 2 assertions)
Figures rendered in the UI were compared with an **independent Python computation from the raw source rows** (no pipeline or UI code shared) for both games, at 150 and 300 events into the replay and for the full game: all team-table rows, points by period, lead-change summary, zone table, top-scorer lines, and shot-chart count (plotted + beyond half-court = FGA). All match. Also checked: explorer never lists events past the cursor; no overtime hint in the new tabs during replay; source-health drawer hides full-game counts and the result during replay; Full-game scope appears only in the recap; full-game home points equal the validated final score.

## Bugs found and fixed during this phase
- Rounding: 41/80 is exactly 51.25%. The UI shows 51.3% (round half up); my first expected-value script used round-half-even. The test was changed, not the UI.
- Explorer table widened the page on mobile because of an `sr-only` header cell escaping its scroll wrapper (fixed with a positioned wrapper).
- The `hidden` attribute on the Story Engine panel was overridden by a Tailwind `grid` class, so that panel showed under every tab. This was caught only by reading a screenshot, then covered by new assertions.
- A first source-health design would have shown final scores and the period count in check details during replay; those details are now recap-only.

## Limits
- Not the official box score; no minutes, assists, plus/minus or lineups (not reliably supported).
- Shot chart is a single half court. Left/right orientation of x is not documented by the source and is not verified (stated on the chart).
- Zones are our own rules on coordinates, not the source's zone fields.
- Performance and explorer data still ship as a whole-game JSON file (UI-clipped to the cursor), so this remains a local-only build.
- Accessibility: automated name/overflow checks only; no screen-reader or contrast audit.
- Case-study page, LLM copy and deployment are not done; rights are still unresolved.
