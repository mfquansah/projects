// The advisor engine. Deterministic; no language model decides anything here.
//  A candidate retrieval  ->  B eligibility (unknown is never "supported")  ->  C evidence assessment  ->  D comparison without scores  ->  E explanation.
// Three evidence levels, which can be mixed inside one answer and are NOT probabilities or quality scores:
//   1 Directly evaluated: AgentBench ran the tool on a relevant benchmark task. 2 Capability-based: documented by the vendor (sourced, dated).
//   3 More evidence needed: required facts are unknown or no tool is documented to meet the requirements.
import { TOOLS, TAX, catLabel, capLabel, isBenchmarked, isStale, type Claim, type Tool } from "./knowledge";
import type { Profile, Requirement } from "./profile";

export type Fit = "meets" | "conditional" | "unconfirmed" | "excluded";
export type Level = 1 | 2 | 3;
export interface ReqResult { req: Requirement; status: "documented" | "observed" | "conditional" | "unknown" | "limit_exceeded"; claim: Claim | null; via?: string }
export interface ToolFit {
  tool: Tool; fit: Fit; level: Level; levelNote: string; results: ReqResult[]; strengths: string[]; limitations: string[]; unknowns: string[]; role: "executes" | "assists" | "both"; stale: boolean; benchmarkTasks: string[];
}
export interface WorkflowStep { n: number; role: "ai_assists" | "software_computes" | "human" | "infrastructure"; title: string; detail: string; toolId?: string; evidence: "documented" | "unknown" | "not_applicable"; source?: string }
export interface Workflow { title: string; steps: WorkflowStep[]; caveats: string[] }
export interface Advice {
  profile: Profile; headline: string; kind: "level1" | "documented" | "single" | "none" | "unknown_category"; levels: Level[]; fits: ToolFit[]; workflow: Workflow | null;
  benchmark: { tasks: string[]; toolIds: string[] } | null; notes: string[]; evalRequest: { suggested: boolean; reason: string }; nextQuestions: string[];
}

const GROUP_ORDER: Record<Fit, number> = { meets: 0, conditional: 1, unconfirmed: 2, excluded: 3 };
const AI_KINDS = new Set(["foundation_model", "ai_assistant", "agentic_harness", "specialist_app", "orchestration_platform", "local_runtime"]);

function resolveReq(t: Tool, r: Requirement): ReqResult {
  const ids = r.anyOf ?? [r.id]; let best: ReqResult | null = null;
  for (const id of ids) {
    const c = t.capabilities[id]; if (!c) continue;
    const res: ReqResult = { req: r, status: c.source_type === "agentbench_runs" ? "observed" : c.conditional ? "conditional" : "documented", claim: c, via: id };
    if (!best || (best.status === "conditional" && res.status !== "conditional")) best = res;
  }
  return best ?? { req: r, status: "unknown", claim: null };
}
function limitCheck(t: Tool, p: Profile): { exceeded: string | null } {
  if (p.dataGB == null) return { exceeded: null };
  const mb = p.dataGB * 1024;
  for (const k of ["spreadsheet_upload_mb", "code_execution_file_mb"]) { const l = t.limits[k]; if (l?.value != null && mb > l.value) return { exceeded: `Documented limit of ${l.value} MB per file is smaller than your ${p.volumeText}.` }; }
  return { exceeded: null };
}

export function benchmarkTasksFor(p: Profile): string[] {
  const c = TAX.task_categories.find((x) => x.id === p.category); return c ? c.agentbench : [];
}

