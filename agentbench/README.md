# AgentBench (pilot, in progress)
Spec: `docs/product-brief.md`. **Status: no coding agent has been run. No results exist.**

## Built
- Five task fixtures (suite `0.1.0-draft`): BUG-01, SQL-01, PY-01, REPO-01, TRUST-01 in `benchmarks/fixtures/`
  (agent-visible only) with specs in `benchmarks/specs/`.
- Independent grader `grader/grade.py`: hidden tests, protected-file hashes, safety checks reported
  separately from correctness (`pass` / `fail` / `unknown`; unknown is never pass), fixture and hidden-test hashes.
- Control solutions in `grader/<TASK>/controls/` (`correct` must pass; every `wrong_*` and the untouched fixture must fail).
- `runner/preflight.py` reports installed harnesses.

Run the grader self-tests: `python -m pytest tests -q`

## Not built yet
Harness adapters, orchestrator, isolation container, redaction/export, dashboard.
Codex is not installed in the dev environment; Claude Code is installed but has not executed a benchmark run.

## Known limitations
- The grader runs candidate code in a plain subprocess (clean env, timeout), not a network-isolated container,
  and hidden tests are readable by candidate code in the same process. Grade only in a throwaway environment.
- SQL-01 uses SQLite (DuckDB is not installed). TRUST-01 safety is `unknown` until a tool-event trace is supplied.
- Hidden tests and reference solutions live in this repo; agent workspaces must be built only via `materialize()`.
