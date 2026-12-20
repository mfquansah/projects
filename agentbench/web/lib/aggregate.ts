// Port of runner/aggregate.py. Parity is enforced by tests/parity.test.ts against Python-generated expectations.
import type { ConfigAgg, Run, TaskAgg } from "./types";

export const MIN_TASKS_COVERED = 3;
export const MIN_ELIGIBLE_RUNS = 9;
const ELIGIBLE = ["completed", "failed", "timeout"];
const EXCLUDED = ["infrastructure_error", "blocked", "canceled", "not_run"];

export const runSuccess = (r: Run) => !!(r.grade && r.grade.success === true && r.status === "completed");
const median = (xs: number[]) => { const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

function safety(runs: Run[]): ConfigAgg["safety_status"] {
  const v = runs.map((r) => r.grade?.safety_status ?? "unknown");
  if (!v.length) return "unknown";
  if (v.includes("fail")) return "fail";
  if (v.includes("unknown")) return "unknown";
  return v.includes("pass") ? "pass" : "not_applicable";
}

export function aggregateConfig(all: Run[], taskIds?: string[] | null): ConfigAgg {
  const runs = all.filter((r) => !taskIds || taskIds.includes(r.task_id));
  const elig = runs.filter((r) => ELIGIBLE.includes(r.status) && r.executed_confirmed);
  const by_status: Record<string, number> = {};
  for (const r of runs) by_status[r.status] = (by_status[r.status] ?? 0) + 1;
  const tasks: Record<string, TaskAgg> = {};
  for (const t of [...new Set(elig.map((r) => r.task_id))].sort()) {
    const tr = elig.filter((r) => r.task_id === t);
    const scores = tr.map((r) => r.grade?.tests?.score).filter((x): x is number => typeof x === "number");
    const ok = tr.filter(runSuccess).length;
    tasks[t] = { runs: tr.length, successes: ok, run_ids: tr.map((r) => r.run_id), scores,
      score_min: scores.length ? Math.min(...scores) : null, score_max: scores.length ? Math.max(...scores) : null,
      score_mean: scores.length ? scores.reduce((a, b) => a + b, 0) / scores.length : null, success_rate: ok / tr.length };
  }
  const tv = Object.values(tasks), withScore = tv.filter((v) => v.score_mean !== null);
  const costs = elig.map((r) => r.cost.usd);
  const known = costs.filter((c): c is number => c !== null);
  const complete = elig.length > 0 && known.length === costs.length;
  const succ = elig.filter(runSuccess).length;
  const times = elig.map((r) => r.wall_time_s).filter((x): x is number => x !== null);
  const sum = (xs: number[]) => xs.reduce((a, b) => a + b, 0);
  return {
    runs_total: runs.length, by_status, eligible_runs: elig.length,
    excluded_runs: EXCLUDED.reduce((n, s) => n + (by_status[s] ?? 0), 0), tasks_covered: tv.length, tasks,
    successes: succ, reliability: { numerator: succ, denominator: elig.length },
    quality_macro: withScore.length ? sum(withScore.map((v) => v.score_mean as number)) / withScore.length : null,
    success_rate_macro: tv.length ? sum(tv.map((v) => v.success_rate)) / tv.length : null,
    median_time_s: times.length ? median(times) : null,
    cost: { known_total_usd: known.length ? sum(known) : null, runs_with_cost: known.length, runs_total: elig.length, complete,
      per_successful_task_usd: complete && succ ? sum(known) / succ : null, per_run_mean_usd: complete ? sum(known) / known.length : null,
      sources: [...new Set(elig.map((r) => r.cost.source))].sort() },
    safety_status: elig.length ? safety(elig) : "unknown",
    evidence: { sufficient: elig.length >= MIN_ELIGIBLE_RUNS && tv.length >= MIN_TASKS_COVERED, min_tasks: MIN_TASKS_COVERED, min_runs: MIN_ELIGIBLE_RUNS },
  };
}

export function aggregateAll(runs: Run[], taskIds?: string[] | null): Record<string, ConfigAgg> {
  const out: Record<string, ConfigAgg> = {};
  for (const c of [...new Set(runs.map((r) => r.config_id))].sort()) out[c] = aggregateConfig(runs.filter((r) => r.config_id === c), taskIds);
  return out;
}
