# Phase 2 report: Story Engine replay UI (local build)

## What exists
`web/` is a Next.js 15 + TypeScript + Tailwind static app (pinned versions). Routes: `/` landing, `/game/?id=<id>[&story=<story_id>]` workspace, `/method/` how it works.
Workspace: scoreboard, period/clock, historical-replay badge, play/pause, 1x/5x/15x, step, jump to period, scrub, reset, margin chart with story markers, ranked feed (Audience: All/Broadcast/Team; category filter), evidence panel (supporting events, editable on-air copy with Copy, studio note, why-it-surfaced, quality line), and a separate completed-game recap that holds the result.

## Run locally
```bash
PYTHONPATH=. python3 -m pipeline.build_game --raw-dir data/raw/shufinskiy_2024 --game-id 22400889
PYTHONPATH=. python3 -m pipeline.export --games 22400889 22400826   # writes web/public/games (gitignored)
cd web && npm install && npm run build && npx serve out
```

## Verification run (real browser, Playwright; local data)
- No future leakage: after stepping N events (N = 40/150/300) in both games, the DOM contains every story that should be visible and none that should not; reset and seek-back remove stories. Scoreboard matches the source score at each step.
- Overtime is not revealed early: the timeline is regulation length and "OT" text is absent until playback reaches overtime (verified on 22400826).
- Result hidden until the recap is opened.
- Evidence table is clipped to the cursor; panel clears when its story is no longer visible.
- Mobile (390 px): no horizontal overflow. All buttons have accessible names; chart has a text summary.
- A build without game data (what a git-based deploy contains) shows an honest empty state with no team or game content.

## Known limits
- The exported game JSON for a replay contains the whole game (incl. events after the cursor). The UI never renders them, but they are present in the network payload. This is acceptable only because the app is local-only; a public version should serve prefix-limited chunks or accept the brief's "precomputed, rendered only at cursor" model knowingly.
- Result fields (final score, period count) are removed from the replay payload but are derivable from the event list.
- No screen-reader testing beyond automated name checks; color is not the only encoding (glyph + label), contrast not formally audited.
- No shot chart, Performance Studio, Data Explorer, case-study page or LLM copy yet (Phases 3-5). The method page is short.
- Deployment is untested: the Vercel integration failed to connect in this environment, and rights block public real data.
