/**
 * Runs the evaluation suite against the real model and writes evals/results/latest.json.
 *   AI_GATEWAY_API_KEY=... npm run evals
 * Optional: AGENT_MODEL=anthropic/claude-sonnet-5.5, EVAL_ONLY=g01,x03 (run a subset; result is NOT saved).
 */
import { mkdir, readdir, writeFile } from "node:fs/promises";
import { DEFAULT_MODEL } from "../src/lib/agent/agent";
import { CASES } from "../src/lib/evals/cases";
import { runEvals } from "../src/lib/evals/run";

/** Refuse to save anything that looks like a credential. Results should only hold synthetic data and model text. */
const SECRET_LIKE = /(vck_[A-Za-z0-9]|sk-[A-Za-z0-9]{10,}|Bearer\s+[A-Za-z0-9._-]{12,}|AI_GATEWAY_API_KEY|api[_-]?key["']?\s*[:=]|authorization["']?\s*:|-----BEGIN)/i;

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
    const json = JSON.stringify(run, null, 2);
    const hit = json.match(SECRET_LIKE);
    if (hit) {
      console.log(`\nResult contains something that looks like a credential (${hit[0].slice(0, 12)}...). Not saved.`);
      process.exitCode = 1;
      return;
    }
    await mkdir("evals/results", { recursive: true });
    await writeFile("evals/results/latest.json", json);
    console.log("\nSaved evals/results/latest.json");
    // EVAL_NOTE="full traces" also keeps this run in the history as the next run number.
    const note = process.env.EVAL_NOTE?.trim();
    if (note) {
      const nums = (await readdir("evals/results")).map((f) => f.match(/-run(\d+)-/)?.[1]).filter(Boolean).map(Number);
      const n = (nums.length ? Math.max(...nums) : 0) + 1;
      const file = `evals/results/${run.summary.ranAt.slice(0, 10)}-run${n}-${note.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.json`;
      await writeFile(file, json);
      console.log(`Archived as ${file}`);
    }
  }
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
