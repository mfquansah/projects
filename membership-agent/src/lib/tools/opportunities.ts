import type { Dataset } from "../types";
import { findPriceChanges, findUnusedCredits, findUpcomingTrips } from "./detect";

export type OpportunityType = "unused_benefit" | "price_change" | "trip_prep";

export interface Opportunity {
  id: string;
  type: OpportunityType;
  title: string;
  summary: string;
  /** Estimated dollar value to the member. */
  valueUsd: number;
  /** Days until the window closes. */
  urgencyDays: number;
  score: number;
  /** Plain-language "why am I seeing this" lines, shown to the member. */
  why: string[];
  /** Transaction ids the claim rests on. */
  evidence: string[];
  cta: string;
}

/** Placeholder value for trip prep: a stated assumption, not a measured number. */
export const TRIP_PREP_ASSUMED_VALUE_USD = 40;

/** 1.0 when the window is 30+ days away, rising to 2.0 on the last day. */
export const urgencyWeight = (daysLeft: number) => 1 + Math.max(0, 30 - Math.max(0, daysLeft)) / 30;

const niceDate = (iso: string) =>
  new Date(iso + "T00:00:00Z").toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: "UTC" });

const usd = (n: number) => `$${n % 1 === 0 ? n.toFixed(0) : n.toFixed(2)}`;

/** Score = estimated value x urgency weight. Deterministic so it can be tested and explained. */
export function rankOpportunities(ds: Dataset, memberId: string): Opportunity[] {
  const opps: Opportunity[] = [];

  for (const c of findUnusedCredits(ds, memberId)) {
    const why = c.period === "month"
      ? [`You spent ${usd(c.spendInCategory)} on ${c.benefit.category} this month.`,
         `Your ${usd(c.benefit.value!)} ${c.benefit.name.toLowerCase()} has not been used yet.`,
         `It resets in ${c.daysLeft} days.`]
      : [`${usd(c.remaining)} of your ${usd(c.benefit.value!)} ${c.benefit.name.toLowerCase()} is unused.`,
         `It expires in ${c.daysLeft} days.`];
    opps.push({
      id: `unused:${c.benefit.id}`, type: "unused_benefit",
      title: c.period === "month" ? `Use your ${usd(c.remaining)} ${c.benefit.category} credit` : `${usd(c.remaining)} ${c.benefit.name.toLowerCase()} expiring`,
      summary: `${usd(c.remaining)} is available until ${c.period === "month" ? "month end" : "Dec 31"}.`,
      valueUsd: c.remaining, urgencyDays: c.daysLeft,
      score: c.remaining * urgencyWeight(c.daysLeft), why, evidence: c.evidence,
      cta: c.eligibleMerchants.length ? "Explore eligible merchants" : "See how to use it",
    });
  }

  for (const p of findPriceChanges(ds, memberId)) {
    const days = Math.round((Date.parse(p.nextChargeOn) - Date.parse(ds.today)) / 86_400_000);
    opps.push({
      id: `price:${p.merchant}`, type: "price_change",
      title: `${p.merchant} went up ${usd(p.newAmount - p.oldAmount)}/month`,
      summary: `Your charge rose from ${usd(p.oldAmount)} to ${usd(p.newAmount)} (${p.pct}%). That is ${usd(p.annualImpact)} more per year.`,
      valueUsd: p.annualImpact, urgencyDays: days,
      score: p.annualImpact * urgencyWeight(days),
      why: [`Last two ${p.merchant} charges: ${usd(p.oldAmount)}, then ${usd(p.newAmount)} on ${niceDate(p.changedOn)}.`, `Next charge is expected ${niceDate(p.nextChargeOn)}.`],
      evidence: p.evidence, cta: "Review subscription",
    });
  }

  for (const t of findUpcomingTrips(ds, memberId)) {
    if (t.applicable.length === 0) continue;
    opps.push({
      id: `trip:${t.fare.id}`, type: "trip_prep",
      title: `Your trip to ${t.destination}`,
      summary: `${t.applicable.length} benefits apply to your ${niceDate(t.departDate)} departure.`,
      valueUsd: TRIP_PREP_ASSUMED_VALUE_USD, urgencyDays: t.daysUntil,
      score: TRIP_PREP_ASSUMED_VALUE_USD * urgencyWeight(t.daysUntil),
      why: [`Flight to ${t.destination} bought ${niceDate(t.fare.date)} for ${usd(t.fare.amount)} on your card.`, `Departure in ${t.daysUntil} days.`],
      evidence: [t.fare.id], cta: "Review travel benefits",
    });
  }

  return opps.sort((a, b) => b.score - a.score);
}
