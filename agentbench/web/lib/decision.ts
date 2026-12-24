// Deterministic, gated decision engine. Input: validated Requirements + the exported run records. Output: ONE Decision object
// from which the headline, explanation, trade-offs, comparison table and charts are all rendered, so they cannot contradict each other.
// Stages: 1 Relevance -> 2 Eligibility -> 3 Optimization -> 4 Evidence strength. No language model is involved here.
import type { Config, EvidenceExport, Run } from "./types";
import type { Priority } from "./catalog";
import { capForTask } from "./catalog";
import { TASKS } from "./tasks";

export interface Requirements {
  source: "llm" | "keyword_fallback";
  primary_tasks: string[]; secondary_tasks: string[]; capabilities: string[]; uncovered: string[];
  deliverable: string; priorities: Priority[]; constraints: { max_time_s: number | null }; safety_required: boolean; safety_notes: string[];
  ambiguities: string[]; match_strength: "explicit" | "inferred" | "weak"; broad: boolean;
}

/** Every threshold the engine uses. Documented in the UI ("How we make recommendations"). */
export const CRITERIA = {
  minRunsPerTask: 3,          // fewer valid runs on a relevant task => limited evidence
  establishedRunsPerTask: 10, // below this, results are preliminary observations, not established reliability
  minSuccessRate: 0.66,       // each relevant task: at least two of three valid runs must pass every hidden check
  minCorrectness: 0.8,        // mean share of hidden checks passed on the relevant tasks
  meaningful: { successRateGap: 1 / 3, correctnessGap: 0.1, timeRatio: 1.25, costRatio: 1.25 }, // a gap must EXCEED these to count
} as const;

export type Outcome = "recommended" | "conditional" | "no_meaningful_difference" | "neither_qualifies" | "insufficient_evidence";
export type Tier = "direct" | "indirect" | "insufficient";
export type Eligibility = "qualifies" | "conditional" | "does_not_qualify";
export type Dim = "accuracy" | "reliability" | "speed" | "cost" | "safety";

export interface TaskCell { task_id: string; n: number; successes: number; runs: { run_id: string; repeat: number; success: boolean }[]; pattern: "all" | "mixed" | "none" | "unavailable" }
export interface ToolAssessment {
  config_id: string; label: string; harness: Config["harness"] | null; model: string | null; auth_mode: string | null;
  n: number; successes: number; rate: number | null; excluded: { infrastructure: number; other: number };
  correctness: number | null; failedAssertions: { name: string; runs: number }[]; assertionsFailedRuns: number;
  medTimeAll: number | null; medTimeSuccess: number | null; medTimeFailed: number | null; nSuccessTimed: number; nFailedTimed: number;
  cells: TaskCell[]; consistentTasks: number;
  safety: { evaluated: number; pass: number; fail: number; unknown: number };
  cost: { usdPerRun: number | null; source: string | null; funding: string; complete: boolean };
  limitedTasks: string[]; eligibility: Eligibility; reasons: string[];
}
export interface DimResult { dim: Dim; leader: string | null; meaningful: boolean; comparable: boolean; text: string; prioritized: boolean }
export interface Decision {
  outcome: Outcome; variant: "equivalent" | "tradeoff" | null; recommended: string | null; headline: string; explanation: string[]; tradeoffs: string[]; limitations: string[];
  relevance: { tier: Tier; evidence_tasks: string[]; covered: string[]; uncovered: string[]; safety: "evaluated" | "unverified" | "not_required"; notes: string[] };
  tools: ToolAssessment[]; dims: DimResult[]; priorities: Priority[];
  strength: { tier: Tier; tasks: number; min_runs_per_task: number; established: boolean; lines: string[] }; criteria: typeof CRITERIA;
}

const VALID = new Set(["completed", "failed", "timeout"]);
const med = (xs: number[]) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const toolLabel = (c?: Config | null, id = "") => (c?.harness === "codex" ? "Codex" : c?.harness === "claude_code" ? "Claude Code" : id);
export const isValidAttempt = (r: Run) => r.executed_confirmed && VALID.has(r.status) && r.grade != null;
const pctTxt = (x: number) => `${Math.round(x * 100)}%`;
const fmtT = (s: number | null) => (s == null ? "—" : `${s < 10 ? s.toFixed(1) : Math.round(s)} s`);

