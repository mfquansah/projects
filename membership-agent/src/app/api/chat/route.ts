import { createAgentUIStreamResponse } from "ai";
import { createMembershipAgent } from "@/lib/agent/agent";
import { buildDataset } from "@/lib/data/generate";

const SLUG_TO_ID: Record<string, string> = { michael: "m_michael", priya: "m_priya", dana: "m_dana" };

export async function POST(request: Request) {
  const memberId = SLUG_TO_ID[new URL(request.url).searchParams.get("m") ?? ""];
  if (!memberId) return Response.json({ error: "Unknown member." }, { status: 400 });

  // Local-only scripted model for exercising the UI offline. Never active in a production build.
  const scripted = process.env.NODE_ENV === "development" && process.env.AGENT_SCRIPTED === "1";

  // The AI Gateway authenticates with an API key locally, or OIDC on Vercel.
  if (!scripted && !process.env.AI_GATEWAY_API_KEY && !process.env.VERCEL_OIDC_TOKEN) {
    return Response.json(
      { error: "The assistant is not connected to a model yet. Set AI_GATEWAY_API_KEY (or deploy on Vercel) to enable it." },
      { status: 503 },
    );
  }

  const { messages } = await request.json();
  const model = scripted ? (await import("@/lib/agent/dev-model")).devScriptedModel() : undefined;
  const agent = createMembershipAgent({ ds: buildDataset(), memberId, model });
  return createAgentUIStreamResponse({ agent, uiMessages: messages, abortSignal: request.signal });
}
