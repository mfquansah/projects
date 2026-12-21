# CourtIQ

Basketball intelligence studio. Phase 0 (data preflight) complete; see `docs/preflight-report.md` and `docs/data-sources.md`.

Spec: `docs/product-brief.md`. Raw data is gitignored and not redistributed.

## Local run
See `docs/phase2-report.md`. `web/public/games/` (real game JSON) is gitignored and must not be deployed until data rights are cleared.

- Performance Studio, Data Explorer and the source-health drawer are in the game workspace (see `docs/phase3-report.md`).

## Games and case study
Five real games are registered in `docs/games.md` (selected from computed signals). The public case study is at `/case-study/` and contains no game data.

## Deployment (not done)
The web app is a static Next.js export. A deploy must use **Root Directory `courtiq/web`**, framework Next.js, no environment variables or secrets. `web/public/games/` is gitignored, so a git-based deploy ships **no game data** and shows an honest "no game data in this build" state with the case-study and method pages. Do not publish real game files until data rights are cleared (`docs/data-sources.md`).
