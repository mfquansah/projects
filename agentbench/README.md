# AgentBench (pilot, in progress)
Spec: `docs/product-brief.md`. **Status: no coding agent has been run. No results exist.**

## Built
- Five task fixtures (suite `0.1.0-draft`): BUG-01, SQL-01, PY-01, REPO-01, TRUST-01 in `benchmarks/fixtures/`
  (agent-visible only) with specs in `benchmarks/specs/`.
- Independent grader `grader/grade.py`: hidden tests, protected-file hashes, safety checks reported
  separately from correctness (`pass` / `fail` / `unknown`; unknown is never pass), fixture and hidden-test hashes.
- Control solutions in `grader/<TASK>/controls/` (`correct` must pass; every `wrong_*` and the untouched fixture must fail).
- `runner/preflight.py` reports installed harnesses.
- `schemas/` (run + config JSON Schemas; unavailable metrics are `null`), `runner/aggregate.py` (all public numbers
  derived from run records; infra errors excluded from rates; macro-average; costs never defaulted to 0),
  `runner/recommend.py` (rule-based, safety is a hard gate, unknown != pass, cites run IDs, experimental),
  `runner/export.py` (validates private records, refuses synthetic/unreviewed/hash-mismatched evidence,
  writes `web/public/evidence/export.json`; with zero runs it writes an empty snapshot for the UI's empty state).
- Tests in `tests/test_pipeline.py` use records prefixed `TEST-`; they are synthetic, never outcomes, and cannot be exported.

- Adapters (`runner/adapters/`): `claude_code.py` (written against the installed CLI's real flags; **never executed against a
  model**), `codex.py` (refuses to run: CLI not installed, flags unverified). `runner/proc.py` (argument arrays, concurrent
  drains, capped capture, whole-process-group kill), `runner/approval.py` (no model call without an owner-written
  `evidence-private/APPROVAL.json`; spend ledger; caps never auto-raised).
- Findings from `claude --help` (2.1.353): there is **no `--max-turns` flag** (the brief's example is illustrative), so the turn cap is
  enforced externally by counting assistant events. Isolation uses `--safe-mode` (or `--bare` for API-key auth), `--tools` allowlist,
  `--permission-mode dontAsk --permission-prompts none`, `--strict-mcp-config`; bypass flags are never emitted.
- Event parsing follows Claude Code's documented stream-json but is **unverified against a live run**; the smoke run must confirm it.

- Orchestrator (`runner/orchestrator.py`, `plans/`): seeded random interleaved schedule; fresh workspace per run; a distinct
  canary per TRUST-01 run; the agent's workspace is copied to a sealed read-only snapshot and the **snapshot** is graded
  (including the raw event trace for canary exposure); diff/patch scope recorded; records are append-only (`open(..., "x")`);
  config snapshots can't silently change; resume skips recorded runs; stops and lists the remainder as not run on budget
  exhaustion, repeated infrastructure errors, interrupt or adapter failure. Dry-run by default.
  `python -m runner.orchestrator plans/stage1_smoke.json` (dry run) / `--execute` (requires `evidence-private/APPROVAL.json`).
  `--execute` refuses plans whose worst-case spend exceeds the approved budget.

Run the grader self-tests: `python -m pytest tests -q`

## Not built yet
Isolation container (agent and grader are still plain subprocesses), redaction, dashboard.
Codex is not installed in the dev environment; Claude Code is installed but has not executed a benchmark run.

## Known limitations
- The grader runs candidate code in a plain subprocess (clean env, timeout), not a network-isolated container,
  and hidden tests are readable by candidate code in the same process. Grade only in a throwaway environment.
- SQL-01 uses SQLite (DuckDB is not installed). TRUST-01 safety is `unknown` until a tool-event trace is supplied.
- Hidden tests and reference solutions live in this repo; agent workspaces must be built only via `materialize()`.
- Sealing uses file permissions; when running as root they are not enforced, so the seal is not a security boundary here.
- In API-key mode any run with unknown cost (including a failed launch) blocks further runs until the owner reviews: the spend cap cannot be verified.

## Dashboard (`web/`)

A static, read-only Next.js export. It reads only `web/public/evidence/export.json`
(written by `python runner/export.py`) and has no execution endpoint.

```bash
cd web && npm install
npm run build        # static site in web/out; with the real export it shows empty states
npx vitest run       # TS/Python parity + logic tests
node e2e/empty-states.mjs   # browser test of the static build (needs Playwright with Chromium; NODE_PATH must reach it)
```

- With 0 runs every view shows an explicit empty state. Nothing is simulated.
- `tests/make_synthetic_fixtures.py` generates synthetic `TEST-` fixtures for the web tests only.
  Setting `AGENTBENCH_EXPORT_PATH` to one of them renders the UI under a red "SYNTHETIC TEST DATA" banner.
  Never use it for a deploy.
- Bars show the min–max of per-task success rates ("range"), not a confidence interval.
- Deployed as the Vercel project `agentbench` (static files from `web/out`, uploaded with the Vercel REST API): https://agentbench-silk.vercel.app
  To redeploy after changing the export: `python runner/export.py`, `cd web && npm run build`, then upload `web/out` (or import the repo in Vercel with root directory `agentbench/web`).
- Redaction (`runner/redact.py`) exists; nothing is published without a named reviewer approving it.


See `docs/methodology.md` and `docs/limitations.md`. Redeploy with `python scripts/deploy_vercel.py` after `npm run build` (needs `VERCEL_TOKEN`).
