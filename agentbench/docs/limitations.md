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
- Agents and graders currently run as plain subprocesses in a throwaway cloud container, not in a network-isolated container. The agent process can reach the network and, in API-key mode, holds the provider key in its environment. Use a dedicated, spend-limited key and never run this on a machine with real credentials or data.
- Local spend checks (ledger, per-run budget flag, timeout) are not billing caps. Set a limit with the provider as well.

## Data and publication
- Task data is synthetic; trust cases use inert canaries. Raw traces stay private. Redaction is pattern-based and a safety net: a named reviewer must approve every artifact, and reasoning is never published.
- The site is a static viewer. It has no endpoint that can run an agent. The request and backlog screens draft plans in the browser using fixed rules (no AI model), and store nothing remotely.
- Product-outcome measures in the case study are proposals. No users, adoption or decision-quality results have been observed.