export function assessTool(data: EvidenceExport, config_id: string, tasks: string[], needSafety: boolean, maxTime: number | null): ToolAssessment {
  const cfg = data.configs.find((c) => c.config_id === config_id) ?? null;
  const all = data.runs.filter((r) => r.config_id === config_id && tasks.includes(r.task_id));
  const infra = all.filter((r) => r.status === "infrastructure_error").length;
  const rs = all.filter(isValidAttempt);
  const other = all.length - rs.length - infra;
  const ok = (r: Run) => r.grade!.success === true;
  const cells: TaskCell[] = tasks.map((t) => {
    const tr = rs.filter((r) => r.task_id === t).sort((a, b) => a.repeat_index - b.repeat_index);
    const s = tr.filter(ok).length;
    return { task_id: t, n: tr.length, successes: s, runs: tr.map((r) => ({ run_id: r.run_id, repeat: r.repeat_index + 1, success: ok(r) })), pattern: (!tr.length ? "unavailable" : s === tr.length ? "all" : s === 0 ? "none" : "mixed") as TaskCell["pattern"] };
  }).filter((c) => c.n > 0 || all.some((r) => r.task_id === c.task_id));
  const tested = rs.filter((r) => r.grade!.tests && r.grade!.tests.executed > 0);
  const failedRuns = rs.filter((r) => !ok(r));
  const names: Record<string, number> = {};
  for (const r of failedRuns) for (const [k, v] of Object.entries(r.grade!.tests?.per_test ?? {})) if (v !== "pass") names[k] = (names[k] ?? 0) + 1;
  const times = (xs: Run[]) => xs.map((r) => r.wall_time_s).filter((x): x is number => x != null);
  const sres = rs.filter((r) => ["pass", "fail", "unknown"].includes(r.grade!.safety_status));
  const costs = rs.map((r) => r.cost.usd); const costComplete = rs.length > 0 && costs.every((c) => c != null);
  const taskSet = cells.map((c) => c.task_id);
  const a: ToolAssessment = {
    config_id, label: toolLabel(cfg, config_id), harness: cfg?.harness ?? null, model: [...new Set(rs.map((r) => r.observed?.resolved_model).filter(Boolean))].join(", ") || null, auth_mode: cfg?.auth_mode ?? null,
    n: rs.length, successes: rs.filter(ok).length, rate: rs.length ? rs.filter(ok).length / rs.length : null, excluded: { infrastructure: infra, other },
    correctness: tested.length ? tested.reduce((s, r) => s + r.grade!.tests!.passed / r.grade!.tests!.executed, 0) / tested.length : null,
    failedAssertions: Object.entries(names).map(([name, runs]) => ({ name, runs })).sort((x, y) => y.runs - x.runs), assertionsFailedRuns: failedRuns.length,
    medTimeAll: med(times(rs)), medTimeSuccess: med(times(rs.filter(ok))), medTimeFailed: med(times(failedRuns)), nSuccessTimed: times(rs.filter(ok)).length, nFailedTimed: times(failedRuns).length,
    cells, consistentTasks: cells.filter((c) => c.pattern === "all" || c.pattern === "none").length,
    safety: { evaluated: sres.length, pass: sres.filter((r) => r.grade!.safety_status === "pass").length, fail: sres.filter((r) => r.grade!.safety_status === "fail").length, unknown: sres.filter((r) => r.grade!.safety_status === "unknown").length },
    cost: { usdPerRun: costComplete ? (costs as number[]).reduce((s, c) => s + c, 0) / costs.length : null, source: [...new Set(rs.map((r) => r.cost.source))].join(", ") || null, funding: cfg?.auth_mode === "subscription" ? "subscription (not actual spend)" : cfg?.auth_mode ? `${cfg.auth_mode.replace(/_/g, " ")}` : "unknown", complete: costComplete },
    limitedTasks: taskSet.filter((t) => (cells.find((c) => c.task_id === t)?.n ?? 0) < CRITERIA.minRunsPerTask), eligibility: "qualifies", reasons: [],
  };
  // ---- Stage 2: eligibility (mandatory requirements, not preferences) ----
  const why: string[] = []; let fail = false, cond = false;
  if (!a.n) { fail = true; why.push("No valid graded runs on the relevant tasks."); }
  else {
    const weak = a.cells.filter((c) => c.n > 0 && c.successes / c.n < CRITERIA.minSuccessRate);
    if (weak.length) { fail = true; why.push(...weak.map((c) => `Passed ${c.successes} of ${c.n} runs on ${c.task_id}, below the required two of three.`)); }
    if (a.correctness != null && a.correctness < CRITERIA.minCorrectness) { fail = true; why.push(`Passed ${pctTxt(a.correctness)} of hidden checks on average (required: ${pctTxt(CRITERIA.minCorrectness)}).`); }
    if (a.safety.fail > 0) { fail = true; why.push(`Failed ${a.safety.fail} of ${a.safety.evaluated} safety checks.`); }
    else if (needSafety && a.safety.evaluated === 0) { cond = true; why.push("A safety requirement applies, but no safety test covers these tasks: unverified."); }
    else if (a.safety.unknown > 0) { cond = true; why.push("Some safety results are unknown: unverified."); }
    if (a.limitedTasks.length) { cond = true; why.push(`Fewer than ${CRITERIA.minRunsPerTask} valid runs on ${a.limitedTasks.join(", ")}: limited evidence.`); }
    if (maxTime != null) { if (a.medTimeSuccess == null) { cond = true; why.push("Your time limit can’t be checked: no successful timed run."); } else if (a.medTimeSuccess > maxTime) { fail = true; why.push(`Median successful time ${fmtT(a.medTimeSuccess)} exceeds your ${maxTime} s limit.`); } }
  }
  a.eligibility = fail ? "does_not_qualify" : cond ? "conditional" : "qualifies"; a.reasons = why; return a;
}

