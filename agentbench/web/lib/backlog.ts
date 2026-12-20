// Illustrative prioritization policy (not any organization's policy). Documented 1–5 scales.
export interface Item { id: string; title: string; impact: number; reach: number; urgency: number; effort: number; override?: { score: number; reason: string }; highRisk: boolean; estimatedBeneficiaries: number }
export const WEIGHTS = { impact: 0.35, reach: 0.25, urgency: 0.25, ease: 0.15 };
export const score = (i: Pick<Item, "impact" | "reach" | "urgency" | "effort">) =>
  Math.round((WEIGHTS.impact * i.impact + WEIGHTS.reach * i.reach + WEIGHTS.urgency * i.urgency + WEIGHTS.ease * (6 - i.effort)) * 100) / 100;
export const effective = (i: Item) => (i.override ? i.override.score : score(i));
/** High-risk (e.g. compliance) items bypass the numeric queue; then by effective score, then title for stability. */
export const sortItems = (items: Item[]) => [...items].sort((a, b) => Number(b.highRisk) - Number(a.highRisk) || effective(b) - effective(a) || a.title.localeCompare(b.title));
