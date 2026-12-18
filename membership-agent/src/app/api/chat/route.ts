import { createAgentUIStreamResponse } from "ai";
import { createMembershipAgent } from "@/lib/agent/agent";
import { buildDataset } from "@/lib/data/generate";
import { checkChatLimits, LIMITS } from "@/lib/agent/limits";

const SLUG_TO_ID: Record<string, string> = { michael: "m_michael", jamie: "m_priya", adjoa: "m_dana", priya: "m_priya", dana: "m_dana" };

export async function POST(request: Request) {
  const memberId = SLUG_TO_ID[new URL(request.url).searchParams.get("m") ?? ""];
  if (!memberId) return Response.json({ error: "Unknown member." }, { status: 400 });

  // Local-only scripted model for exercising the UI offline. Never active in a production build.
  const scripted = process.env.NODE_ENV === "development" && process.env.AGENT_SCRIPTED === "1";

  // The AI Gateway authenticates with an API key locally, or automatically (OIDC) when running on Vercel.
  if (!scripted && !process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN && !process.env.VERCEL) {
    return Response.json(
      { error: "The assistant is not connected to a model yet. Set AI_GATEWAY_API_KEY (or deploy on Vercel) to enable it." },
      { status: 503 },
    );
  }

  const body = await request.text();
  if (body.length > LIMITS.maxBodyBytes) return Response.json({ error: "That conversation is too long. Reload the page to start a new one." }, { status: 413 });
  let messages: unknown;
  try {
    messages = JSON.parse(body).messages;
  } catch {
    return Response.json({ error: "That request could not be read." }, { status: 400 });
  }
  const limit = checkChatLimits(messages);
  if (!limit.ok) return Response.json({ error: limit.error }, { status: limit.status });

  const model = scripted ? (await import("@/lib/agent/dev-model")).devScriptedModel() : undefined;
  const agent = createMembershipAgent({ ds: buildDataset(), memberId, model });
  return createAgentUIStreamResponse({
    agent,
    uiMessages: messages as never,
    abortSignal: request.signal,
    // Without this the client only sees "An error occurred." Return a safe, useful message instead of raw provider details.
    onError: (error) => {
      console.error("agent error", error);
      // The SDK does not pass the gateway's explanation through (e.g. billing), so the full error is only in the server log.
      const text = JSON.stringify(error, Object.getOwnPropertyNames(error as object));
      if (/"statusCode":\s*40[13]|unauthor/i.test(text)) return "The assistant's model key was rejected. Check the AI Gateway key.";
      return "The assistant couldn't reach the model. Please try again.";
    },
  });
}
