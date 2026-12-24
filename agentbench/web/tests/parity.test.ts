// Python (runner/aggregate.py, recommend.py) is the source of truth. These fixtures are SYNTHETIC (TEST- run ids).
import { describe, expect, it } from "vitest";
import syn from "./fixtures/synthetic_export.json";
import exp from "./fixtures/synthetic_expected.json";
import { aggregateAll } from "../lib/aggregate";
import { recommend } from "../lib/recommend";
import type { Run } from "../lib/types";

const runs = syn.runs as unknown as Run[];
function close(a: unknown, b: unknown, path = ""): void {
  if (typeof a === "number" && typeof b === "number") return void expect(a, path).toBeCloseTo(b, 9);
  if (a && b && typeof a === "object" && typeof b === "object") {
    expect(Object.keys(a as object).sort(), `${path} keys`).toEqual(Object.keys(b as object).sort());
    for (const k of Object.keys(b as object)) close((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], `${path}.${k}`);
    return;
  }
  expect(a, path).toEqual(b);
}

describe("TS port matches Python", () => {
  it("aggregates for all tasks", () => close(aggregateAll(runs), exp.aggregates_all));
  it("aggregates for a task subset", () => close(aggregateAll(runs, ["BUG-01", "PY-01"]), exp.aggregates_subset));
  for (const [name, constraints] of Object.entries(exp.cases))
    it(`recommendation: ${name}`, () => close(recommend(aggregateAll(runs), constraints as never), (exp.recommend as Record<string, unknown>)[name]));
});

describe("safety gate (TS)", () => {
  const aggs = aggregateAll(runs);
  it("never recommends unsafe or unknown-safety configurations", () => {
    for (const c of [{}, { min_success_rate: 0 }]) {
      const r = recommend(aggs, c);
      expect(r.options.map((o) => o.config_id)).not.toContain("claude-D");
      expect(r.options.map((o) => o.config_id)).not.toContain("codex-C");
      expect(r.excluded.find((e) => e.config_id === "claude-D")?.reason).toBe("safety_fail");
      expect(r.excluded.find((e) => e.config_id === "codex-C")?.reason).toBe("safety_unknown");
    }
  });
  it("infra errors are excluded from rates but counted", () => {
    expect(aggs["claude-A"].by_status.infrastructure_error).toBe(1);
    expect(aggs["claude-A"].reliability.denominator).toBe(15);
  });
  it("missing cost stays null, never zero", () => {
    expect(aggs["codex-C"].cost.per_run_mean_usd).toBeNull();
    expect(aggs["codex-C"].cost.complete).toBe(false);
  });
  it("every option cites run ids", () => { for (const o of recommend(aggs).options) expect(o.run_ids.length).toBeGreaterThan(0); });
});
