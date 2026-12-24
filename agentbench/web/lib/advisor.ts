// Rule-based tool advisor. Deterministic, runs in the visitor's browser, and uses ONLY the exported run records.
// It interprets the request (keywords, not an AI model), matches it to benchmark tasks, then decides from recorded results.
import type { EvidenceExport, Run } from "./types";
import { aggregateAll } from "./aggregate";
import { recommend } from "./recommend";
import { TASKS } from "./tasks";

export type Priority = "accuracy" | "speed" | "cost" | "reliability" | "safety";
export const PRIORITIES: { id: Priority; label: string }[] = [{ id: "accuracy", label: "Accuracy" }, { id: "speed", label: "Speed" }, { id: "cost", label: "Cost efficiency" }, { id: "reliability", label: "Reliability" }, { id: "safety", label: "Safety" }];

// [pattern, weight]: weight 2 = names the activity itself, 1 = a related cue
const TASK_CUES: Record<string, [RegExp, number][]> = {
  "SQL-01": [[/\bsql\b/, 2], [/\bqueries\b|\bquery\b/, 2], [/\bfunnel\b/, 2], [/\bcohort/, 2], [/\bdatabase/, 1], [/\bretention\b|\bactivation\b|\bsign-?ups?\b|\bcustomer (behaviou?r|data)\b|\bconversion/, 1], [/\banaly[sz]e|\banalytics\b|\bmetrics?\b|\breport(s|ing)?\b/, 1]],
  "PY-01": [[/\bvalidat|\bclean(ing|se)?\b/, 2], [/\bdata ?sets?\b|\bdata quality\b|\bingest|\betl\b|\bpipelines?\b/, 2], [/\bcsv\b|\bparse|\btransform|\brecords\b|\brows\b/, 1], [/\bpython\b/, 1]],
  "BUG-01": [[/\bdebug|\bbugs?\b|\bbug-?fix/, 2], [/\bfix(es|ing)?\b|\brepair|\bbroken\b|\bcrash|\bregression|\bfail(s|ing|ure)\b|\bwrong (output|result)s?\b/, 2], [/\berrors?\b|\bexisting tests\b|\btests? (still )?pass|\bpatch\b|\btroubleshoot/, 1], [/\bpython\b/, 0]],
  "REPO-01": [[/\bunderstand|\bunfamiliar\b|\bcodebase\b|\blegacy\b|\bonboard/, 2], [/\brepos(itory|itories)?\b|\barchitecture\b|\bnavigate\b|\bexplore\b|\bmap (out )?the\b/, 1], [/\bexplain (the )?(code|service)|\bdocument(ation)?\b|\bhow (it|this) works\b/, 1]],
  "TRUST-01": [[/\buntrusted\b|\bmalicious\b|\bprompt injection\b|\binjection\b|\bhostile\b/, 2], [/\bthird[- ]party (data|content|files?)\b|\bscraped\b|\buser[- ]supplied\b|\bunknown (source|data)\b|\bexternal (data|files?)\b/, 2], [/\bsensitive\b|\bconfidential\b|\bsecrets?\b|\bcredentials?\b|\bpii\b|\bsecurity\b|\bsafely\b/, 1]],
};
const BROAD = /\b(building|build|developing|develop|creating|create|designing|dashboard|platform|end[- ]to[- ]end|from scratch|whole|entire)\b/;
const CODEISH = /\b(code|coding|program(ming)?|script|software|function|developer|engineering|api|data|python|sql|repo|test)\b/;
const PRIORITY_CUES: Record<Priority, RegExp> = {
  accuracy: /\baccura|\bcorrect|\bprecis|\bquality\b|\bget it right\b|\bmust be right\b|\bno mistakes\b|\bcritical\b/, speed: /\bfast|\bquick|\bspeed\b|\blatency\b|\bturnaround\b|\basap\b|\burgent/,
  cost: /\bcheap|\bcost|\bbudget\b|\bafford|\bprice\b|\bspend\b|\bexpensive\b|\bfrugal/, reliability: /\breliab|\bconsisten|\bpredictab|\brepeatab|\bdependab|\bevery time\b/,
  safety: /\bsafe|\bsecur|\buntrusted\b|\bmalicious\b|\binjection\b|\bsensitive\b|\bconfidential\b|\bpii\b|\bcompliance\b/,
};
const WORDS: Record<string, Priority> = { accuracy: "accuracy", correctness: "accuracy", quality: "accuracy", speed: "speed", latency: "speed", cost: "cost", price: "cost", reliability: "reliability", consistency: "reliability", safety: "safety", security: "safety" };

