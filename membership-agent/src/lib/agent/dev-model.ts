import { simulateReadableStream } from "ai";
import { MockLanguageModelV4 } from "ai/test";

/**
 * LOCAL DEVELOPMENT ONLY. A scripted stand-in for the real model so the loop, the approval card and
 * the audit trail can be exercised without network access to a model provider.
 * The route only uses this when NODE_ENV === "development" and AGENT_SCRIPTED=1. It is never used in a build.
 */
const usage = {
  inputTokens: { total: 1, noCache: 1, cacheRead: undefined, cacheWrite: undefined },
  outputTokens: { total: 1, text: 1, reasoning: undefined },
};

type Chunk = Record<string, unknown>;
const finish = (reason: "stop" | "tool-calls"): Chunk => ({ type: "finish", finishReason: { unified: reason, raw: undefined }, usage });
const text = (id: string, t: string): Chunk[] => [
  { type: "text-start", id },
  { type: "text-delta", id, delta: t },
  { type: "text-end", id },
];
const call = (name: string, input: unknown): Chunk => ({ type: "tool-call", toolCallId: `dev_${name}_${Math.random().toString(36).slice(2, 7)}`, toolName: name, input: JSON.stringify(input) });

export function devScriptedModel() {
  return new MockLanguageModelV4({
    doStream: async ({ prompt }) => {
      const last = prompt[prompt.length - 1];
      const lastTool = last.role === "tool" ? (last.content as Array<{ toolName?: string; output?: { type?: string } }>)[0] : undefined;

      let chunks: Chunk[];
      if (!lastTool) {
        chunks = [call("find_opportunities", {}), finish("tool-calls")];
      } else if (lastTool.toolName === "find_opportunities") {
        chunks = [
          ...text("t1", "[scripted dev model] I found an unused dining credit. I can activate it for you."),
          call("activate_credit", { benefitId: "dining_credit" }),
          finish("tool-calls"),
        ];
      } else if (lastTool.output?.type === "execution-denied") {
        chunks = [...text("t2", "[scripted dev model] No problem, I haven't changed anything."), finish("stop")];
      } else {
        chunks = [...text("t3", "[scripted dev model] Done. Your credit is activated (simulated)."), finish("stop")];
      }
      return { stream: simulateReadableStream({ chunks: chunks as never[] }) };
    },
  });
}
