# AgentBench (pilot, in progress)
Spec: `docs/` (brief). **Status: no agent has been run. No results exist.**

Done: BUG-01 fixture, hidden-test grader, control solutions (`python -m pytest tests -q`).
Not done: SQL-01, PY-01, REPO-01, TRUST-01; adapters; isolation container; dashboard.
Run `python runner/preflight.py` to see which harnesses are installed.
Limitation: grader runs candidate code in a plain subprocess, not a network-isolated sandbox.
