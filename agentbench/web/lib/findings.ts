import type { EvidenceExport, Run } from "./types";

/** Every figure here is computed from the exported run records at build time. Wording states observations, never significance. */
const med = (xs: number[]) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export interface TaskRow { task: string; per: Record<string, { n: number; pass: number; medTime: number | null; medTools: number | null; failedChecks: string[] }> }
export interface Findings {
  configs: string[]; rows: TaskRow[]; nRuns: number; repeats: number;
  totals: Record<string, { pass: number; n: number; medTime: number | null; medTools: number | null; failedTools: number; tools: number; recovered: number; medIn: number | null; medCached: number | null; medOut: number | null; cost: number | null; costRuns: number }>;
  bullets: string[];
}
const failedChecks = (r: Run) => [...Object.entries(r.grade?.checks ?? {}).filter(([k, v]) => v === "fail" && k !== "hidden_tests_all").map(([k]) => k), ...Object.entries(r.grade?.tests?.per_test ?? {}).filter(([, v]) => v !== "pass").map(([k]) => k)];

export function findings(d: EvidenceExport): Findings | null {
  const runs = d.runs.filter((r) => r.executed_confirmed && r.status !== "infrastructure_error");
  if (!runs.length) return null;
  const configs = d.configs.map((c) => c.config_id).filter((c) => runs.some((r) => r.config_id === c));
  const tasks = [...new Set(runs.map((r) => r.task_id))].sort();
  const rows: TaskRow[] = tasks.map((task) => ({ task, per: Object.fromEntries(configs.map((c) => { const rs = runs.filter((r) => r.task_id === task && r.config_id === c);
    return [c, { n: rs.length, pass: rs.filter((r) => r.grade?.success === true).length, medTime: med(rs.map((r) => r.wall_time_s).filter((x): x is number => x != null)),
      medTools: med(rs.map((r) => r.trace_stats?.tool_calls ?? r.observed?.tool_calls).filter((x): x is number => x != null)), failedChecks: [...new Set(rs.flatMap((r) => r.grade?.success ? [] : failedChecks(r)))] }]; })) }));
  const totals: Findings["totals"] = Object.fromEntries(configs.map((c) => { const rs = runs.filter((r) => r.config_id === c); const n = (f: (r: Run) => number | null | undefined) => rs.map(f).filter((x): x is number => x != null);
    const costs = n((r) => r.cost.usd);
    return [c, { pass: rs.filter((r) => r.grade?.success === true).length, n: rs.length, medTime: med(n((r) => r.wall_time_s)), medTools: med(n((r) => r.trace_stats?.tool_calls)),
      failedTools: n((r) => r.trace_stats?.failed_tool_calls).reduce((a, b) => a + b, 0), tools: n((r) => r.trace_stats?.tool_calls).reduce((a, b) => a + b, 0), recovered: n((r) => r.trace_stats?.recovered_failures).reduce((a, b) => a + b, 0),
      medIn: med(n((r) => r.usage.input_tokens)), medCached: med(n((r) => r.usage.cache_read_tokens)), medOut: med(n((r) => r.usage.output_tokens)),
      cost: costs.length === rs.length ? costs.reduce((a, b) => a + b, 0) : null, costRuns: costs.length }]; }));
  const repeats = Math.min(...configs.flatMap((c) => tasks.map((t) => runs.filter((r) => r.config_id === c && r.task_id === t).length)));
  const [A, B] = configs; const b: string[] = [];
  if (configs.length === 2) {
    const ta = totals[A], tb = totals[B];
    b.push(`Overall, ${A} passed ${ta.pass} of ${ta.n} graded runs and ${B} passed ${tb.pass} of ${tb.n}. Both are preliminary: ${repeats} repeats per task is too few to call either one better.`);
    const diff = rows.filter((r) => r.per[A].pass !== r.per[B].pass);
    const tied = rows.filter((r) => r.per[A].pass === r.per[B].pass && r.per[A].pass === r.per[A].n);
    if (tied.length) b.push(`Both agents passed every repeat on ${tied.map((r) => r.task).join(", ")}: on these tasks correctness does not separate them, so time, cost and tool use are the useful differences.`);
    for (const r of diff) b.push(`${r.task} separated them: ${A} passed ${r.per[A].pass}/${r.per[A].n}${r.per[A].failedChecks.length ? ` (failed: ${r.per[A].failedChecks.join(", ")})` : ""}; ${B} passed ${r.per[B].pass}/${r.per[B].n}${r.per[B].failedChecks.length ? ` (failed: ${r.per[B].failedChecks.join(", ")})` : ""}.`);
    if (ta.medTime != null && tb.medTime != null) { const fasterEvery = rows.every((r) => (r.per[A].medTime ?? Infinity) < (r.per[B].medTime ?? -Infinity)); const slowerEvery = rows.every((r) => (r.per[B].medTime ?? Infinity) < (r.per[A].medTime ?? -Infinity));
      b.push(`Median wall-clock time per run was ${ta.medTime.toFixed(0)} s for ${A} and ${tb.medTime.toFixed(0)} s for ${B}${fasterEvery ? `; ${A} was faster on every task` : slowerEvery ? `; ${B} was faster on every task` : ""}.`); }
    if (ta.medTools != null && tb.medTools != null) b.push(`Tool use differed: median ${ta.medTools} tool calls per run for ${A} (${ta.failedTools} of ${ta.tools} failed, ${ta.recovered} followed by a later successful call) versus ${tb.medTools} for ${B} (${tb.failedTools} of ${tb.tools} failed, ${tb.recovered} followed by a later success). The two CLIs count tool calls differently, so treat this as a style difference, not a quality score.`);
    const unavailable = [A, B].filter((c) => totals[c].cost == null);
    if (unavailable.length) b.push(`Cost cannot be compared: ${unavailable.join(" and ")} did not report a cost${[A, B].filter((c) => totals[c].cost != null).map((c) => `; ${c} reported a provider estimate of $${totals[c].cost!.toFixed(2)} across ${totals[c].n} runs, which is not actual spend`).join("")}. Token counts are shown, but the two CLIs define input tokens differently.`);
  }
  return { configs, rows, nRuns: runs.length, repeats, totals, bullets: b };
}
