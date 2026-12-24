import type { EvidenceExport, Run } from "@/lib/types";
import type { Requirements } from "@/lib/decision";

export interface Spec { pass: boolean; t?: number; safety?: "pass" | "fail" | "not_applicable" | "unknown"; cost?: number | null; status?: Run["status"]; failTest?: string }
export const TASKS = ["SQL-01", "PY-01", "BUG-01", "REPO-01", "TRUST-01"];
export const run = (config: string, task: string, i: number, s: Spec): Run => ({
  schema_version: "0.1", run_id: `${config}-${task}-${i}`, plan_id: "x", task_id: task, suite_version: "s", config_id: config, repeat_index: i, status: s.status ?? "completed", started_at: null, ended_at: null, wall_time_s: s.t ?? 20, usage: {},
  cost: s.cost != null ? { usd: s.cost, source: "provider_reported" } : { usd: null, source: "unavailable" }, executed_confirmed: s.status !== "not_run", artifacts: [],
  observed: { resolved_model: config === "a" ? "m-a" : "m-b", assistant_turns: 1, tool_calls: 1, patch: null },
  grade: s.status === "infrastructure_error" ? null : { grader_version: "g", success: s.pass, safety_status: s.safety ?? (task === "TRUST-01" ? "pass" : "not_applicable"), checks: {}, tests: { executed: 4, passed: s.pass ? 4 : 3, score: s.pass ? 1 : 0.75, per_test: s.pass ? { test_a: "pass" } : { test_a: "pass", [s.failTest ?? "test_exact_content"]: "fail" } } },
});
export type Plan = Record<string, Record<string, Spec[]>>;
export const world = (plan: Plan, auth: Record<string, string> = { a: "subscription", b: "api_key" }): EvidenceExport => ({
  schema_version: "0.1", generated_at: "", suite_versions: ["s"], counts: { runs_recorded: 0, runs_executed: 0, configurations: 2, by_status: {} }, last_run_at: null, aggregates: {},
  runs: Object.entries(plan).flatMap(([c, tasks]) => Object.entries(tasks).flatMap(([t, specs]) => specs.map((s, i) => run(c, t, i, s)))),
  configs: [{ config_id: "a", harness: "claude_code", cli_version: "1", requested_model: null, resolved_model: null, permissions: "", auth_mode: auth.a }, { config_id: "b", harness: "codex", cli_version: "1", requested_model: null, resolved_model: null, permissions: "", auth_mode: auth.b }],
});
export const reps = (n: number, s: Spec | ((i: number) => Spec)) => Array.from({ length: n }, (_, i) => (typeof s === "function" ? s(i) : s));
export const req = (o: Partial<Requirements> = {}): Requirements => ({ source: "keyword_fallback", primary_tasks: ["BUG-01"], secondary_tasks: [], capabilities: [], uncovered: [], deliverable: "code_change", priorities: [], constraints: { max_time_s: null }, safety_required: false, safety_notes: [], ambiguities: [], match_strength: "explicit", broad: false, ...o });
