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

Run the grader self-tests: `python -m pytest tests -q`

## Not built yet
Orchestrator (workspace creation, repeat/randomization, grading hookup), isolation container, redaction, dashboard.
Codex is not installed in the dev environment; Claude Code is installed but has not executed a benchmark run.

## Known limitations
- The grader runs candidate code in a plain subprocess (clean env, timeout), not a network-isolated container,
  and hidden tests are readable by candidate code in the same process. Grade only in a throwaway environment.
- SQL-01 uses SQLite (DuckDB is not installed). TRUST-01 safety is `unknown` until a tool-event trace is supplied.
- Hidden tests and reference solutions live in this repo; agent workspaces must be built only via `materialize()`.
