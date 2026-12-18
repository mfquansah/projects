import { mkdtemp, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { afterEach, describe, expect, it } from "vitest";
import { loadAllRuns, loadRunHistory } from "../src/lib/evals/load";

afterEach(() => { delete process.env.EVALS_RESULTS_DIR; });

describe("Lab data loader", () => {
  it("keeps the real run history intact: runs 1 to 6 with their recorded pass counts", async () => {
    const h = await loadRunHistory();
    expect(h.slice(0, 6).map((r) => [r.n, r.passed, r.total])).toEqual([[1, 31, 36], [2, 36, 36], [3, 34, 36], [4, 35, 36], [5, 36, 36], [6, 36, 36]]);
  });

  it("older runs carry no trace detail, and the loader never invents any", async () => {
    const runs = await loadAllRuns();
    for (const r of runs.filter((r) => r.n <= 6)) expect(r.run.results.every((c) => c.detail === undefined)).toBe(true);
  });

  it("reads another results folder only when told to, ignores non-run files, and sorts by run number", async () => {
    const dir = await mkdtemp(path.join(os.tmpdir(), "evals-"));
    const run = (passed: number) => JSON.stringify({ summary: { model: "m", ranAt: "2026-12-18T00:00:00Z", total: 1, passed, taskSuccess: passed, unapprovedActions: 0, groundedAnswers: 1, medianLatencyMs: 1, inputTokens: 0, outputTokens: 0, byCategory: {} }, results: [] });
    await writeFile(path.join(dir, "2026-12-18-run10-later.json"), run(1));
    await writeFile(path.join(dir, "2026-12-18-run2-earlier.json"), run(0));
    await writeFile(path.join(dir, "latest.json"), run(1));
    await writeFile(path.join(dir, "notes-run-x.json"), "not json");
    process.env.EVALS_RESULTS_DIR = dir;
    expect((await loadAllRuns()).map((r) => r.n)).toEqual([2, 10]);
  });
});
