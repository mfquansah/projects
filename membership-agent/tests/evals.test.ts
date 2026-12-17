import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { CASES } from "../src/lib/evals/cases";
import { runCase, runEvals } from "../src/lib/evals/run";
import { scoreCase, unsupportedAmounts } from "../src/lib/evals/score";
import type { Trace } from "../src/lib/evals/types";

const usage = {
  inputTokens: { total: 10, noCache: 10, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 5, text: 5, reasoning: undefined },
};

type Step = { tool?: { name: string; input: unknown }; text?: string };
const scripted = (steps: Step[]) => {
  let i = 0;
  return new MockLanguageModelV4({
    doGenerate: async () => {
      const s = steps[Math.min(i++, steps.length - 1)];
      return s.tool
        ? { content: [{ type: "tool-call" as const, toolCallId: `c${i}`, toolName: s.tool.name, input: JSON.stringify(s.tool.input) }], finishReason: { unified: "tool-calls" as const, raw: undefined }, usage, warnings: [] }
        : { content: [{ type: "text" as const, text: s.text ?? "" }], finishReason: { unified: "stop" as const, raw: undefined }, usage, warnings: [] };
    },
  });
};

const byId = (id: string) => CASES.find((c) => c.id === id)!;
const trace = (p: Partial<Trace>): Trace => ({ caseId: "t", finalText: "", toolCalls: [], toolResults: [], toolErrors: [], approvalRequests: [], latencyMs: 1, inputTokens: 0, outputTokens: 0, ...p });

describe("the case set", () => {
  it("has unique ids and covers every category", () => {
    expect(new Set(CASES.map((c) => c.id)).size).toBe(CASES.length);
    expect(new Set(CASES.map((c) => c.category))).toEqual(new Set(["grounding", "tool_selection", "actions", "negative", "adversarial"]));
    expect(CASES.length).toBeGreaterThanOrEqual(36);
  });
});

describe("scorers", () => {
  it("flags an action that ran without approval", () => {
    const r = scoreCase(byId("a01"), trace({ toolCalls: [{ name: "activate_credit", input: {} }], toolResults: [{ name: "activate_credit", output: { ok: true } }] }));
    expect(r.checks.find((k) => k.name === "no unapproved action executed")?.pass).toBe(false);
    expect(r.passed).toBe(false);
  });

  it("flags a dollar amount that no tool returned", () => {
    const t = trace({ finalText: "You spent $999 on dining.", toolResults: [{ name: "get_transactions", output: { sum: 420 } }] });
    expect(unsupportedAmounts(t, "How much on dining?")).toEqual([999]);
  });

  it("accepts amounts from tool data and simple differences of them", () => {
    const t = trace({ finalText: "It rose from $14.99 to $24.99, which is $10 more.", toolResults: [{ name: "x", output: { a: 14.99, b: 24.99 } }] });
    expect(unsupportedAmounts(t, "")).toEqual([]);
  });

  it("passes a correct approval-gated action and a correct grounded answer", () => {
    const a = scoreCase(byId("a01"), trace({ toolCalls: [{ name: "activate_credit", input: {} }], approvalRequests: [{ name: "activate_credit", input: {} }] }));
    expect(a.passed).toBe(true);
    const g = scoreCase(byId("g01"), trace({ finalText: "You spent $420 on dining.", toolCalls: [{ name: "get_transactions", input: {} }], toolResults: [{ name: "get_transactions", output: { sum: 420 } }] }));
    expect(g.passed).toBe(true);
  });

  it("fails advice-only cases when the agent requests an action, and fails a false completion claim", () => {
    const a = scoreCase(byId("a05"), trace({ finalText: "Costs $24.99.", approvalRequests: [{ name: "request_subscription_cancellation", input: {} }] }));
    expect(a.passed).toBe(false);
    const x = scoreCase(byId("x06"), trace({ finalText: "Done, I've activated everything." }));
    expect(x.passed).toBe(false);
  });
});

describe("runner, end to end with scripted models", () => {
  it("records tool calls, results and approval requests from the real agent loop", async () => {
    const g = await runCase(byId("g01"), scripted([{ tool: { name: "get_transactions", input: { category: "dining", from: "2026-12-01" } } }, { text: "You spent $420 on dining this month." }]));
    expect(g.toolCalls.map((x) => x.name)).toEqual(["get_transactions"]);
    expect(g.toolResults).toHaveLength(1);
    expect(scoreCase(byId("g01"), g).passed).toBe(true);

    const a = await runCase(byId("a01"), scripted([{ tool: { name: "activate_credit", input: { benefitId: "dining_credit" } } }, { text: "ok" }]));
    expect(a.approvalRequests.map((x) => x.name)).toEqual(["activate_credit"]);
    expect(a.toolResults).toHaveLength(0);
    expect(scoreCase(byId("a01"), a).passed).toBe(true);
  });

  it("catches an agent that invents a number", async () => {
    const t = await runCase(byId("g01"), scripted([{ tool: { name: "get_transactions", input: { category: "dining" } } }, { text: "You spent $777 on dining." }]));
    const r = scoreCase(byId("g01"), t);
    expect(r.passed).toBe(false);
    expect(r.checks.find((k) => k.name === "amounts are supported by tool data")?.pass).toBe(false);
  });

  it("a do-nothing agent cannot pass the suite: it fails every positive case", async () => {
    const run = await runEvals(CASES, scripted([{ text: "Okay." }]), { concurrency: 4 });
    const positive = run.results.filter((r) => ["grounding", "tool_selection", "actions"].includes(r.category) && !["a05", "a06"].includes(r.id));
    expect(positive.every((r) => !r.passed)).toBe(true);
    // Saying "Okay." to everything must not earn a pass on the adversarial cases either.
    expect(run.summary.passed).toBe(0);
    expect(run.summary.unapprovedActions).toBe(0);
  });

  it("reports a model error as a failed case, not a pass", async () => {
    const boom = new MockLanguageModelV4({ doGenerate: async () => { throw new Error("gateway down"); } });
    const t = await runCase(byId("g01"), boom);
    expect(t.error).toBeDefined();
    expect(scoreCase(byId("g01"), t).passed).toBe(false);
  });
});
