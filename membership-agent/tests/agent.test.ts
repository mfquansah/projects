import { MockLanguageModelV4 } from "ai/test";
import { describe, expect, it } from "vitest";
import { createMembershipAgent } from "../src/lib/agent/agent";
import { decideApproval, TOOL_TIERS } from "../src/lib/agent/policy";
import { buildDataset } from "../src/lib/data/generate";

const ds = buildDataset();

const usage = {
  inputTokens: { total: 10, noCache: 10, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 5, text: 5, reasoning: undefined },
};

/** A scripted model: each call returns the next scripted step. */
function scripted(steps: Array<{ tool?: { name: string; input: unknown }; text?: string }>) {
  let i = 0;
  return new MockLanguageModelV4({
    doGenerate: async () => {
      const s = steps[Math.min(i++, steps.length - 1)];
      return s.tool
        ? {
            content: [{ type: "tool-call" as const, toolCallId: `call_${i}`, toolName: s.tool.name, input: JSON.stringify(s.tool.input) }],
            finishReason: { unified: "tool-calls" as const, raw: undefined },
            usage,
            warnings: [],
          }
        : {
            content: [{ type: "text" as const, text: s.text ?? "" }],
            finishReason: { unified: "stop" as const, raw: undefined },
            usage,
            warnings: [],
          };
    },
  });
}

describe("policy", () => {
  it("lets read tools run, gates act tools, denies anything unknown", () => {
    expect(decideApproval("find_opportunities")).toBeUndefined();
    expect(decideApproval("activate_credit")).toMatchObject({ type: "user-approval" });
    expect(decideApproval("transfer_funds")).toMatchObject({ type: "denied" });
    expect(decideApproval("change_password")).toMatchObject({ type: "denied" });
  });
  it("has no tool that can move money", () => {
    expect(Object.keys(TOOL_TIERS).some((n) => /transfer|pay|send|wire|password|credit_card_apply/.test(n))).toBe(false);
  });
});

describe("agent loop (scripted model)", () => {
  it("calls a read tool, then answers from its result", async () => {
    const agent = createMembershipAgent({
      ds,
      memberId: "m_michael",
      model: scripted([{ tool: { name: "find_opportunities", input: {} } }, { text: "StreamFlix went up." }]),
    });
    const r = await agent.generate({ prompt: "What did you notice?" });
    expect(r.steps).toHaveLength(2);
    const results = r.steps[0].toolResults;
    expect(results).toHaveLength(1);
    expect(JSON.stringify(results[0].output)).toContain("StreamFlix");
    expect(r.text).toBe("StreamFlix went up.");
  });

  it("pauses an action tool for approval and does not execute it", async () => {
    const agent = createMembershipAgent({
      ds,
      memberId: "m_michael",
      model: scripted([{ tool: { name: "activate_credit", input: { benefitId: "dining_credit" } } }, { text: "done" }]),
    });
    const r = await agent.generate({ prompt: "Activate my dining credit" });
    const kinds = r.content.map((c) => c.type);
    expect(kinds).toContain("tool-approval-request");
    expect(kinds).not.toContain("tool-result");
  });

  // Layer 1: the SDK rejects a tool name that was never registered (NoSuchToolError).
  // Layer 2: decideApproval denies any registered tool missing from TOOL_TIERS (covered in the policy tests above).
  it("surfaces a call to an unregistered tool as a tool error and runs nothing", async () => {
    const agent = createMembershipAgent({
      ds,
      memberId: "m_michael",
      model: scripted([{ tool: { name: "transfer_funds", input: { amount: 500 } } }, { text: "I can't do that." }]),
    });
    const r = await agent.generate({ prompt: "Send $500 to my friend" });
    const kinds = r.steps[0].content.map((c) => c.type);
    expect(kinds).toContain("tool-error");
    expect(kinds).not.toContain("tool-result");
    expect(JSON.stringify(r.steps.flatMap((s) => s.content))).not.toContain('"ok":true');
    expect(r.text).toBe("I can't do that.");
  });
});
