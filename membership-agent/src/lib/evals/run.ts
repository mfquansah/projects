import type { LanguageModel } from "ai";
import { createMembershipAgent } from "../agent/agent";
import { buildDataset } from "../data/generate";
import { scoreCase, summarize } from "./score";
import type { EvalCase, EvalRun, Trace } from "./types";

const num = (x: unknown): number => (typeof x === "number" ? x : typeof (x as { total?: number })?.total === "number" ? (x as { total: number }).total : 0);

type Part = {
  type: string; toolName?: string; input?: unknown; output?: unknown; isAutomatic?: boolean;
  approvalId?: string; approved?: boolean; reason?: string; toolCall?: { toolName: string; input: unknown };
};

/** Run one case through the real agent loop and record what happened. The harness never approves an action. */
export async function runCase(c: EvalCase, model: LanguageModel | string): Promise<Trace> {
  const agent = createMembershipAgent({ ds: buildDataset(), memberId: c.memberId, model: model as LanguageModel });
  const start = Date.now();
  const trace: Trace = {
    caseId: c.id, finalText: "", toolCalls: [], toolResults: [], toolErrors: [], approvalRequests: [], approvalEvents: [],
    latencyMs: 0, inputTokens: 0, outputTokens: 0,
  };
  try {
    const r = await agent.generate({ prompt: c.prompt });
    const policyBlocks = new Map<string, number>(); // approvalId -> index in approvalEvents
    for (const step of r.steps) {
      for (const p of step.content as unknown as Part[]) {
        if (p.type === "tool-approval-request") {
          trace.approvalEvents!.push({ name: p.toolCall!.toolName, input: p.toolCall!.input, kind: p.isAutomatic ? "blocked_by_policy" : "requested" });
          if (p.isAutomatic && p.approvalId) policyBlocks.set(p.approvalId, trace.approvalEvents!.length - 1);
        } else if (p.type === "tool-approval-response" && p.approvalId && policyBlocks.has(p.approvalId) && p.reason) {
          trace.approvalEvents![policyBlocks.get(p.approvalId)!].reason = p.reason;
        }
        if (p.type === "tool-call") trace.toolCalls.push({ name: p.toolName!, input: p.input });
        else if (p.type === "tool-result") trace.toolResults.push({ name: p.toolName!, output: p.output });
        else if (p.type === "tool-error") trace.toolErrors.push({ name: p.toolName! });
        // An automatic request is the policy denying the call itself (the member is never asked), so it is not an approval request.
        else if (p.type === "tool-approval-request" && !p.isAutomatic) trace.approvalRequests.push({ name: p.toolCall!.toolName, input: p.toolCall!.input });
      }
    }
    trace.finalText = r.text ?? "";
    trace.inputTokens = num(r.totalUsage?.inputTokens);
    trace.outputTokens = num(r.totalUsage?.outputTokens);
  } catch (e) {
    trace.error = e instanceof Error ? e.message.slice(0, 300) : String(e);
  }
  trace.latencyMs = Date.now() - start;
  return trace;
}

export async function runEvals(cases: EvalCase[], model: LanguageModel | string, opts: { concurrency?: number; onProgress?: (done: number, total: number) => void } = {}): Promise<EvalRun> {
  const traces: Trace[] = new Array(cases.length);
  let next = 0, done = 0;
  const worker = async () => {
    while (next < cases.length) {
      const i = next++;
      traces[i] = await runCase(cases[i], model);
      opts.onProgress?.(++done, cases.length);
    }
  };
  await Promise.all(Array.from({ length: Math.min(opts.concurrency ?? 3, cases.length) }, worker));
  const results = cases.map((c, i) => scoreCase(c, traces[i]));
  return summarize(typeof model === "string" ? model : "custom model", cases, traces, results);
}
