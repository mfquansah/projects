# Meridian: a proactive membership assistant

An independent product exploration: a working prototype of an agentic card-membership assistant, with the case study and AI evaluation behind it.

> Concept prototype. All members, transactions, merchants and benefits are synthetic, and every action is simulated. "Meridian" is a fictional brand, not affiliated with or endorsed by any card issuer.

- Product definition: [`docs/01-product-definition.md`](docs/01-product-definition.md)
- Brief and decision log: [`docs/brief.md`](docs/brief.md), [`docs/decisions.md`](docs/decisions.md)

## Pages (one Vercel project, one URL)

| Path | What it is |
|---|---|
| `/` | Overview, with a live phone preview of the app |
| `/case-study` | Product Case Study. Final copy is in [`src/content/case-study.ts`](src/content/case-study.ts); tables and the journey diagram render from data |
| `/lab` | Evaluation Lab. Observed results come only from saved runs in `evals/results/`; proposals and method text are in [`src/content/lab-notes.ts`](src/content/lab-notes.ts) |
| `/app`, `/app/assistant`, `/app/activity` | The app. Phones: one screen at a time. 1024px and up: rail, dashboard and a docked assistant |
| `/api/chat` | The agent endpoint (server-side; limits in `src/lib/agent/limits.ts`) |

Old links keep working: `/?m=priya` (now `jamie`), `/assistant` and `/activity` redirect to their `/app` equivalents (see `next.config.ts`).

## Status

| Layer | State |
|---|---|
| Synthetic data (3 members, 620 transactions) | Done |
| Tool layer: query, detection, eligibility, ranking | Done |
| Agent loop, approval gate, preflight validation | Done |
| Member UI (phone and desktop) | Done |
| Evaluation harness: 36 cases, run history, case inspector | Done. Runs 1 to 6 record tool names only; later runs also record full traces |
| Project website: Overview, case study, Lab | Done. Final copy integrated. Lab copy is in `src/content/lab-content.ts`; measured numbers are read from `evals/results/` at render time |
| Product analytics / experiment simulator | Not built |

## Develop

```bash
npm install
npm test            # unit tests (no network)
npm run dev         # AI_GATEWAY_API_KEY=... for the real model, or AGENT_SCRIPTED=1 for an offline scripted model
npm run evals       # real-model evaluation; saves evals/results/latest.json
```

`EVAL_NOTE="short label" npm run evals` also archives the run into the history as the next run number.
`EVAL_ONLY=g01,x03 npm run evals` runs a subset and never saves it.

Deployment: Vercel, Root Directory `membership-agent`, production branch `main`. The AI Gateway authenticates automatically on Vercel; no secrets are stored in the repository.
