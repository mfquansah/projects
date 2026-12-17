/**
 * The policy layer. It decides what the agent may do, in plain code outside the model.
 * The model can ask for anything; this file is what actually allows, gates or blocks it.
 */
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

export function decideApproval(toolName: string): Decision {
  const tier = TOOL_TIERS[toolName];
  if (!tier) {
    return {
      type: "denied",
      reason: `"${toolName}" is not an allowed tool. Moving money, changing credentials and applying for credit are never permitted.`,
    };
  }
  if (tier === "act") {
    return { type: "user-approval", reason: "This changes something on your account, so I need your approval first." };
  }
  return undefined;
}
