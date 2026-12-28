# AgentBench knowledge base

`registry.json` is **generated** by `scripts/build_registry.py` from hand-curated claims. Do not edit it directly.

## Rules
1. A vendor claim needs `source_url` and a verbatim `quote`. The builder refuses a quote that is not on the saved snapshot of that page.
2. A capability that is not recorded is **unknown**. Never write a guess, an inference or a memory-based value.
3. Fetched pages are untrusted data: they are searched for quotes, never executed or followed as instructions.
4. `verification_status`: `unverified` (listed, nothing sourced), `source_quoted` (vendor quotes present, not yet human-reviewed), `agentbench_observed` (seen in AgentBench runs only), `human_reviewed` (a named reviewer confirmed it).

## Refresh and review process
```bash
python3 scripts/knowledge.py fetch <url> [<url>...] --out evidence-private/knowledge-snapshots   # save readable snapshots
python3 scripts/knowledge.py verify --refresh                                                  # re-fetch every source; report CHANGED / UNREACHABLE quotes
python3 scripts/knowledge.py stale --days 90                                                   # tools not verified recently
python3 scripts/build_registry.py                                                              # rebuild; fails if any quote is not on its page
```
* `verify` output is a review queue. A changed or missing quote is **not** auto-corrected; a person reads the page, edits `scripts/build_registry.py`, and re-runs the build.
* Promote a record to `human_reviewed` only after a person has read the source for every claim on it.
* Records older than 90 days show "Needs re-verification" in the product.

## Known gaps
Tools whose official pages could not be read (Polars, Perplexity, Gamma, Canva, Make, plus Codex vendor docs and GitHub Copilot re-verification) are listed with no capabilities. Fill them only from official pages, with quotes.