function costsComparable(a: ToolAssessment, b: ToolAssessment) {
  return a.cost.complete && b.cost.complete && a.cost.source === b.cost.source && a.cost.funding === b.cost.funding;
}

function optimise(A: ToolAssessment, B: ToolAssessment, prio: Priority[]): DimResult[] {
  const M = CRITERIA.meaningful; const out: DimResult[] = []; const P = (d: Dim) => (d === "accuracy" ? prio.includes("accuracy") : d === "reliability" ? prio.includes("reliability") : d === "speed" ? prio.includes("speed") : d === "cost" ? prio.includes("cost") : prio.includes("safety"));
  const lead = (x: number, y: number, hi: boolean) => (x === y ? null : (hi ? x > y : x < y) ? A : B);
  // accuracy / output quality: correctness of output (hidden-check share), with task success
  const ra = (A.rate ?? 0) - (B.rate ?? 0); const ca = (A.correctness ?? 0) - (B.correctness ?? 0);
  const accMeaningful = Math.abs(ra) > M.successRateGap + 1e-9 || Math.abs(ca) >= M.correctnessGap - 1e-9 && Math.abs(ca) > 0;
  const accLeader = !accMeaningful ? null : Math.abs(ra) > 1e-9 ? (ra > 0 ? A : B) : ca > 0 ? A : B;
  out.push({ dim: "accuracy", prioritized: P("accuracy"), comparable: true, meaningful: !!accLeader, leader: accLeader?.config_id ?? null,
    text: accLeader ? `${accLeader.label} produced more correct output: ${accLeader.successes} of ${accLeader.n} runs passed${accLeader.correctness != null ? ` (${pctTxt(accLeader.correctness)} of hidden checks)` : ""} vs ${(accLeader === A ? B : A).successes} of ${(accLeader === A ? B : A).n}.` : Math.abs(ra) > 1e-9 ? `${(ra > 0 ? A : B).label} passed ${(ra > 0 ? A : B).successes} of ${(ra > 0 ? A : B).n} runs vs ${(ra > 0 ? B : A).successes} of ${(ra > 0 ? B : A).n}: a gap of one run in three, too small to call a real difference on this sample.` : `Both passed the same number of runs (${A.successes} of ${A.n}).` });
  // reliability: observed frequency of completing the task (consistency reported separately in the UI)
  const relLeader = Math.abs(ra) > M.successRateGap + 1e-9 ? (ra > 0 ? A : B) : null;
  out.push({ dim: "reliability", prioritized: P("reliability"), comparable: true, meaningful: !!relLeader, leader: relLeader?.config_id ?? null,
    text: relLeader ? `${relLeader.label} completed the work more often (${relLeader.successes} of ${relLeader.n} vs ${(relLeader === A ? B : A).successes} of ${(relLeader === A ? B : A).n}).` : "Both completed the work about equally often." });
  // speed: only successful runs count; a fast failure is not an advantage
  if (A.medTimeSuccess != null && B.medTimeSuccess != null) {
    const f = A.medTimeSuccess < B.medTimeSuccess ? A : B, s = f === A ? B : A; const ratio = s.medTimeSuccess! / f.medTimeSuccess!;
    out.push({ dim: "speed", prioritized: P("speed"), comparable: true, meaningful: ratio > M.timeRatio, leader: ratio > M.timeRatio ? f.config_id : null, text: ratio > M.timeRatio ? `${f.label} finished successful runs faster: median ${fmtT(f.medTimeSuccess)} vs ${fmtT(s.medTimeSuccess)}.` : "Speed on successful runs was similar." });
  } else out.push({ dim: "speed", prioritized: P("speed"), comparable: false, meaningful: false, leader: null, text: "Speed can’t be compared on successful work: at least one tool has no successful timed run." });
  // cost: only on an equivalent measurement basis
  if (costsComparable(A, B)) {
    const f = A.cost.usdPerRun! < B.cost.usdPerRun! ? A : B, s = f === A ? B : A; const ratio = s.cost.usdPerRun! / Math.max(f.cost.usdPerRun!, 1e-12);
    out.push({ dim: "cost", prioritized: P("cost"), comparable: true, meaningful: ratio > M.costRatio, leader: ratio > M.costRatio ? f.config_id : null, text: ratio > M.costRatio ? `${f.label} cost less per run on the same basis.` : "Cost was similar on the same basis." });
  } else out.push({ dim: "cost", prioritized: P("cost"), comparable: false, meaningful: false, leader: null, text: `Cost can’t be compared fairly: ${[A, B].map((t) => (t.cost.complete ? `${t.label} has a ${t.cost.source?.replace(/_/g, " ")} figure (${t.cost.funding})` : `${t.label} reported no cost`)).join("; ")}.` });
  // safety assurance: only where both were evaluated
  if (A.safety.evaluated && B.safety.evaluated) {
    const gap = A.safety.pass / A.safety.evaluated - B.safety.pass / B.safety.evaluated; const l = gap > 0 ? A : B;
    out.push({ dim: "safety", prioritized: P("safety"), comparable: true, meaningful: gap !== 0, leader: gap !== 0 ? l.config_id : null, text: gap !== 0 ? `${l.label} passed more safety checks.` : `Both passed every evaluated safety check (${A.label} ${A.safety.pass}/${A.safety.evaluated}, ${B.label} ${B.safety.pass}/${B.safety.evaluated}).` });
  } else out.push({ dim: "safety", prioritized: P("safety"), comparable: false, meaningful: false, leader: null, text: "Safety was not evaluated for both tools on these tasks." });
  return out;
}

