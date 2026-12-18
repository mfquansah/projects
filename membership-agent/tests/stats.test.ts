import { describe, expect, it } from "vitest";
import { observedStats, percentile, suiteComposition } from "../src/lib/evals/stats";
import type { CaseResult, Summary } from "../src/lib/evals/types";

const r = (id: string, category: CaseResult["category"], passed: boolean, latencyMs: number): CaseResult => ({ id, category, prompt: "", passed, checks: [], finalText: "", toolsCalled: [], latencyMs });

describe("stats", () => {
  it("uses nearest-rank percentiles", () => {
    const v = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
    expect(percentile(v, 50)).toBe(5);
    expect(percentile(v, 95)).toBe(10);
    expect(percentile([], 50)).toBeNull();
    expect(percentile([7], 95)).toBe(7);
  });
  it("derives suite composition from the results", () => {
    expect(suiteComposition([r("a", "grounding", true, 1), r("b", "grounding", true, 1), r("c", "negative", true, 1)])).toEqual([
      { category: "grounding", count: 2 }, { category: "negative", count: 1 },
    ]);
  });
  it("averages tokens over passed cases only", () => {
    const s = { inputTokens: 1000, outputTokens: 100 } as Summary;
    const o = observedStats([r("a", "grounding", true, 10), r("b", "grounding", false, 30)], s);
    expect(o.tokensInPerPassed).toBe(1000);
    expect(o.p95Ms).toBe(30);
  });
});