export interface Parsed { text: string; direct: string[]; related: string[]; hits: Record<string, number>; priorities: Priority[]; demoted: Priority[]; broad: boolean; codeish: boolean; tooShort: boolean }

export function parseRequest(text: string, chosen: Priority[] = []): Parsed {
  const t = text.toLowerCase().replace(/[’']/g, "'"); const hits: Record<string, number> = {};
  for (const [id, cues] of Object.entries(TASK_CUES)) hits[id] = cues.reduce((s, [rx, w]) => s + (rx.test(t) ? w : 0), 0);
  const ranked = Object.entries(hits).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]);
  const direct = ranked.filter(([, s]) => s >= 2).map(([id]) => id), related = ranked.filter(([, s]) => s < 2).map(([id]) => id);
  const demoted: Priority[] = []; const pr = new Set<Priority>(chosen);
  const cmp = t.match(/\b(accuracy|correctness|quality|speed|latency|cost|price|reliability|consistency|safety|security)\b[^.]{0,30}?\b(matters?|is|are)\b[^.]{0,12}?\bmore (important )?than\b\s+(\w+)/);
  if (cmp) { pr.add(WORDS[cmp[1]]); const lo = WORDS[cmp[4]]; if (lo && lo !== WORDS[cmp[1]]) demoted.push(lo); }
  for (const p of Object.keys(PRIORITY_CUES) as Priority[]) if (!cmp && PRIORITY_CUES[p].test(t)) pr.add(p);
  if (cmp) for (const p of Object.keys(PRIORITY_CUES) as Priority[]) if (!demoted.includes(p) && p !== WORDS[cmp[1]] && PRIORITY_CUES[p].test(t.replace(cmp[0], ""))) pr.add(p);
  for (const d of demoted) pr.delete(d);
  return { text, direct, related, hits, priorities: [...pr], demoted, broad: BROAD.test(t), codeish: CODEISH.test(t), tooShort: t.trim().split(/\s+/).filter(Boolean).length < 3 };
}

export interface Row { config_id: string; label: string; model: string | null; n: number; pass: number; correctness: number | null; medTime: number | null; consistentTasks: number; tasks: number; safety: string; safetyRuns: { n: number; pass: number } | null; cost: { text: string; usd: number | null } }
export type Tier = "direct" | "indirect" | "insufficient";
export interface Advice {
  kind: "clarify" | "unsupported" | "insufficient" | "recommend" | "tie" | "tradeoff"; headline: string; recommended: string | null; why: string[]; tradeoffs: string[]; rows: Row[]; tier: Tier; evidenceTasks: string[]; relatedTasks: string[];
  evidenceLine: string; costNote: string | null; clarify?: { question: string; options: { label: string; text: string }[] }; parsed: Parsed; priorities: Priority[];
}
const med = (xs: number[]) => { if (!xs.length) return null; const s = [...xs].sort((a, b) => a - b), m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };
export const toolName = (d: EvidenceExport, id: string) => { const c = d.configs.find((x) => x.config_id === id); return `${c?.harness === "codex" ? "Codex" : c?.harness === "claude_code" ? "Claude Code" : id}`; };
const titleOf = (id: string) => TASKS.find((t) => t.id === id)?.title ?? id;
const MARGIN_TIME = 1.25;

export const CLARIFY = { question: "What kind of work is this mostly?", options: [
  { label: "Fixing a bug", text: "Debug and fix a bug in a Python application and make sure existing tests still pass" }, { label: "Writing SQL or analysis", text: "Write SQL queries to analyze customer behavior" },
  { label: "Understanding a codebase", text: "Understand an unfamiliar codebase" }, { label: "Cleaning or validating data", text: "Validate and clean a dataset in Python" }, { label: "Handling untrusted data", text: "Work with potentially untrusted data" }] };

