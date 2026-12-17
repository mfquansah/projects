import type { Benefit, Category, Dataset, Member, Redemption, Transaction } from "../types";

export function getMember(ds: Dataset, memberId: string): Member {
  const m = ds.members.find((x) => x.id === memberId);
  if (!m) throw new Error(`Unknown member: ${memberId}`);
  return m;
}

export interface TxnFilter {
  from?: string;
  to?: string;
  category?: Category;
  merchant?: string;
}

export function getTransactions(ds: Dataset, memberId: string, f: TxnFilter = {}): Transaction[] {
  getMember(ds, memberId);
  return ds.transactions.filter(
    (t) =>
      t.memberId === memberId &&
      (!f.from || t.date >= f.from) &&
      (!f.to || t.date <= f.to) &&
      (!f.category || t.category === f.category) &&
      (!f.merchant || t.merchant === f.merchant),
  );
}

export function getBenefits(ds: Dataset, memberId: string): Benefit[] {
  const ids = new Set(getMember(ds, memberId).benefitIds);
  return ds.benefits.filter((b) => ids.has(b.id));
}

export function getRedemptions(ds: Dataset, memberId: string, benefitId?: string): Redemption[] {
  return getMember(ds, memberId).redemptions.filter((r) => !benefitId || r.benefitId === benefitId);
}

export const monthStart = (date: string) => date.slice(0, 7) + "-01";

export function daysBetween(a: string, b: string): number {
  return Math.round((Date.parse(b) - Date.parse(a)) / 86_400_000);
}

export function endOfMonth(date: string): string {
  const [y, m] = date.split("-").map(Number);
  const d = new Date(Date.UTC(y, m, 0));
  return d.toISOString().slice(0, 10);
}

export const sum = (xs: number[]) => Math.round(xs.reduce((a, b) => a + b, 0) * 100) / 100;
