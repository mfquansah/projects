import { readFile } from "node:fs/promises";
import path from "node:path";
import type { EvalRun } from "./types";

/** The latest saved run from `npm run evals`, or null if none has been run. Never returns made-up numbers. */
export async function loadLatestRun(): Promise<EvalRun | null> {
  try {
    const raw = await readFile(path.join(process.cwd(), "evals/results/latest.json"), "utf8");
    const run = JSON.parse(raw) as EvalRun;
    return run?.summary && Array.isArray(run.results) ? run : null;
  } catch {
    return null;
  }
}
