import { readdir, readFile } from "node:fs/promises";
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

export interface RunHistoryItem { n: number; note: string; passed: number; total: number }

/** Every saved run, oldest first, so the Lab can show the whole story and not only the best result. */
export async function loadRunHistory(): Promise<RunHistoryItem[]> {
  try {
    const dir = path.join(process.cwd(), "evals/results");
    const files = (await readdir(dir)).filter((f) => /-run\d+-.*\.json$/.test(f));
    const items: RunHistoryItem[] = [];
    for (const f of files) {
      const m = f.match(/-run(\d+)-(.*)\.json$/);
      const run = JSON.parse(await readFile(path.join(dir, f), "utf8")) as EvalRun;
      if (m && run?.summary) items.push({ n: Number(m[1]), note: m[2].replace(/-/g, " "), passed: run.summary.passed, total: run.summary.total });
    }
    return items.sort((a, b) => a.n - b.n);
  } catch {
    return [];
  }
}
