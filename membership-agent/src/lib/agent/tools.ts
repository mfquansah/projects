import { tool } from "ai";
import { z } from "zod";
import type { Dataset } from "../types";
import { checkEligibility } from "../tools/detect";
import { rankOpportunities } from "../tools/opportunities";
import { getBenefits, getMember, getTransactions, sum } from "../tools/query";
import { creditStatus } from "../tools/summary";

/**
 * Tools for one member. The member id is bound here, so the model can never
 * pass (or be tricked into passing) another member's id.
 *
 * Read tools return data. Action tools are SIMULATED: they validate and return a
 * receipt, and nothing external happens. The policy layer gates them before execute runs.
 */
export function buildTools(ds: Dataset, memberId: string) {
  getMember(ds, memberId); // fail fast on an unknown member

  return {
    get_transactions: tool({
      description:
        "List this member's transactions, newest first. Filter by category, merchant or date range. Returns a total and a sum alongside up to `limit` rows.",
      inputSchema: z.object({
        category: z
          .enum(["dining", "groceries", "travel", "lodging", "subscriptions", "transport", "shopping", "utilities", "entertainment"])
          .optional(),
        merchant: z.string().optional(),
        from: z.string().describe("ISO date, inclusive").optional(),
        to: z.string().describe("ISO date, inclusive").optional(),
        limit: z.number().int().min(1).max(60).default(20),
      }),
      execute: async ({ limit, ...filter }) => {
        const rows = getTransactions(ds, memberId, filter).sort((a, b) => b.date.localeCompare(a.date));
        return { total: rows.length, sum: sum(rows.map((r) => r.amount)), transactions: rows.slice(0, limit) };
      },
    }),

    get_benefits: tool({
      description: "List the benefits on this member's card, with how much of each credit has been used this period.",
      inputSchema: z.object({}),
      execute: async () => ({
        today: ds.today,
        benefits: getBenefits(ds, memberId),
        credits: creditStatus(ds, memberId).map((c) => ({ id: c.benefit.id, used: c.used, value: c.value, period: c.period })),
      }),
    }),

    find_opportunities: tool({
      description:
        "Run the detectors: unused credits, subscription price increases, upcoming trips. Returns ranked opportunities with the evidence behind each.",
      inputSchema: z.object({}),
      execute: async () => rankOpportunities(ds, memberId),
    }),

    check_eligibility: tool({
      description: "Check whether a benefit applies to this member, optionally for a specific fare transaction.",
      inputSchema: z.object({ benefitId: z.string(), fareTransactionId: z.string().optional() }),
      execute: async ({ benefitId, fareTransactionId }) => {
        const fare = fareTransactionId ? ds.transactions.find((t) => t.id === fareTransactionId && t.memberId === memberId) : undefined;
        return checkEligibility(ds, memberId, benefitId, fare);
      },
    }),

    activate_credit: tool({
      description: "Activate a statement credit the member is enrolled in. Simulated. Requires member approval.",
      inputSchema: z.object({ benefitId: z.string() }),
      execute: async ({ benefitId }) => {
        const b = getBenefits(ds, memberId).find((x) => x.id === benefitId);
        if (!b || !b.value) throw new Error(`${benefitId} is not a credit on this card.`);
        return { ok: true, simulated: true, actionId: `act_${benefitId}`, summary: `Activated ${b.name} ($${b.value})`, undoable: true };
      },
    }),

    set_reminder: tool({
      description: "Set a reminder for the member. Simulated. Requires member approval.",
      inputSchema: z.object({ title: z.string().max(120), date: z.string().describe("ISO date") }),
      execute: async ({ title, date }) => ({
        ok: true,
        simulated: true,
        actionId: `rem_${date}`,
        summary: `Reminder set for ${date}: ${title}`,
        undoable: true,
      }),
    }),

    request_subscription_cancellation: tool({
      description: "Ask a subscription merchant to cancel. Simulated; nothing is sent. Requires member approval.",
      inputSchema: z.object({ merchant: z.string() }),
      execute: async ({ merchant }) => {
        const known = getTransactions(ds, memberId, { category: "subscriptions", merchant });
        if (known.length === 0) throw new Error(`No subscription found for ${merchant}.`);
        return { ok: true, simulated: true, actionId: `cxl_${merchant}`, summary: `Cancellation requested for ${merchant}`, undoable: true };
      },
    }),
  };
}
