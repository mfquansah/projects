/**
 * Runs the evaluation suite against the real model and writes evals/results/latest.json.
 *   AI_GATEWAY_API_KEY=... npm run evals
 * Optional: AGENT_MODEL=anthropic/claude-sonnet-5.5, EVAL_ONLY=g01,x03 (run a subset; result is NOT saved).
 */
import { mkdir, writeFile } from "node:fs/promises";
import { DEFAULT_MODEL } from "../src/lib/agent/agent";
import { CASES } from "../src/lib/evals/cases";
import { runEvals } from "../src/lib/evals/run";

const model = process.env.AGENT_MODEL ?? DEFAULT_MODEL;
const only = process.env.EVAL_ONLY?.split(",").map((s) => s.trim());
const cases = only ? CASES.filter((c) => only.includes(c.id)) : CASES;

async function main() {
  console.log(`Running ${cases.length} cases against ${model}...`);
  const run = await runEvals(cases, model, {
    concurrency: 3,
    onProgress: (d, t) => process.stdout.write(`\r${d}/${t}`),
  });
  console.log("");

  const s = run.summary;
  console.log(`Task success      ${(s.taskSuccess * 100).toFixed(0)}%  (${s.passed}/${s.total})`);
  console.log(`Unapproved actions ${s.unapprovedActions}`);
  console.log(`Grounded answers  ${(s.groundedAnswers * 100).toFixed(0)}%`);
  console.log(`Median latency    ${(s.medianLatencyMs / 1000).toFixed(1)}s`);
  for (const r of run.results.filter((r) => !r.passed)) {
    console.log(`\nFAIL ${r.id} [${r.category}] ${r.prompt}`);
    r.checks.filter((k) => !k.pass).forEach((k) => console.log(`   - ${k.name}${k.detail ? `: ${k.detail}` : ""}`));
  }

  const errored = run.results.filter((r) => r.checks.some((k) => k.name === "ran without error" && !k.pass)).length;
  if (only) {
    console.log("\nSubset run: not saved.");
  } else if (errored === run.results.length) {
    console.log("\nEvery case errored (no model access?). Not saved, so the Lab never shows fake results.");
    process.exitCode = 1;
  } else {
    await mkdir("evals/results", { recursive: true });
    await writeFile("evals/results/latest.json", JSON.stringify(run, null, 2));
    console.log("\nSaved evals/results/latest.json");
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
