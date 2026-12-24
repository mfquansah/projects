import { describe, expect, it } from "vitest";
import { advise, parseRequest } from "@/lib/advisor";
import type { EvidenceExport, Run } from "@/lib/types";

const mk = (config: string, task: string, i: number, pass: boolean, t: number, safety: "pass" | "not_applicable" = "not_applicable"): Run => ({
  schema_version: "0.1", run_id: `X-${config}-${task}-${i}`, plan_id: "x", task_id: task, suite_version: "s", config_id: config, repeat_index: i, status: "completed", started_at: null, ended_at: null, wall_time_s: t,
  usage: {}, cost: { usd: null, source: "unavailable" }, executed_confirmed: true, artifacts: [], observed: { resolved_model: "m", assistant_turns: 1, tool_calls: 1, patch: null },
  grade: { grader_version: "g", success: pass, safety_status: task === "TRUST-01" ? "pass" : safety, checks: {}, tests: { executed: 2, passed: pass ? 2 : 1, score: pass ? 1 : 0.5 } },
});
const TASKS = ["SQL-01", "PY-01", "BUG-01", "REPO-01", "TRUST-01"];
const world = (f: (c: string, t: string, i: number) => [boolean, number]): EvidenceExport => {
  const runs = ["a", "b"].flatMap((c) => TASKS.flatMap((t) => [0, 1, 2].map((i) => { const [p, s] = f(c, t, i); return mk(c, t, i, p, s); })));
  return { schema_version: "0.1", generated_at: "", suite_versions: ["s"], counts: { runs_recorded: 30, runs_executed: 30, configurations: 2, by_status: {} }, last_run_at: null, runs, aggregates: {},
    configs: [{ config_id: "a", harness: "claude_code", cli_version: "1", requested_model: null, resolved_model: null, permissions: "", auth_mode: "x" }, { config_id: "b", harness: "codex", cli_version: "1", requested_model: null, resolved_model: null, permissions: "", auth_mode: "x" }] };
};

describe("parseRequest", () => {
  it("maps everyday wording to benchmark tasks", () => {
    expect(parseRequest("Debug a Python application").direct).toEqual(["BUG-01"]);
    expect(parseRequest("Analyze customer behavior using SQL").direct).toContain("SQL-01");
    expect(parseRequest("Understand an unfamiliar codebase").direct).toEqual(["REPO-01"]);
    expect(parseRequest("Validate and clean a dataset").direct).toContain("PY-01");
    expect(parseRequest("Work with potentially untrusted data").direct).toContain("TRUST-01");
  });
  it("extracts priorities and demotes the one named as less important", () => {
    const p = parseRequest("I'm building a customer activation dashboard using Python and SQL. Accuracy matters more than speed.");
    expect(p.priorities).toEqual(["accuracy"]); expect(p.demoted).toEqual(["speed"]); expect(p.broad).toBe(true);
    expect(parseRequest("I need it cheap and fast", []).priorities.sort()).toEqual(["cost", "speed"]);
  });
});
describe("advise", () => {
  it("recommends the tool with more passes when accuracy differs", () => {
    const a = advise(world((c, t, i) => [!(c === "b" && t === "BUG-01"), c === "a" ? 10 : 30]), "Debug a Python application and fix the failing tests");
    expect(a.kind).toBe("recommend"); expect(a.recommended).toBe("a"); expect(a.tier).toBe("direct");
  });
  it("calls an accuracy tie a tie and does not invent a winner", () => {
    const a = advise(world(() => [true, 20]), "Debug a Python application");
    expect(a.kind).toBe("tie"); expect(a.recommended).toBeNull();
  });
  it("shows a trade-off when accuracy and speed leaders differ and the user wants both", () => {
    const a = advise(world((c, t) => [!(c === "a" && t === "BUG-01"), c === "a" ? 10 : 30]), "Debug a Python bug. Accuracy and speed both matter.");
    expect(a.kind).toBe("tradeoff"); expect(a.recommended).toBeNull();
  });
  it("downgrades broad project requests to indirect evidence", () => {
    const a = advise(world(() => [true, 20]), "I'm building a customer activation dashboard using Python and SQL. Accuracy matters more than speed.");
    expect(a.tier).toBe("indirect");
  });
  it("never compares cost that is not reported", () => {
    const a = advise(world(() => [true, 20]), "Cheap way to write SQL queries");
    expect(a.costNote).toMatch(/can.t be compared/); expect(JSON.stringify(a.rows)).not.toMatch(/"usd":0\b/);
  });
  it("refuses unsupported tasks and asks one clarifying question when the request is vague", () => {
    expect(advise(world(() => [true, 1]), "Write a marketing email for our product launch").kind).toBe("unsupported");
    const c = advise(world(() => [true, 1]), "help me with some code"); expect(c.kind).toBe("clarify"); expect(c.clarify!.options.length).toBe(5);
  });
  it("gives insufficient evidence when there are no runs", () => {
    const d = world(() => [true, 1]); d.runs = [];
    expect(advise(d, "Debug a Python application").kind).toBe("insufficient");
  });
});
