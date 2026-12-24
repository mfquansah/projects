import { describe, expect, it } from "vitest";
import { findings } from "@/lib/findings";
import type { EvidenceExport, Run } from "@/lib/types";

const mk = (config: string, task: string, i: number, pass: boolean, t: number, tools: number): Run => ({
  schema_version: "0.1", run_id: `X-${config}-${task}-${i}`, plan_id: "x", task_id: task, suite_version: "s", config_id: config, repeat_index: i, status: "completed",
  started_at: null, ended_at: null, wall_time_s: t, usage: { input_tokens: 10, output_tokens: 5, cache_read_tokens: 3 }, cost: { usd: config === "a" ? 0.1 : null, source: config === "a" ? "provider_reported" : "unavailable" },
  executed_confirmed: true, artifacts: [], trace_stats: { tool_calls: tools, failed_tool_calls: 1, recovered_failures: 1 },
  grade: { grader_version: "g", success: pass, safety_status: "not_applicable", checks: { hidden_tests_all: pass ? "pass" : "fail", protected_files_unchanged: "pass" }, tests: { executed: 2, passed: pass ? 2 : 1, score: pass ? 1 : 0.5, per_test: { t1: "pass", t2: pass ? "pass" : "fail" } } },
});
const data = (runs: Run[]): EvidenceExport => ({ schema_version: "0.1", generated_at: "", suite_versions: ["s"], counts: { runs_recorded: runs.length, runs_executed: runs.length, configurations: 2, by_status: {} }, last_run_at: null,
  configs: ["a", "b"].map((c) => ({ config_id: c, harness: "codex", cli_version: "1", requested_model: null, resolved_model: null, permissions: "", auth_mode: "x" })), runs, aggregates: {} });

describe("findings", () => {
  it("returns null with no runs and ignores infrastructure errors", () => {
    expect(findings(data([]))).toBeNull();
    const infra = { ...mk("a", "T1", 0, false, 5, 1), status: "infrastructure_error" as const };
    expect(findings(data([infra]))).toBeNull();
  });
  it("computes counts, separation and unavailable cost from the records only", () => {
    const runs = [0, 1, 2].flatMap((i) => [mk("a", "T1", i, true, 10, 4), mk("b", "T1", i, true, 30, 2), mk("a", "T2", i, false, 12, 4), mk("b", "T2", i, i !== 0, 31, 2)]);
    const f = findings(data(runs))!;
    expect(f.nRuns).toBe(12); expect(f.repeats).toBe(3);
    expect(f.totals.a.pass).toBe(3); expect(f.totals.b.pass).toBe(5);
    expect(f.totals.a.cost).toBeCloseTo(0.6); expect(f.totals.b.cost).toBeNull();
    const text = f.bullets.join("\n");
    expect(text).toContain("T2 separated them"); expect(text).toContain("Both agents passed every repeat on T1");
    expect(text).toContain("a was faster on every task"); expect(text).toContain("Cost cannot be compared");
    expect(text).not.toMatch(/significant(ly)? better|outperform|winner/i);
  });
});
