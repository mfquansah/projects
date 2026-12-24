// Turns a request into either a Decision, a clarifying question (only when the answer would change the outcome), or an unsupported result.
import type { EvidenceExport } from "./types";
import { decide, type Decision, type Requirements } from "./decision";
import type { Priority } from "./catalog";

export interface Clarify { question: string; options: { label: string; text: string }[] }
export type Resolved = { kind: "decision"; req: Requirements; decision: Decision; assumed: string | null } | { kind: "clarify"; req: Requirements; clarify: Clarify };

const GENERIC: Clarify = { question: "Are you primarily writing SQL queries, developing Python analyses, or interpreting existing reports?", options: [
  { label: "Writing SQL queries", text: "Write SQL queries to analyze customer data" }, { label: "Developing Python analyses", text: "Develop a Python analysis: validate and clean customer data" }, { label: "Interpreting existing reports", text: "Summarize and interpret existing reports" }] };
const WHAT: Clarify = { question: "What kind of work is this mostly?", options: [
  { label: "Fixing a bug", text: "Debug and fix a bug in a Python application without breaking existing tests" }, { label: "Writing SQL or analysis", text: "Write SQL queries to analyze customer behavior" }, { label: "Understanding a codebase", text: "Understand an unfamiliar codebase" },
  { label: "Cleaning or validating data", text: "Validate and clean a dataset in Python" }, { label: "Handling untrusted data", text: "Work with potentially untrusted data" }] };

const sig = (d: Decision) => `${d.outcome}:${d.variant ?? ""}:${d.recommended ?? ""}`;
export function resolve(data: EvidenceExport, req: Requirements, text: string, override?: Priority[]): Resolved {
  const merged: Requirements = override ? { ...req, priorities: override } : req;
  const noTask = !merged.primary_tasks.length && !merged.secondary_tasks.length;
  const words = text.trim().split(/\s+/).filter(Boolean).length;
  if (noTask && !merged.uncovered.length && (words < 3 || /\b(code|coding|program|script|software|data|app|api|test|python|sql)\b/i.test(text))) return { kind: "clarify", req: merged, clarify: WHAT };
  if (merged.ambiguities.length && merged.match_strength === "weak" && merged.secondary_tasks.length) {
    // ask only if the possible readings lead to different recommendations
    const readings = [...merged.secondary_tasks.filter((t) => t === "SQL-01" || t === "PY-01")].map((t) => decide(data, { ...merged, primary_tasks: [t], secondary_tasks: [], match_strength: "explicit", ambiguities: [] }, override));
    const reports = decide(data, { ...merged, primary_tasks: [], secondary_tasks: [], uncovered: ["summarizing documents"], ambiguities: [] }, override);
    const all = [...readings, reports];
    if (new Set(all.map(sig)).size > 1) return { kind: "clarify", req: merged, clarify: GENERIC };
  }
  return { kind: "decision", req: merged, decision: decide(data, merged, override), assumed: null };
}
