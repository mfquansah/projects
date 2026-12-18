/**
 * Limits for the public chat endpoint. The site is a shareable link, so anyone can talk to the agent and spend
 * AI Gateway credit. These keep one visitor from running up the bill; they are not a substitute for a spend budget
 * and a rate-limit rule on the Vercel project.
 */
export const LIMITS = {
  /** Typed messages from the member in one conversation (approval clicks are not counted). */
  maxUserMessages: 30,
  /** Characters in one typed message. */
  maxUserChars: 600,
  /** Size of the whole request body. */
  maxBodyBytes: 200_000,
  /** Tokens the model may write in one step. Typical answers are a few hundred. */
  maxOutputTokens: 1024,
} as const;

export type LimitResult = { ok: true } | { ok: false; status: number; error: string };

export function checkChatLimits(messages: unknown): LimitResult {
  if (!Array.isArray(messages) || messages.length === 0) return { ok: false, status: 400, error: "Send at least one message." };
  const user = messages.filter((m) => m?.role === "user");
  if (user.length > LIMITS.maxUserMessages) {
    return { ok: false, status: 429, error: "This demo limits each conversation to 30 questions. Switch members or reload the page to start a new one." };
  }
  for (const m of user) {
    const chars = (Array.isArray(m.parts) ? m.parts : []).reduce((n: number, p: { type?: string; text?: string }) => n + (p?.type === "text" ? (p.text?.length ?? 0) : 0), 0);
    if (chars > LIMITS.maxUserChars) return { ok: false, status: 400, error: `That message is too long. Please keep it under ${LIMITS.maxUserChars} characters.` };
  }
  return { ok: true };
}
