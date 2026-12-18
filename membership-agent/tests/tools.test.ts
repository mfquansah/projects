import { describe, expect, it } from "vitest";
import { buildDataset } from "../src/lib/data/generate";
import { checkEligibility, findPriceChanges, findUnusedCredits, findUpcomingTrips } from "../src/lib/tools/detect";
import { rankOpportunities } from "../src/lib/tools/opportunities";
import { getTransactions, sum } from "../src/lib/tools/query";

const ds = buildDataset();

describe("synthetic data", () => {
  it("is deterministic", () => {
    expect(buildDataset()).toEqual(ds);
  });
  it("has no future-dated transactions", () => {
    expect(ds.transactions.every((t) => t.date <= ds.today)).toBe(true);
  });
  it("Michael spent exactly $420 on dining in December", () => {
    const dec = getTransactions(ds, "m_michael", { category: "dining", from: "2026-12-01", to: "2026-12-31" });
    expect(sum(dec.map((t) => t.amount))).toBe(420);
  });
});

describe("Michael", () => {
  it("has an unused $50 dining credit with $420 of dining spend", () => {
    const c = findUnusedCredits(ds, "m_michael").find((x) => x.benefit.id === "dining_credit")!;
    expect(c.remaining).toBe(50);
    expect(c.spendInCategory).toBe(420);
    expect(c.daysLeft).toBe(14);
  });
  it("sees the StreamFlix increase 14.99 -> 24.99", () => {
    const p = findPriceChanges(ds, "m_michael");
    expect(p).toHaveLength(1);
    expect(p[0]).toMatchObject({ merchant: "StreamFlix", oldAmount: 14.99, newAmount: 24.99, annualImpact: 120 });
  });
  it("finds the Lisbon trip with benefits that apply", () => {
    const [trip] = findUpcomingTrips(ds, "m_michael");
    expect(trip.destination).toBe("Lisbon");
    expect(trip.applicable.map((a) => a.benefit.id)).toEqual(
      expect.arrayContaining(["lounge_access", "trip_delay", "baggage_protection", "no_fx_fees"]),
    );
  });
  it("ranks all three opportunity types, each with evidence", () => {
    const opps = rankOpportunities(ds, "m_michael");
    expect(opps.map((o) => o.type).sort()).toEqual(["price_change", "trip_prep", "unused_benefit"]);
    opps.forEach((o) => { expect(o.why.length).toBeGreaterThan(0); expect(o.evidence.length).toBeGreaterThan(0); });
    expect(opps[0].score).toBeGreaterThanOrEqual(opps[1].score);
  });
});

describe("Jamie", () => {
  it("has $120 of hotel credit expiring in 14 days", () => {
    const c = findUnusedCredits(ds, "m_priya").find((x) => x.benefit.id === "hotel_credit")!;
    expect(c.remaining).toBe(120);
    expect(c.daysLeft).toBe(14);
  });
  it("departs for Tokyo in 3 days", () => {
    const trips = findUpcomingTrips(ds, "m_priya");
    expect(trips).toHaveLength(1);
    expect(trips[0]).toMatchObject({ destination: "Tokyo", daysUntil: 3 });
  });
});

describe("Adjoa (quiet control)", () => {
  it("gets no opportunities: nothing is unused and the only price change is under threshold", () => {
    expect(rankOpportunities(ds, "m_dana")).toEqual([]);
  });
  it("is not flagged for SoundWave's 4.5% increase", () => {
    expect(findPriceChanges(ds, "m_dana")).toEqual([]);
    expect(findPriceChanges(ds, "m_dana", 4)).toHaveLength(1);
  });
  it("is not eligible for a benefit not on her card", () => {
    expect(checkEligibility(ds, "m_dana", "lounge_access").eligible).toBe(false);
  });
});
