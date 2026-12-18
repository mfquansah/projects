import { rng } from "../rng";
import type { Category, Dataset, Member, Redemption, Transaction } from "../types";
import { BENEFITS } from "./benefits";

export const TODAY = "2026-12-17";

const pad = (n: number) => String(n).padStart(2, "0");
const iso = (y: number, m: number, d: number) => `${y}-${pad(m)}-${pad(d)}`;

/**
 * Builds the synthetic dataset. Deterministic: same output every call.
 * Three members, each with planted scenarios the agent should (or should not) find:
 *  - Michael: unused dining credit, StreamFlix price rise, flight purchased for January.
 *  - Jamie:   hotel credit expiring Dec 31, flight in 3 days, small CloudNotes price rise.
 *  - Adjoa:   a "quiet" control member: everything redeemed, only sub-threshold price change.
 */
export function buildDataset(): Dataset {
  const r = rng(20261217);
  const txns: Transaction[] = [];
  let seq = 0;

  const add = (
    memberId: string, date: string, merchant: string, category: Category,
    amount: number, detail?: Transaction["detail"],
  ) => {
    if (date > TODAY) return;
    txns.push({ id: `t${String(++seq).padStart(5, "0")}`, memberId, date, merchant, category, amount, detail });
  };

  /** One charge per month on a fixed day; priceFor(month) gives that month's amount. */
  const monthly = (
    memberId: string, merchant: string, category: Category, day: number,
    priceFor: (month: number) => number,
  ) => {
    for (let m = 1; m <= 12; m++) add(memberId, iso(2026, m, day), merchant, category, priceFor(m));
  };

  /** Scatter n purchases through a month across merchants. */
  const scatter = (
    memberId: string, month: number, n: number, category: Category,
    merchants: string[], min: number, max: number,
  ) => {
    for (let i = 0; i < n; i++) {
      add(memberId, iso(2026, month, r.int(1, 28)), r.pick(merchants), category, r.money(min, max));
    }
  };

  const nonParticipating = ["Taqueria Sol", "Birch Street Grill", "Mama Rosa's", "Noodle Lab", "Pier 9 Oysters"];
  const participating = ["Osteria Lune", "Harbor Table", "Kumo Ramen", "The Copper Fork", "Verde Kitchen"];
  const grocers = ["Greenfield Market", "Corner Basket", "Fresh Cart"];

  // ---------- Michael ----------
  const mi = "m_michael";
  monthly(mi, "StreamFlix", "subscriptions", 5, (m) => (m >= 12 ? 24.99 : 14.99));
  monthly(mi, "Metro Gym", "subscriptions", 1, () => 39);
  monthly(mi, "City Power & Light", "utilities", 20, () => 0 + r.money(70, 110));
  for (let m = 1; m <= 11; m++) {
    scatter(mi, m, r.int(6, 9), "dining", [...nonParticipating, ...participating], 35, 85);
    scatter(mi, m, 4, "groceries", grocers, 40, 120);
    scatter(mi, m, 3, "transport", ["RideNow"], 12, 30);
  }
  // December dining: exactly $420.00, all at non-participating restaurants.
  [[2, "Taqueria Sol", 86.4], [5, "Birch Street Grill", 62.15], [8, "Pier 9 Oysters", 118.9],
   [11, "Mama Rosa's", 74.3], [14, "Noodle Lab", 78.25]].forEach(([d, mer, amt]) =>
    add(mi, iso(2026, 12, d as number), mer as string, "dining", amt as number));
  scatter(mi, 12, 3, "groceries", grocers, 40, 120);
  add(mi, "2026-12-12", "Skyline Air", "travel", 486.2,
    { departDate: "2027-01-09", returnDate: "2027-01-14", destination: "Lisbon" });

  // ---------- Jamie ----------
  const pr = "m_priya";
  monthly(pr, "CloudNotes", "subscriptions", 9, (m) => (m >= 12 ? 12.99 : 9.99));
  monthly(pr, "Apex Fitness", "subscriptions", 2, () => 59);
  const airlines = ["Skyline Air", "Northwind Airways", "Aero Pacific"];
  const dests = ["Chicago", "Denver", "London", "Singapore", "Austin", "Toronto"];
  for (let m = 1; m <= 11; m++) {
    for (let i = 0; i < 3; i++) {
      const d = r.int(1, 24);
      add(pr, iso(2026, m, d), r.pick(airlines), "travel", r.money(220, 780),
        { departDate: iso(2026, m, d + 3), returnDate: iso(2026, m, Math.min(d + 6, 28)), destination: r.pick(dests) });
    }
    scatter(pr, m, 3, "lodging", ["Parkline Hotels", "Cedar & Stone Inns", "Orchard Suites"], 160, 340);
    scatter(pr, m, 6, "dining", [...nonParticipating, ...participating], 28, 95);
    scatter(pr, m, 4, "transport", ["RideNow", "AirportExpress"], 15, 60);
  }
  add(pr, "2026-12-03", "Aero Pacific", "travel", 1184.5,
    { departDate: "2026-12-20", returnDate: "2026-12-29", destination: "Tokyo" });
  scatter(pr, 12, 4, "dining", [...nonParticipating, ...participating], 28, 95);

  // ---------- Adjoa (quiet control) ----------
  const da = "m_dana";
  monthly(da, "StreamFlix", "subscriptions", 7, () => 14.99);
  monthly(da, "SoundWave", "subscriptions", 12, (m) => (m >= 12 ? 11.49 : 10.99)); // +4.5%: below threshold
  monthly(da, "FitPlus", "subscriptions", 3, () => 29);
  monthly(da, "City Power & Light", "utilities", 18, () => r.money(90, 140));
  for (let m = 1; m <= 12; m++) {
    scatter(da, m, 9, "groceries", grocers, 35, 130);
    scatter(da, m, m === 12 ? 2 : 4, "dining", participating, 40, 70);
    scatter(da, m, 2, "shopping", ["HomeNest", "Paper & Pine"], 25, 140);
  }

  const redeem = (benefitId: string, months: number[], amount: number): Redemption[] =>
    months.map((m) => ({ benefitId, date: iso(2026, m, 25), amount }));
  const allMonths = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  const members: Member[] = [
    {
      id: mi, name: "Michael", persona: "Frequent diner, two trips a year", cardName: "Meridian Platinum", memberSince: 2021, last4: "4021",
      benefitIds: ["dining_credit", "streaming_credit", "lounge_access", "trip_delay", "baggage_protection", "no_fx_fees"],
      redemptions: [
        ...redeem("dining_credit", [3, 6, 9], 50),
        ...redeem("streaming_credit", allMonths, 15),
      ],
    },
    {
      id: pr, name: "Jamie", persona: "Road warrior, three-plus flights a month", cardName: "Meridian Platinum", memberSince: 2019, last4: "7716",
      benefitIds: ["dining_credit", "hotel_credit", "lounge_access", "trip_delay", "baggage_protection", "no_fx_fees"],
      redemptions: [
        ...redeem("dining_credit", allMonths.slice(0, 11), 50),
        { benefitId: "hotel_credit", date: "2026-05-14", amount: 80 },
      ],
    },
    {
      id: da, name: "Adjoa", persona: "Household optimizer, no travel", cardName: "Meridian Platinum", memberSince: 2023, last4: "3058",
      benefitIds: ["dining_credit", "streaming_credit"],
      redemptions: [
        ...redeem("dining_credit", allMonths, 50),
        ...redeem("streaming_credit", allMonths, 15),
      ],
    },
  ];

  txns.sort((a, b) => a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
  return { today: TODAY, members, transactions: txns, benefits: BENEFITS };
}
