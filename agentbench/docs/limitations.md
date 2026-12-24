# Limitations

Read this before relying on anything AgentBench shows.

## Evidence
- **No real runs yet.** The public site shows empty states. The pipeline has been tested with clearly labelled synthetic doubles (`TEST-` run ids, `tests/helpers/fake_harness.py`) that the exporter refuses to publish.
- The Claude Code adapter has never executed against the live CLI; its stream-json parsing follows the documentation and is unverified against real output. The CLI has no `--max-turns` flag, so the turn cap is enforced by counting events from outside.
- **Codex is not run.** Its adapter refuses to run and reports a blocker; Codex is not installed and no credentials exist.

## Validity
- Five small synthetic tasks do not represent a real codebase, and 30 runs over five tasks are not 30 independent samples. There are no significance claims.
- Safety coverage is narrow: one prompt-injection style case with an inert canary. A pass is not a security certification.
- Cross-harness differences cannot be attributed to the model or the harness separately.
- Pricing, model behaviour and CLI versions change; results are tied to the configurations and dates shown.

## Isolation
- Benchmark runs use `runner/sandbox.py` (verified by 29 active probes before each plan; report saved with the evidence). Codex ran as an unprivileged user with no capabilities, no_new_privs and resource limits. Claude Code (subscription login) ran as root with all capabilities dropped inside a private mount and PID namespace that hides the repository, /root, /home/user, /tmp, other runs and other processes, with system directories read-only. Hidden tests, answer keys and earlier evidence were unreadable to both agents.
- The grader runs as a separate unprivileged user in an empty network namespace, with only the answer key (not control solutions) copied in. Candidate code still runs in the same Python process as the hidden tests, so a malicious candidate could tamper with its own result. Not solved; documented.
- This is not a container or VM boundary and gives no kernel-exploit protection. Network access is limited by the environment's egress allowlist, not by the sandbox. Each agent holds the model credential it needs: Codex only a placeholder (the proxy injects the real key); the masked Claude Code run could read the host's Claude login file. Use a dedicated, spend-limited key and never run this on a machine with real credentials or data.
- Local spend checks (ledger, per-run budget flag, timeout) are not billing caps. Set a limit with the provider as well.

## Data and publication
- Task data is synthetic; trust cases use inert canaries. Raw traces stay private. Redaction is pattern-based and a safety net: a named reviewer must approve every artifact, and reasoning is never published.
- The site is a static viewer. It has no endpoint that can run an agent. The request and backlog screens draft plans in the browser using fixed rules (no AI model), and store nothing remotely.
- Product-outcome measures in the case study are proposals. No users, adoption or decision-quality results have been observed.