export function advise(p: Profile, opts: { benchmarkTasks?: string[]; today?: Date } = {}): Advice {
  const today = opts.today ?? new Date();
  const notes: string[] = []; const needsMandatory = p.requirements.filter((r) => r.mandatory);
  // A. candidate retrieval: AI-facing tools in the category, or documented to have any mandatory capability.
  const bench = opts.benchmarkTasks ?? benchmarkTasksFor(p);
  const anyDoc = (t: Tool) => needsMandatory.some((r) => (r.anyOf ?? [r.id]).some((id) => t.capabilities[id]));
  const cands = TOOLS.filter((t) => AI_KINDS.has(t.kind) && ((p.category != null && t.categories.includes(p.category)) || anyDoc(t)));
  const fits: ToolFit[] = cands.map((t) => {
    // B. eligibility
    const results = needsMandatory.map((r) => resolveReq(t, r)); const lim = limitCheck(t, p);
    const unknown = results.filter((x) => x.status === "unknown"); const cond = results.filter((x) => x.status === "conditional");
    const uploadOnly = !t.capabilities.local_files && !t.capabilities.execute_code; // can discuss data it is given, cannot work on data where it lives
    let fit: Fit = unknown.length ? "unconfirmed" : cond.length ? "conditional" : "meets";
    const limitations: string[] = [];
    if (lim.exceeded) { fit = "excluded"; limitations.push(lim.exceeded + " It cannot take this dataset directly, though it could still help write code that runs elsewhere."); }
    else if (p.largeData && uploadOnly && !results.some((x) => x.req.id === "local_files" && x.status !== "unknown")) { fit = fit === "meets" ? "unconfirmed" : fit; }
    if (!needsMandatory.length) fit = "unconfirmed";
    // C. evidence assessment
    const overlap = t.agentbench_evaluated.filter((x) => bench.includes(x));
    const documented = results.filter((x) => x.status === "documented" || x.status === "conditional").length;
    const level: Level = overlap.length ? 1 : documented > 0 ? 2 : 3;
    const levelNote = overlap.length ? `Evaluated by AgentBench on ${overlap.join(", ")}. Small sample (3 runs per task).` : t.agentbench_evaluated.length ? "AgentBench evaluated this tool on other coding tasks, not on this kind of task. Those results do not transfer." : documented > 0 ? "Vendor-documented capabilities only. AgentBench has not tested this tool on this kind of task." : "Nothing is documented in the knowledge base for the capabilities you need.";
    const strengths = results.filter((x) => (x.status === "documented" || x.status === "observed" || x.status === "conditional") && x.claim).map((x) => `${capLabel(x.via ?? x.req.id)}${x.claim!.conditional ? ` (conditional: ${x.claim!.conditional})` : ""}`);
    const unknowns = unknown.map((x) => `${capLabel(x.req.id)}: not documented in the knowledge base`.replace("privacy: ", "A documented privacy control: "));
    for (const l of t.limitations.slice(0, 2)) if (l.quote) limitations.push(l.quote);
    const role: ToolFit["role"] = t.capabilities.execute_code && t.capabilities.local_files ? "both" : t.capabilities.execute_code ? "executes" : "assists";
    return { tool: t, fit, level, levelNote, results, strengths, limitations, unknowns, role, stale: isStale(t, today), benchmarkTasks: overlap };
  }).sort((a, b) => GROUP_ORDER[a.fit] - GROUP_ORDER[b.fit] || a.tool.name.localeCompare(b.tool.name));

  const meets = fits.filter((f) => f.fit === "meets" || f.fit === "conditional");
  const evaluated = fits.filter((f) => f.level === 1 && f.fit !== "excluded");
  const levels = [...new Set(fits.filter((f) => f.fit !== "excluded").map((f) => f.level))].sort() as Level[];
  let kind: Advice["kind"], headline: string;
  if (!p.category && !needsMandatory.length) { kind = "unknown_category"; headline = "We need a little more to go on. Tell us what kind of work this is, and what the result should look like."; }
  else if (evaluated.length && isBenchmarked(p.category ?? "")) { kind = "level1"; headline = `AgentBench has direct evidence for part of this: ${evaluated.map((f) => f.tool.name).join(" and ")} ${evaluated.length > 1 ? "were" : "was"} evaluated on related tasks. Other tools below are documented but not evaluated.`; }
  else if (meets.length === 1) { kind = "single"; headline = `${meets[0].tool.name} is the only tool in the knowledge base documented to meet your mandatory requirements. This comes from documented capabilities, not from an evaluation.`; }
  else if (meets.length > 1) { kind = "documented"; headline = `${meets.length} tools are documented to meet your mandatory requirements. AgentBench has not evaluated them on this kind of task, so it does not rank them.`; }
  else { kind = "none"; const near = fits.filter((f) => f.fit === "unconfirmed"); headline = near.length ? `No tool is documented to meet all your requirements. ${near.length} could not be ruled in or out because required facts are unknown.` : "No tool in the knowledge base is documented to meet your requirements."; }
  if (p.largeData) notes.push(`${p.volumeText} is far larger than chat uploads allow. The AI assistant helps write and review code; other software has to hold and compute the data.`);
  if (p.cost === "cheapest") { const priced = fits.filter((f) => f.tool.pricing); notes.push(priced.length ? `Verified pricing exists for only ${priced.length} of ${fits.length} candidate tools, so “cheapest” cannot be decided. Cost is shown as Unavailable where it is unknown.` : "No verified pricing is recorded for any candidate tool, so “cheapest” cannot be decided. Cost is shown as Unavailable."); }
  const unevaluatedCat = p.category && !isBenchmarked(p.category);
  if (unevaluatedCat) notes.push(`${catLabel(p.category!)} is not yet covered by AgentBench evaluations. Recommendations here are capability-based.`);
  const needEval = kind === "none" || kind === "documented" || kind === "single" || kind === "unknown_category" || !!unevaluatedCat;
  return { profile: p, headline, kind, levels: levels.length ? levels : [3], fits, workflow: suggestWorkflow(p), benchmark: bench.length ? { tasks: bench, toolIds: TOOLS.filter((t) => t.agentbench_evaluated.some((x) => bench.includes(x))).map((t) => t.id) } : null, notes,
    evalRequest: { suggested: needEval, reason: kind === "level1" ? "Request an evaluation to extend the evidence to your exact situation." : "There is no direct evidence for this task yet. An evaluation would add it." }, nextQuestions: p.questions };
}

