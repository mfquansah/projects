import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import type { EvalRun } from "./types";

// Tests point this at a temporary folder so they never touch the real saved results.
// The Lab page packages evals/results/** explicitly (outputFileTracingIncludes in next.config.ts), so tracing ignores these reads.
const dir = () => process.env.EVALS_RESULTS_DIR ?? path.join(process.cwd(), "evals/results");

const isRun = (r: unknown): r is EvalRun => !!(r as EvalRun)?.summary && Array.isArray((r as EvalRun).results);

/** The latest saved run from `npm run evals`, or null if none has been run. Never returns made-up numbers. */
export async function loadLatestRun(): Promise<EvalRun | null> {
  try {
    const run = JSON.parse(await readFile(/*turbopackIgnore: true*/ path.join(dir(), "latest.json"), "utf8"));
    return isRun(run) ? run : null;
  } catch {
    return null;
  }
}

export interface SavedRun { n: number; note: string; run: EvalRun }

/** Every archived run, oldest first, with all of its cases. Files are named `<date>-run<N>-<note>.json`. */
export async function loadAllRuns(): Promise<SavedRun[]> {
  try {
    const d = dir();
    const items: SavedRun[] = [];
    for (const f of (await readdir(/*turbopackIgnore: true*/ d)).filter((f) => /-run\d+-.*\.json$/.test(f))) {
      const m = f.match(/-run(\d+)-(.*)\.json$/);
      const run = JSON.parse(await readFile(path.join(/*turbopackIgnore: true*/ d, f), "utf8"));
      if (m && isRun(run)) items.push({ n: Number(m[1]), note: m[2].replace(/-/g, " "), run });
    }
    return items.sort((a, b) => a.n - b.n);
  } catch {
    return [];
  }
}

export interface RunHistoryItem { n: number; note: string; passed: number; total: number }

/** One line per saved run, for summaries. */
export async function loadRunHistory(): Promise<RunHistoryItem[]> {
  return (await loadAllRuns()).map(({ n, note, run }) => ({ n, note, passed: run.summary.passed, total: run.summary.total }));
}