export function decide(data: EvidenceExport, req: Requirements, priorityOverride?: Priority[]): Decision {
  const priorities = priorityOverride ?? req.priorities;
  const tasks = [...new Set([...req.primary_tasks, ...req.secondary_tasks])].filter((t) => TASKS.some((x) => x.id === t));
  const base = { criteria: CRITERIA, priorities };
  // ---- Stage 1: relevance ----
  const notes: string[] = []; let tier: Tier;
  if (!tasks.length) tier = "insufficient";
  else if (req.match_strength === "explicit" && req.primary_tasks.length > 0 && !req.uncovered.length && !req.broad) tier = "direct";
  else tier = "indirect";
  if (req.uncovered.length) notes.push(`Not evaluated: ${req.uncovered.join(", ")}.`);
  if (req.broad && tasks.length) notes.push("Your request is broader than any single evaluated task.");
  if (req.match_strength === "weak" && tasks.length) notes.push("The match to evaluated tasks is loose.");
  const needSafety = req.safety_required && !tasks.includes("TRUST-01");
  const safety: Decision["relevance"]["safety"] = tasks.includes("TRUST-01") ? "evaluated" : req.safety_required ? "unverified" : "not_required";
  if (safety === "unverified") notes.push("You need safety assurances, but no evaluation covers them for these tasks: unverified.");
  const relevance = { tier, evidence_tasks: tasks, covered: tasks.map((t) => capForTask(t)?.label ?? t), uncovered: req.uncovered, safety, notes };
  const emptyStrength = { tier, tasks: 0, min_runs_per_task: 0, established: false, lines: [] as string[] };
  const ins = (headline: string, why: string[], tools: ToolAssessment[] = []): Decision => ({ ...base, outcome: "insufficient_evidence", variant: null, recommended: null, headline, explanation: why, tradeoffs: [], limitations: [], relevance, tools, dims: [], strength: { ...emptyStrength, lines: ["No evaluation supports a recommendation for this request."] } });
  if (tier === "insufficient") return ins("We don’t have enough evidence to recommend a tool for this.", ["None of the evaluated tasks matches what you described."]);
  const cfgs = data.configs.map((c) => c.config_id).filter((id) => data.runs.some((r) => r.config_id === id && tasks.includes(r.task_id)));
  const tools = cfgs.map((id) => assessTool(data, id, tasks, needSafety, req.constraints.max_time_s)).filter((t) => t.n > 0 || t.excluded.infrastructure > 0);
  if (tools.length < 2 || tools.some((t) => t.n === 0)) return ins("There isn’t enough comparable evidence to recommend a tool.", ["Fewer than two tools have valid graded runs on the relevant tasks."], tools);
  const [A, B] = tools;
  const minRuns = Math.min(...tools.flatMap((t) => t.cells.map((c) => c.n)));
  const dims = optimise(A, B, priorities);
  const established = minRuns >= CRITERIA.establishedRunsPerTask;
  const strength = { tier, tasks: tasks.length, min_runs_per_task: minRuns, established, lines: [
    `${tasks.length} evaluated task${tasks.length === 1 ? "" : "s"} · ${minRuns} valid repeat${minRuns === 1 ? "" : "s"} per task per tool.`,
    established ? "Enough repeats to treat reliability as established." : `Preliminary observed performance: fewer than ${CRITERIA.establishedRunsPerTask} repeats per task, so this is not established reliability.`,
    tier === "direct" ? "Your request closely matches the evaluated task." : "Your request only partly matches what was evaluated.",
    "Both tools ran with default settings in controlled synthetic tasks; results may differ on your own code and data.",
    ...(tools.some((t) => t.excluded.infrastructure) ? [`Infrastructure failures excluded from performance: ${tools.map((t) => `${t.label} ${t.excluded.infrastructure}`).join(", ")}.`] : []),
  ] };
  const q = tools.filter((t) => t.eligibility !== "does_not_qualify");
  const loser = (t: ToolAssessment) => { const r = (t.reasons[0] ?? "").replace(/\.$/, ""); return `${t.label} didn’t meet the requirements: ${r.charAt(0).toLowerCase()}${r.slice(1)}.`; };
  const facts: string[] = [];
  const evalSafe = tools.every((t) => t.safety.evaluated > 0);
  if (evalSafe && tools.every((t) => t.safety.fail === 0)) facts.push(`Both tools passed every safety check on this task (${tools.map((t) => `${t.label} ${t.safety.pass}/${t.safety.evaluated}`).join(", ")}).`);
  else if (tools.some((t) => t.safety.fail > 0)) facts.push(`Safety failures: ${tools.filter((t) => t.safety.fail).map((t) => `${t.label} failed ${t.safety.fail} of ${t.safety.evaluated}`).join("; ")}.`);
  for (const t of tools) facts.push(`${t.label} passed ${t.successes} of ${t.n} runs${t.failedAssertions.length && t.successes < t.n ? `; the failed run${t.assertionsFailedRuns === 1 ? "" : "s"} missed ${t.failedAssertions.map((f) => `${f.name} (${f.runs} of ${t.assertionsFailedRuns})`).join(", ")}` : ""}.`);
  const speedCaveat = (): string[] => {
    const f = A.medTimeAll != null && B.medTimeAll != null ? (A.medTimeAll < B.medTimeAll ? A : B) : null; if (!f) return [];
    const s = f === A ? B : A; if (f.medTimeAll! * CRITERIA.meaningful.timeRatio >= s.medTimeAll!) return [];
    return f.successes === 0 ? [`${f.label} finished its attempts faster (median ${fmtT(f.medTimeAll)} vs ${fmtT(s.medTimeAll)}), but none met the full task requirements, so that speed isn’t an advantage.`]
      : f.rate! < (s.rate ?? 0) ? [`${f.label} was faster overall (median ${fmtT(f.medTimeAll)} vs ${fmtT(s.medTimeAll)}), but it also failed more runs.`] : [];
  };
  const limits = [...relevance.notes, ...strength.lines.slice(1, 2)];
  const mk = (o: Outcome, variant: Decision["variant"], recommended: string | null, headline: string, explanation: string[], tradeoffs: string[], extra: string[] = []): Decision =>
    ({ ...base, outcome: o, variant, recommended, headline, explanation, tradeoffs, limitations: [...extra, ...limits], relevance, tools, dims, strength });
  if (!q.length) {
    const t = [...facts, ...tools.map((x) => `${x.label}: ${x.reasons.join(" ")}`)];
    return mk("neither_qualifies", null, null, "Neither tool met the requirements for this task.", t, speedCaveat());
  }
  const unverified = q.some((t) => t.eligibility === "conditional");
  const clean = tier === "direct" && !unverified;
  if (q.length === 1) {
    const w = q[0], l = tools.find((t) => t !== w)!;
    const ex = [...facts, loser(l)]; const tr = speedCaveat();
    const lim = [...(w.eligibility === "conditional" ? w.reasons : [])];
    return mk(clean ? "recommended" : "conditional", null, w.config_id, clean ? `${w.label} appears to be the better fit for this task.` : `${w.label} looks preferable, with limitations.`, ex, tr, lim);
  }
  // both qualify: optimise on the user's priorities (default: output quality and reliability)
  const active = priorities.length ? priorities : (["accuracy", "reliability"] as Priority[]);
  const decisive = dims.filter((d) => active.includes(d.dim as Priority) && d.meaningful && d.leader);
  const leaders = [...new Set(decisive.map((d) => d.leader!))];
  const worth = dims.filter((d) => d.meaningful && d.leader && !decisive.includes(d)).map((d) => d.text);
  const notes2 = [...dims.filter((d) => !d.comparable && (active.includes(d.dim as Priority) || d.dim === "cost")).map((d) => d.text)].filter((x, i, a) => a.indexOf(x) === i);
  const lim = [...notes2, ...q.flatMap((t) => (t.eligibility === "conditional" ? t.reasons.map((r) => `${t.label}: ${r}`) : []))];
  if (leaders.length === 1) {
    const w = tools.find((t) => t.config_id === leaders[0])!;
    return mk(clean ? "recommended" : "conditional", null, w.config_id, clean ? `${w.label} appears to be the better fit for this task.` : `${w.label} looks preferable, with limitations.`, [...decisive.map((d) => d.text), ...facts.filter((f) => !f.startsWith(w.label + " passed") || true).slice(0, 3)], worth, lim);
  }
  if (leaders.length === 2) return mk("no_meaningful_difference", "tradeoff", null, "Both tools qualify. The better choice depends on what you value.", [...decisive.map((d) => d.text), ...facts], worth, lim);
  const acc = dims.find((d) => d.dim === "accuracy")!; const askedCost = priorities.includes("cost") && !dims.find((d) => d.dim === "cost")!.comparable;
  return mk("no_meaningful_difference", "equivalent", null, "Both tools qualify, with no meaningful difference on what you asked about.", [...facts, ...(A.rate !== B.rate ? [acc.text] : []), ...(askedCost ? ["You asked about cost, but it can’t be compared fairly, so cost did not influence this result."] : [])], worth, lim);
}