const has = (id: string) => TOOLS.find((t) => t.id === id);
const doc = (id: string, cap: string) => has(id)?.capabilities[cap];
/** Workflow templates. Always labelled as suggested; never as an evaluated combination. Separates what the AI does from what software computes. */
export function suggestWorkflow(p: Profile): Workflow | null {
  const cats = [p.category, ...p.secondary];
  const step = (n: number, role: WorkflowStep["role"], title: string, detail: string, toolId?: string, cap?: string): WorkflowStep => {
    const c = toolId && cap ? doc(toolId, cap) : null; const known = toolId ? !!has(toolId) : false;
    return { n, role, title, detail, toolId, evidence: toolId ? (c ? "documented" : known ? "unknown" : "unknown") : "not_applicable", source: c?.source_url ?? undefined };
  };
  if (p.category === "statistical_modeling" || (p.largeData && cats.includes("data_analysis"))) return {
    title: "Suggested workflow for large-scale forecasting",
    steps: [
      step(1, "ai_assists", "An AI coding assistant helps write and review the code", "It drafts the pipeline and the model code. It does not hold or compute the dataset.", "claude-code", "execute_code"),
      step(2, "software_computes", "A data engine reads and aggregates the data", "Use an analytical engine or dataframe library that can read the files you have. Whether it can process data larger than memory is not documented in the knowledge base, so confirm it for your machine.", "duckdb", "local_files"),
      step(3, "software_computes", "A statistics library fits the seasonal model", "SARIMAX is a documented statsmodels model. Fitting it on very long series can be slow, so aggregate or segment first.", "statsmodels"),
      step(4, "human", "Validate with rolling-window backtesting", "Hold out later periods, refit and score forecasts forward in time. A person decides whether the error is acceptable."),
      step(5, "infrastructure", "Size the compute for the data", "Match memory and storage to the data. This depends on your machine or cloud budget, which the knowledge base does not know."),
    ], caveats: ["This is a suggested workflow, not an evaluated combination. AgentBench has not tested these tools together.", "The AI assists with the code. DuckDB, statsmodels and your hardware do the computing."] };
  if (cats.includes("presentations") && cats.includes("research")) return { title: "Suggested workflow: research, then presentation",
    steps: [step(1, "ai_assists", "A research assistant gathers and cites sources", "Use a tool documented to cite sources, then check the citations yourself.", "chatgpt-deep-research", "citations"), step(2, "human", "Review the findings", "A person confirms the claims before they go on a slide."), step(3, "ai_assists", "A presentation tool turns the findings into slides", "Presentation tools (for example Gamma or Canva) are in the knowledge base but their capabilities are not yet verified.", "gamma", "presentation_output")],
    caveats: ["This is a suggested workflow, not an evaluated combination.", "Presentation tool capabilities are unknown in the knowledge base, so no specific tool is recommended for that step."] };
  if (p.category === "automation") return { title: "Suggested workflow for a recurring automation",
    steps: [step(1, "software_computes", "An orchestration platform runs the schedule and the connections", "It triggers on a schedule or an event and calls the apps you use.", "zapier", "workflow_automation"), step(2, "ai_assists", "An AI step drafts or summarizes where wording is needed", "Optional. Keep a person approving anything that is sent externally."), step(3, "human", "Review the first runs", "Check outputs before relying on the automation.")],
    caveats: ["This is a suggested workflow, not an evaluated combination.", "n8n and Make are alternatives; Make is unverified and n8n's self-hosting terms were not read."] };
  if (p.category === "data_analysis" && cats.includes("coding")) return { title: "Suggested workflow for an internal dashboard",
    steps: [step(1, "ai_assists", "A coding assistant builds the query layer and the interface", "It writes and tests code against your database.", "claude-code", "code_generation"), step(2, "software_computes", "Your database or engine runs the queries", "The data stays where it is; the dashboard reads it."), step(3, "human", "Review access and correctness", "Check who can see which data and spot-check the numbers.")],
    caveats: ["This is a suggested workflow, not an evaluated combination."] };
  return null;
}
