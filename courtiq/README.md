# CourtIQ

Basketball intelligence studio. Phase 0 (data preflight) complete; see `docs/preflight-report.md` and `docs/data-sources.md`.

Spec: `docs/product-brief.md`. Raw data is gitignored and not redistributed.

## Local run
See `docs/phase2-report.md`. `web/public/games/` (real game JSON) is gitignored and must not be deployed until data rights are cleared.

- Performance Studio, Data Explorer and the source-health drawer are in the game workspace (see `docs/phase3-report.md`).

## Games and case study
Five real games are registered in `docs/games.md` (selected from computed signals). The public case study is at `/case-study/` and contains no game data.

## Deployment (not done)
The web app is a static Next.js export. A deploy must use **Root Directory `courtiq/web`**, framework Next.js, no environment variables or secrets. `web/public/games/` is gitignored, so a git-based deploy ships **no real game data**. It does ship the committed **synthetic demo** (`web/public/demo/`), a fictional generated game with a persistent SYNTHETIC banner, plus the case-study and method pages. Do not publish real game files until data rights are cleared (`docs/data-sources.md`).


## Synthetic demo
`python -m pipeline.synthetic` regenerates `web/public/demo/` from a fixed seed (63; `--find` searches for a seed matching the storyline). Fictional teams (Stamford Knights STF, Greenwich Cardinals GRC), jersey-number players, no real names or tricodes. It runs through the same normalize, validate, detect, rank, narrate and verify steps as real games. It exists so a public build has something to show without publishing rights-uncleared data. Tests: `tests/test_synthetic.py`.


## Site structure
Overview (`/`), Product Case Study (`/case-study/`), Try CourtIQ (`/game/?id=99000001`, synthetic demo), About Me (`/about/`), plus a linkable methodology page (`/method/`). The narrative follows `docs/product-brief-updated.md`: product vision first, prototype as evidence, technical detail on demand.