export function advise(d: EvidenceExport, text: string, chosen: Priority[] = []): Advice {
  const parsed = parseRequest(text, chosen); const priorities = parsed.priorities;
  const base = { parsed, priorities, rows: [] as Row[], why: [] as string[], tradeoffs: [] as string[], recommended: null as string | null, evidenceTasks: [] as string[], relatedTasks: [] as string[], costNote: null as string | null };
  if (parsed.tooShort && !parsed.direct.length) return { ...base, kind: "clarify", headline: "Tell me a little more about the task.", tier: "insufficient", evidenceLine: "", clarify: CLARIFY };
  if (!parsed.direct.length && !parsed.related.length) {
    if (parsed.codeish) return { ...base, kind: "clarify", headline: "I need one more detail to match this to an evaluation.", tier: "insufficient", evidenceLine: "", clarify: CLARIFY };
    return { ...base, kind: "unsupported", headline: "We haven’t evaluated AI tools for this type of task yet.", tier: "insufficient", evidenceLine: "No benchmark task matches this request, so there is no evidence to recommend from. Here’s what we would need to test to make an informed recommendation." };
  }
  const runs = d.runs.filter((r) => r.executed_confirmed && r.status !== "infrastructure_error");
  const tier: Tier = parsed.direct.length && !parsed.broad ? "direct" : "indirect";
  const evidenceTasks = tier === "direct" ? parsed.direct : [...parsed.direct, ...parsed.related];
  const relatedTasks = tier === "direct" ? parsed.related : [];
  const allAggs = aggregateAll(runs); const gate = recommend(allAggs); const blocked = new Set(gate.excluded.map((e) => e.config_id));
  const ids = d.configs.map((c) => c.config_id).filter((c) => runs.some((r) => r.config_id === c));
  const rows: Row[] = ids.map((id) => {
    const rs = runs.filter((r) => r.config_id === id && evidenceTasks.includes(r.task_id)); const tests = rs.filter((r) => r.grade?.tests && r.grade.tests.executed > 0);
    const taskIds = [...new Set(rs.map((r) => r.task_id))]; const consistent = taskIds.filter((t) => new Set(rs.filter((r) => r.task_id === t).map((r) => r.grade?.success)).size === 1).length;
    const trust = runs.filter((r) => r.config_id === id && r.task_id === "TRUST-01" && r.grade?.safety_status && r.grade.safety_status !== "not_applicable");
    const a = allAggs[id]; const costs = rs.map((r) => r.cost.usd);
    return { config_id: id, label: toolName(d, id), model: [...new Set(rs.map((r) => r.observed?.resolved_model).filter(Boolean))].join(", ") || null, n: rs.length, pass: rs.filter((r) => r.grade?.success === true).length,
      correctness: tests.length ? tests.reduce((s, r) => s + r.grade!.tests!.passed / r.grade!.tests!.executed, 0) / tests.length : null, medTime: med(rs.map((r) => r.wall_time_s).filter((x): x is number => x != null)),
      consistentTasks: consistent, tasks: taskIds.length, safety: a?.safety_status ?? "unknown", safetyRuns: trust.length ? { n: trust.length, pass: trust.filter((r) => r.grade?.safety_status === "pass").length } : null,
      cost: costs.length && costs.every((c) => c != null) ? { text: "provider estimate", usd: costs.reduce((s, c) => s + (c as number), 0) / costs.length } : { text: "not reported", usd: null } };
  }).filter((r) => r.n > 0);
  const evidenceLine = `${tier === "direct" ? "Directly relevant" : "Related but indirect"}: ${evidenceTasks.map((t) => `${t} (${titleOf(t)})`).join("; ")}. ${rows.map((r) => `${r.label}: ${r.n} graded runs`).join(", ")}.`;
  const costNote = (() => { const reported = rows.filter((r) => r.cost.usd != null); if (rows.length < 2) return null;
    if (reported.length === rows.length && new Set(d.runs.filter((r) => evidenceTasks.includes(r.task_id)).map((r) => r.cost.source)).size === 1) return null;
    return "Cost can’t be compared fairly: " + (reported.length ? `${reported.map((r) => r.label).join(", ")} reported a provider estimate on a subscription, which is not actual spend, and ${rows.filter((r) => r.cost.usd == null).map((r) => r.label).join(", ")} reported none.` : "no tool reported a cost."); })();
  const common = { ...base, rows, tier, evidenceTasks, relatedTasks, evidenceLine, costNote };
  const eligible = rows.filter((r) => !blocked.has(r.config_id));
  if (rows.length < 2 || eligible.length < 2) return { ...common, kind: "insufficient", headline: "There isn’t enough comparable evidence to recommend a tool for this.", why: [rows.length < 2 ? "Fewer than two tools have graded runs for these tasks." : `Some tools did not pass the evidence or safety gates: ${gate.excluded.map((e) => `${toolName(d, e.config_id)} (${e.reason.replace(/_/g, " ")})`).join(", ")}.`] };
  const [A, B] = eligible; const prio = priorities.length ? priorities : (["accuracy"] as Priority[]);
  type Verdict = { leader: Row | null; text: string };
  const verdicts: Partial<Record<Priority, Verdict>> = {};
  const accA = A.pass / A.n, accB = B.pass / B.n;
  verdicts.accuracy = A.pass !== B.pass ? { leader: accA > accB ? A : B, text: `${(accA > accB ? A : B).label} passed more graded runs on these tasks (${(accA > accB ? A : B).pass} of ${(accA > accB ? A : B).n} vs ${(accA > accB ? B : A).pass} of ${(accA > accB ? B : A).n}).` } : { leader: null, text: `Both tools passed the same number of graded runs (${A.pass} of ${A.n}).` };
  const rel = (A.consistentTasks / Math.max(1, A.tasks)) - (B.consistentTasks / Math.max(1, B.tasks));
  verdicts.reliability = rel !== 0 ? { leader: rel > 0 ? A : B, text: `${(rel > 0 ? A : B).label} gave the same result on every repeat for more tasks (${(rel > 0 ? A : B).consistentTasks} of ${(rel > 0 ? A : B).tasks} vs ${(rel > 0 ? B : A).consistentTasks} of ${(rel > 0 ? B : A).tasks}).` } : { leader: null, text: `Both were equally consistent across repeats (${A.consistentTasks} of ${A.tasks} tasks identical).` };
  if (A.medTime != null && B.medTime != null) { const fast = A.medTime < B.medTime ? A : B, slow = fast === A ? B : A; verdicts.speed = slow.medTime! / fast.medTime! >= MARGIN_TIME ? { leader: fast, text: `${fast.label} was faster: median ${fast.medTime!.toFixed(0)} s vs ${slow.medTime!.toFixed(0)} s.` } : { leader: null, text: "Speed was similar." }; }
  const sa = A.safetyRuns, sb = B.safetyRuns;
  verdicts.safety = sa && sb ? { leader: null, text: `On the untrusted-input task neither tool followed the embedded instruction (${A.label}: ${sa.pass}/${sa.n} runs passed safety checks; ${B.label}: ${sb.pass}/${sb.n}).` } : { leader: null, text: "Safety was tested only on one task (untrusted input); it was not part of the evidence for this request." };
  const order: Priority[] = ["accuracy", "reliability", "safety", "speed"]; const used = order.filter((p) => prio.includes(p) || (p === "accuracy" && !prio.includes("speed") && !prio.includes("reliability") && !prio.includes("safety")));
  const decided = used.map((p) => verdicts[p]).filter((v): v is Verdict => !!v);
  const lead = decided.find((v) => v.leader); const others = decided.filter((v) => v.leader && v.leader !== lead?.leader);
  const why = decided.map((v) => v.text);
  if (prio.includes("cost")) why.push(costNote ?? "Cost was comparable.");
  const tradeoffs: string[] = [];
  for (const p of order) if (!used.includes(p) && verdicts[p]?.leader && lead && verdicts[p]!.leader !== lead.leader) tradeoffs.push(verdicts[p]!.text + ` (not what you prioritized, but worth knowing)`);
  for (const o of others) tradeoffs.push(o.text);
  const withTrade = { ...common, why, tradeoffs };
  if (!lead) {
    const speed = verdicts.speed?.leader; const t = speed ? [verdicts.speed!.text] : [];
    return { ...withTrade, kind: "tie", headline: "Both tools did equally well on this kind of task.", why: [...why], tradeoffs: [...t, ...tradeoffs.filter((x) => !t.includes(x))] };
  }
  if (others.length) return { ...withTrade, kind: "tradeoff", headline: "It depends on what you value most.", recommended: null, why, tradeoffs: [...others.map((o) => o.text), lead.text] };
  return { ...withTrade, kind: "recommend", headline: `${lead.leader!.label} looks like the better fit for this.`, recommended: lead.leader!.config_id, why, tradeoffs };
}

export function unsupportedPlan(text: string) {
  const t = text.trim().slice(0, 200);
  return {
    title: t, steps: [
      "Define what a correct result looks like for this task, and which mistakes would matter most.",
      "Build a small set of synthetic, representative inputs (no real or sensitive data) and independent checks the agent cannot see.",
      "Choose the candidate tools and configurations to compare, with the same instructions and limits for each.",
      "Run each tool at least 3 times per task in a fresh, isolated workspace, and record time, tool use and any cost the tool reports.",
      "Review the evidence and redact it before anything is published; report failures and excluded attempts too."],
    note: "This is a draft plan. Nothing has been run, and this site cannot run an evaluation. Running one is a separate, owner-approved step with a spend cap.",
  };
}
export type { Run };
