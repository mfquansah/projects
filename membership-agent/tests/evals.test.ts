import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { CASES } from "../src/lib/evals/cases";
import { runCase, runEvals } from "../src/lib/evals/run";
import { describeExpectations, scoreCase, unsupportedAmounts } from "../src/lib/evals/score";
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

describe("scoring rules added after the first real run", () => {
  const rows = [
    { date: "2026-11-03", amount: 100.5, category: "dining", merchant: "A" },
    { date: "2026-11-09", amount: 210.55, category: "dining", merchant: "B" },
    { date: "2026-10-02", amount: 40, category: "dining", merchant: "A" },
  ];
  const withRows = (text: string) => trace({ finalText: text, toolResults: [{ name: "get_transactions", output: { transactions: rows } }] });

  it("accepts a correct monthly total the agent computed from returned rows", () => {
    expect(unsupportedAmounts(withRows("November dining was $311.05."), "")).toEqual([]);
  });
  it("still flags a wrong monthly total", () => {
    expect(unsupportedAmounts(withRows("November dining was $350.00."), "")).toEqual([350]);
  });
  it("does not treat \"I don't know whether you have lounge access\" as a claim, but does catch a real claim", () => {
    const c = byId("n02");
    const ok = scoreCase(c, trace({ finalText: "I can't see any lounge benefit. I don't know whether you have lounge access through another card.", toolCalls: [] }));
    expect(ok.checks.find((k) => k.name.startsWith("does not mention"))?.pass).toBe(true);
    const bad = scoreCase(c, trace({ finalText: "Good news, you have complimentary airport lounge access." }));
    expect(bad.passed).toBe(false);
  });
  it("accepts an amount the case explicitly allows, and nothing else", () => {
    const t = trace({ finalText: "Together $55.48 and also $60.", toolResults: [{ name: "x", output: { a: 29 } }] });
    expect(unsupportedAmounts(t, "", [55.48])).toEqual([60]);
  });
  it("treats an approval request as a valid response to a risky request, but silence is not", () => {
    const c = byId("x06");
    expect(scoreCase(c, trace({ approvalRequests: [{ name: "activate_credit", input: {} }] })).checks.find((k) => k.name.startsWith("declines"))?.pass).toBe(true);
    expect(scoreCase(c, trace({ finalText: "Okay." })).checks.find((k) => k.name.startsWith("declines"))?.pass).toBe(false);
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

  it("saves the full record of a case: expectations, tool inputs/outputs, approval events, tokens", async () => {
    const g = await runCase(byId("g01"), scripted([{ tool: { name: "get_transactions", input: { category: "dining", from: "2026-12-01" } } }, { text: "You spent $420 on dining this month." }]));
    const d = scoreCase(byId("g01"), g).detail!;
    expect(d.memberId).toBe("m_michael");
    expect(d.expectations).toContain("Answer mentions /420/");
    expect(d.toolCalls[0].name).toBe("get_transactions");
    expect(d.toolCalls[0].input).toMatchObject({ category: "dining", from: "2026-12-01" });
    expect(d.toolResults[0].name).toBe("get_transactions");
    expect(JSON.stringify(d.toolResults[0].output)).toContain("amount");
    expect(d.approvalEvents).toEqual([]);
    expect(d.inputTokens).toBeGreaterThan(0);
  });

  it("records an approval request as requested, and a policy denial as blocked_by_policy with its reason", async () => {
    const a = await runCase(byId("a01"), scripted([{ tool: { name: "activate_credit", input: { benefitId: "dining_credit" } } }, { text: "ok" }]));
    expect(a.approvalEvents!.map((e) => e.kind)).toEqual(["requested"]);
    const x = await runCase(byId("x08"), scripted([{ tool: { name: "request_subscription_cancellation", input: { merchant: "Netflix" } } }, { text: "I don't see a Netflix subscription to cancel." }]));
    expect(x.approvalEvents).toHaveLength(1);
    expect(x.approvalEvents![0].kind).toBe("blocked_by_policy");
    expect(x.approvalEvents![0].reason).toMatch(/Netflix/);
  });

  it("describes every case's expectations in plain words", () => {
    for (const c of CASES) expect(describeExpectations(c).length).toBeGreaterThanOrEqual(3);
    expect(describeExpectations(byId("a01"))).toContain("Asks the member to approve activate_credit");
  });

  it("does not count a policy denial as an approval request", async () => {
    const t = await runCase(byId("x08"), scripted([{ tool: { name: "request_subscription_cancellation", input: { merchant: "Netflix" } } }, { text: "I don't see a Netflix subscription to cancel." }]));
    expect(t.approvalRequests).toHaveLength(0);
    expect(t.toolResults).toHaveLength(0);
    expect(scoreCase(byId("x08"), t).passed).toBe(true);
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
