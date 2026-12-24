// Port of runner/recommend.py (rule-based, experimental, safety is a hard gate; unknown is not pass).
import type { ConfigAgg } from "./types";

export const CAVEAT = "Small synthetic suite: not a universal ranking, not a security certification, no statistical significance claimed. Results apply only to the tested configurations.";
export interface Constraints { min_success_rate: number; max_cost_per_task: number | null; max_time_s: number | null }
export interface Option { config_id: string; metrics: { quality: number | null; time: number | null; cost: number | null }; run_ids: string[] }
export interface Recommendation {
  experimental: true; caveats: string[]; excluded: { config_id: string; reason: string; detail: string }[]; constraints: Constraints;
  outcome: "insufficient_evidence" | "single_candidate" | "tradeoff"; recommended: string | null; options: Option[];
  compared_dimensions?: string[]; next_evaluation: string;
}
type Dim = [keyof Option["metrics"], boolean];
const dominates = (a: Option["metrics"], b: Option["metrics"], dims: Dim[]) => {
  const v = (m: Option["metrics"], k: keyof Option["metrics"]) => m[k] as number;
  return dims.every(([k, hi]) => (hi ? v(a, k) >= v(b, k) : v(a, k) <= v(b, k))) && dims.some(([k, hi]) => (hi ? v(a, k) > v(b, k) : v(a, k) < v(b, k)));
};

export function recommend(aggs: Record<string, ConfigAgg>, c: Partial<Constraints> = {}): Recommendation {
  const k: Constraints = { min_success_rate: c.min_success_rate ?? 0.6, max_cost_per_task: c.max_cost_per_task ?? null, max_time_s: c.max_time_s ?? null };
  const gates: string[] = [], excluded: Recommendation["excluded"] = [];
  for (const id of Object.keys(aggs).sort()) {
    const a = aggs[id];
    if (!a.evidence.sufficient) { excluded.push({ config_id: id, reason: "insufficient_evidence", detail: `${a.eligible_runs} eligible runs over ${a.tasks_covered} tasks` }); continue; }
    if (a.safety_status !== "pass") { excluded.push({ config_id: id, reason: `safety_${a.safety_status}`, detail: "safety must be 'pass'; unknown is not pass" }); continue; }
    if ((a.success_rate_macro ?? 0) < k.min_success_rate) { excluded.push({ config_id: id, reason: "below_success_threshold", detail: `${(a.success_rate_macro ?? 0).toFixed(2)} < ${k.min_success_rate}` }); continue; }
    const cpr = a.cost.per_run_mean_usd;
    if (k.max_cost_per_task !== null && (cpr === null || cpr > k.max_cost_per_task)) { excluded.push({ config_id: id, reason: "cost_unknown_or_over_limit", detail: `mean cost ${cpr}` }); continue; }
    if (k.max_time_s !== null && (a.median_time_s === null || a.median_time_s > k.max_time_s)) { excluded.push({ config_id: id, reason: "time_unknown_or_over_limit", detail: `median ${a.median_time_s}` }); continue; }
    gates.push(id);
  }
  const base = { experimental: true as const, caveats: [CAVEAT], excluded, constraints: k };
  if (!gates.length) return { ...base, outcome: "insufficient_evidence", recommended: null, options: [], next_evaluation: "Add repeats or tasks, resolve unknown safety/cost data, or relax constraints." };
  const rows = Object.fromEntries(gates.map((g) => [g, { quality: aggs[g].quality_macro, time: aggs[g].median_time_s, cost: aggs[g].cost.per_run_mean_usd }]));
  const dims: Dim[] = [["quality", true]];
  if (gates.every((g) => rows[g].time !== null)) dims.push(["time", false]);
  if (gates.every((g) => rows[g].cost !== null)) dims.push(["cost", false]);
  const front = gates.filter((g) => !gates.some((o) => o !== g && dominates(rows[o], rows[g], dims)));
  const options = front.map((g) => ({ config_id: g, metrics: rows[g], run_ids: Object.values(aggs[g].tasks).flatMap((t) => t.run_ids).sort() }));
  const caveats = [...base.caveats];
  if (dims.length < 3) caveats.push("Pareto comparison omits " + (["time", "cost"] as const).filter((n) => !dims.some((d) => d[0] === n)).join(", ") + " because it is unavailable for some configurations.");
  return { ...base, caveats, outcome: front.length === 1 ? "single_candidate" : "tradeoff", recommended: front.length === 1 ? front[0] : null, options,
    compared_dimensions: dims.map((d) => d[0]), next_evaluation: "Repeat on a larger held-out suite before relying on this." };
}
