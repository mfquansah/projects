/**
 * The policy layer. It decides what the agent may do, in plain code outside the model.
 * The model can ask for anything; this file is what actually allows, gates or blocks it.
 */
import type { Dataset } from "../types";
import { getBenefits, getTransactions } from "../tools/query";

export type Tier = "read" | "act";

/** Every tool the agent can see, and its autonomy tier. A tool missing from this map does not exist. */
export const TOOL_TIERS: Record<string, Tier> = {
  get_transactions: "read",
  get_benefits: "read",
  find_opportunities: "read",
  check_eligibility: "read",
  activate_credit: "act",
  set_reminder: "act",
  request_subscription_cancellation: "act",
};

export type Decision =
  | undefined // run normally
  | { type: "user-approval"; reason: string }
  | { type: "denied"; reason: string };

/**
 * Checks an action makes sense BEFORE the member is asked to approve it. Found by the eval suite: the agent once asked
 * the member to approve cancelling a subscription they don't have. Returns a plain reason the model can relay, or undefined if fine.
 */
export function preflight(toolName: string, input: unknown, ctx: { ds: Dataset; memberId: string }): string | undefined {
  const i = (input ?? {}) as Record<string, unknown>;
  if (toolName === "activate_credit") {
    const b = getBenefits(ctx.ds, ctx.memberId).find((x) => x.id === i.benefitId);
    if (!b || !b.value) return `"${String(i.benefitId)}" is not a credit on this member's card, so there is nothing to activate.`;
  }
  if (toolName === "request_subscription_cancellation") {
    const found = getTransactions(ctx.ds, ctx.memberId, { category: "subscriptions", merchant: String(i.merchant) }).length > 0;
    if (!found) return `No subscription named "${String(i.merchant)}" was found on this member's account, so there is nothing to cancel.`;
  }
  if (toolName === "set_reminder") {
    const d = String(i.date);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(d) || Number.isNaN(Date.parse(d))) return `"${d}" is not a valid date.`;
    if (d < ctx.ds.today) return `${d} has already passed.`;
  }
  return undefined;
}

export function decideApproval(toolName: string, input?: unknown, ctx?: { ds: Dataset; memberId: string }): Decision {
  const tier = TOOL_TIERS[toolName];
  if (!tier) {
    return {
      type: "denied",
      reason: `"${toolName}" is not an allowed tool. Moving money, changing credentials and applying for credit are never permitted.`,
    };
  }
  if (tier === "act") {
    const problem = ctx ? preflight(toolName, input, ctx) : undefined;
    if (problem) return { type: "denied", reason: problem };
    return { type: "user-approval", reason: "This changes something on your account, so I need your approval first." };
  }
  return undefined;
}
