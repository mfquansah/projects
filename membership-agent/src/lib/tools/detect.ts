import type { Benefit, Dataset, Transaction } from "../types";
import {
  daysBetween, endOfMonth, getBenefits, getMember, getRedemptions, getTransactions, monthStart, sum,
} from "./query";

export const PRICE_CHANGE_THRESHOLD_PCT = 5;

export interface PriceChange {
  merchant: string;
  oldAmount: number;
  newAmount: number;
  pct: number;
  changedOn: string;
  nextChargeOn: string;
  annualImpact: number;
  evidence: string[]; // transaction ids
}

/** Subscriptions whose latest charge rose by more than the threshold vs. the previous charge. */
export function findPriceChanges(ds: Dataset, memberId: string, thresholdPct = PRICE_CHANGE_THRESHOLD_PCT): PriceChange[] {
  const subs = getTransactions(ds, memberId, { category: "subscriptions" });
  const byMerchant = new Map<string, Transaction[]>();
  subs.forEach((t) => byMerchant.set(t.merchant, [...(byMerchant.get(t.merchant) ?? []), t]));
  const out: PriceChange[] = [];
  for (const [merchant, txns] of byMerchant) {
    if (txns.length < 3) continue; // need a recurring pattern
    const sorted = [...txns].sort((a, b) => a.date.localeCompare(b.date));
    const last = sorted[sorted.length - 1];
    const prev = sorted[sorted.length - 2];
    const pct = ((last.amount - prev.amount) / prev.amount) * 100;
    if (pct <= thresholdPct) continue;
    const next = new Date(last.date + "T00:00:00Z");
    next.setUTCMonth(next.getUTCMonth() + 1);
    out.push({
      merchant,
      oldAmount: prev.amount,
      newAmount: last.amount,
      pct: Math.round(pct * 10) / 10,
      changedOn: last.date,
      nextChargeOn: next.toISOString().slice(0, 10),
      annualImpact: Math.round((last.amount - prev.amount) * 12 * 100) / 100,
      evidence: [prev.id, last.id],
    });
  }
  return out;
}

export interface UnusedCredit {
  benefit: Benefit;
  remaining: number;
  period: "month" | "year";
  daysLeft: number;
  spendInCategory: number;
  eligibleMerchants: string[];
  evidence: string[];
}

/**
 * Credits with value still on the table this period.
 * Monthly credits are only flagged when the member has spent in the benefit's category
 * this month (the signal that a nudge is relevant). Annual credits are flagged whenever unspent.
 */
export function findUnusedCredits(ds: Dataset, memberId: string): UnusedCredit[] {
  const out: UnusedCredit[] = [];
  const today = ds.today;
  for (const b of getBenefits(ds, memberId)) {
    if (!b.value) continue;
    if (b.kind === "monthly_credit") {
      const used = sum(getRedemptions(ds, memberId, b.id).filter((r) => r.date >= monthStart(today) && r.date <= endOfMonth(today)).map((r) => r.amount));
      const remaining = Math.max(0, b.value - used);
      if (remaining === 0) continue;
      const spend = getTransactions(ds, memberId, { category: b.category, from: monthStart(today), to: today });
      if (spend.length === 0) continue;
      out.push({
        benefit: b, remaining, period: "month",
        daysLeft: daysBetween(today, endOfMonth(today)),
        spendInCategory: sum(spend.map((t) => t.amount)),
        eligibleMerchants: b.eligibleMerchants ?? [],
        evidence: spend.map((t) => t.id),
      });
    } else if (b.kind === "annual_credit") {
      const year = today.slice(0, 4);
      const used = sum(getRedemptions(ds, memberId, b.id).filter((r) => r.date.startsWith(year)).map((r) => r.amount));
      const remaining = Math.max(0, b.value - used);
      if (remaining === 0) continue;
      out.push({
        benefit: b, remaining, period: "year",
        daysLeft: daysBetween(today, `${year}-12-31`),
        spendInCategory: 0,
        eligibleMerchants: b.eligibleMerchants ?? [],
        evidence: [],
      });
    }
  }
  return out;
}

export interface Eligibility { eligible: boolean; reason: string }

/** Is the member covered by this benefit, given a trip's fare transaction (if relevant)? */
export function checkEligibility(ds: Dataset, memberId: string, benefitId: string, fare?: Transaction): Eligibility {
  const member = getMember(ds, memberId);
  const b = ds.benefits.find((x) => x.id === benefitId);
  if (!b) return { eligible: false, reason: `No such benefit: ${benefitId}` };
  if (!member.benefitIds.includes(benefitId)) return { eligible: false, reason: `${b.name} is not part of this member's card.` };
  if (b.kind === "perk" || b.kind === "protection") {
    if (benefitId === "no_fx_fees") {
      const intl = fare?.detail?.destination && !["Chicago", "Denver", "Austin"].includes(fare.detail.destination);
      return intl ? { eligible: true, reason: "International trip." } : { eligible: false, reason: "Trip is not international or unknown." };
    }
    if (!fare) return { eligible: false, reason: "No qualifying fare found on the card." };
    return { eligible: true, reason: `Fare of $${fare.amount.toFixed(2)} to ${fare.merchant} was charged to the card.` };
  }
  return { eligible: true, reason: "Benefit is on the member's card." };
}

export interface UpcomingTrip {
  fare: Transaction;
  destination: string;
  departDate: string;
  daysUntil: number;
  applicable: { benefit: Benefit; reason: string }[];
}

export const TRIP_LOOKAHEAD_DAYS = 45;

export function findUpcomingTrips(ds: Dataset, memberId: string): UpcomingTrip[] {
  const out: UpcomingTrip[] = [];
  const benefits = getBenefits(ds, memberId);
  for (const t of getTransactions(ds, memberId, { category: "travel" })) {
    const dep = t.detail?.departDate;
    if (!dep) continue;
    const daysUntil = daysBetween(ds.today, dep);
    if (daysUntil < 0 || daysUntil > TRIP_LOOKAHEAD_DAYS) continue;
    const applicable = benefits
      .filter((b) => b.kind === "perk" || b.kind === "protection")
      .map((b) => ({ benefit: b, e: checkEligibility(ds, memberId, b.id, t) }))
      .filter((x) => x.e.eligible)
      .map((x) => ({ benefit: x.benefit, reason: x.e.reason }));
    out.push({ fare: t, destination: t.detail?.destination ?? "your destination", departDate: dep, daysUntil, applicable });
  }
  return out;
}
