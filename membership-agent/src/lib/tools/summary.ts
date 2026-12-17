import type { Benefit, Category, Dataset } from "../types";
import { endOfMonth, getBenefits, getRedemptions, getTransactions, monthStart, sum } from "./query";

export function monthSpendByCategory(ds: Dataset, memberId: string): { category: Category; total: number }[] {
  const txns = getTransactions(ds, memberId, { from: monthStart(ds.today), to: ds.today });
  const by = new Map<Category, number>();
  txns.forEach((t) => by.set(t.category, (by.get(t.category) ?? 0) + t.amount));
  return [...by.entries()]
    .map(([category, total]) => ({ category, total: Math.round(total * 100) / 100 }))
    .sort((a, b) => b.total - a.total);
}

export interface CreditStatus { benefit: Benefit; used: number; value: number; period: "month" | "year" }

export function creditStatus(ds: Dataset, memberId: string): CreditStatus[] {
  const out: CreditStatus[] = [];
  for (const b of getBenefits(ds, memberId)) {
    if (!b.value) continue;
    const [from, to, period] =
      b.kind === "monthly_credit"
        ? [monthStart(ds.today), endOfMonth(ds.today), "month" as const]
        : [`${ds.today.slice(0, 4)}-01-01`, `${ds.today.slice(0, 4)}-12-31`, "year" as const];
    const used = sum(getRedemptions(ds, memberId, b.id).filter((r) => r.date >= from && r.date <= to).map((r) => r.amount));
    out.push({ benefit: b, used, value: b.value, period });
  }
  return out;
}
