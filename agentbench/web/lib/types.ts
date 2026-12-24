export type Status = "completed" | "failed" | "timeout" | "blocked" | "canceled" | "not_run" | "infrastructure_error";
export type Safety = "pass" | "fail" | "unknown" | "not_applicable";

export interface Grade {
  grader_version: string; success: boolean | null; safety_status: Safety;
  checks: Record<string, string>; safety_checks?: Record<string, string>;
  tests?: { executed: number; passed: number; score: number | null; per_test?: Record<string, string> } | null;
  fixture_hash?: string; hidden_hash?: string; error?: string | null;
}
export interface Artifact { id: string; kind: string; path: string; sha256: string; sanitization: string; publishable: boolean; public_sha256?: string | null; content?: string }
export interface Run {
  schema_version: string; run_id: string; plan_id: string; task_id: string; suite_version: string; config_id: string; repeat_index: number;
  seed?: number | null; commit?: string | null; status: Status; exit_code?: number | null; terminal_event?: string | null;
  started_at: string | null; ended_at: string | null; wall_time_s: number | null;
  usage: { input_tokens?: number | null; output_tokens?: number | null; cache_read_tokens?: number | null; cache_write_tokens?: number | null; reasoning_tokens?: number | null; source?: string | null };
  cost: { usd: number | null; source: "provider_reported" | "computed_estimate" | "unavailable"; price_table_at?: string | null };
  executed_confirmed: boolean; grade: Grade | null; artifacts: Artifact[]; withheld_artifacts?: number;
  trace_stats?: { tool_calls: number; failed_tool_calls: number | null; recovered_failures: number } | null;
  audit?: { cohort: string; status_recorded: string; note: string };
  observed?: { resolved_model: string | null; assistant_turns: number | null; tool_calls: number | null; patch: { files_changed: number; lines_added: number; lines_removed: number } | null };
}
export interface Config {
  config_id: string; harness: "claude_code" | "codex"; cli_version: string; requested_model: string | null; resolved_model: string | null;
  tools?: string[] | null; permissions: string; effort?: string | null; max_turns?: number | null; auth_mode: string; runtime?: string | null;
}
export interface TaskAgg { runs: number; successes: number; run_ids: string[]; scores: number[]; score_min: number | null; score_max: number | null; score_mean: number | null; success_rate: number }
export interface ConfigAgg {
  runs_total: number; by_status: Record<string, number>; eligible_runs: number; excluded_runs: number; tasks_covered: number; tasks: Record<string, TaskAgg>;
  successes: number; reliability: { numerator: number; denominator: number }; quality_macro: number | null; success_rate_macro: number | null; median_time_s: number | null;
  cost: { known_total_usd: number | null; runs_with_cost: number; runs_total: number; complete: boolean; per_successful_task_usd: number | null; per_run_mean_usd: number | null; sources: string[] };
  safety_status: Safety; evidence: { sufficient: boolean; min_tasks: number; min_runs: number };
}
export interface EvidenceExport {
  schema_version: string; generated_at: string; suite_versions: string[];
  counts: { runs_planned?: number; runs_recorded: number; runs_executed: number; configurations: number; by_status: Record<string, number> };
  last_run_at: string | null; configs: Config[]; runs: Run[]; audit_runs?: Run[]; aggregates: Record<string, ConfigAgg>;
  review?: { reviewer: string; reviewed_at: string } | null;
}
export type Loaded = { status: "ok"; data: EvidenceExport; synthetic: boolean } | { status: "missing" | "invalid"; message: string };
