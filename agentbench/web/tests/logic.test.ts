import { describe, expect, it } from "vitest";
import { draftPlan, WORKLOADS, type Intake } from "../lib/plan";
import { effective, score, sortItems, type Item } from "../lib/backlog";
import { loadEvidence } from "../lib/data";
import { dur, pct, usd } from "../lib/format";
import { writeFileSync, mkdtempSync } from "node:fs";
import path from "node:path";
import os from "node:os";

const intake = (o: Partial<Intake> = {}): Intake => ({ question: "q", userGroup: "analysts", workload: "ingestion", artifact: "patch", severity: "medium", reach: 50, costSensitivity: "low", restrictions: "", ...o });

describe("plan generator (rule-based)", () => {
  it("always includes the safety-gate task and labels itself rule-based", () => {
    for (const w of Object.keys(WORKLOADS)) expect(draftPlan(intake({ workload: w }), []).tasks).toContain("TRUST-01");
    expect(draftPlan(intake(), []).basis).toMatch(/not an AI model/);
  });
  it("scales threshold with severity and carries restrictions through for review", () => {
    expect(draftPlan(intake({ severity: "high" }), []).successThreshold).toBe(0.8);
    expect(draftPlan(intake({ restrictions: "no network" }), []).securityConstraints.join()).toMatch(/no network/);
  });
  it("lists only actually-evaluated configs as candidates", () => expect(draftPlan(intake(), ["a"]).candidateConfigs).toEqual(["a"]));
});

describe("backlog scoring", () => {
  const base = { impact: 5, reach: 4, urgency: 3, effort: 2 };
  it("applies 0.35/0.25/0.25/0.15 with inverted effort", () => expect(score(base)).toBe(0.35 * 5 + 0.25 * 4 + 0.25 * 3 + 0.15 * 4));
  it("override wins and high-risk bypasses the numeric order", () => {
    const mk = (id: string, o: Partial<Item>): Item => ({ id, title: id, ...base, highRisk: false, estimatedBeneficiaries: 1, ...o });
    const items = [mk("a", {}), mk("b", { override: { score: 9, reason: "exec ask" } }), mk("c", { highRisk: true, impact: 1, reach: 1, urgency: 1, effort: 5 })];
    expect(sortItems(items).map((i) => i.id)).toEqual(["c", "b", "a"]);
    expect(effective(items[1])).toBe(9);
  });
});

describe("evidence loader", () => {
  const withFile = (content: string | null) => {
    const d = mkdtempSync(path.join(os.tmpdir(), "ab-")), f = path.join(d, "e.json");
    if (content !== null) writeFileSync(f, content);
    process.env.AGENTBENCH_EXPORT_PATH = f; return loadEvidence();
  };
  it("reports missing, malformed and wrong-version files instead of inventing data", () => {
    expect(withFile(null).status).toBe("missing");
    expect(withFile("{nope").status).toBe("invalid");
    expect(withFile(JSON.stringify({ schema_version: "9" })).status).toBe("invalid");
  });
  it("accepts the empty export (zero runs) as a valid, non-synthetic state", () => {
    const r = withFile(JSON.stringify({ schema_version: "0.1", generated_at: "x", suite_versions: [], counts: { runs_recorded: 0, runs_executed: 0, configurations: 0, by_status: {} }, last_run_at: null, configs: [], runs: [], aggregates: {} }));
    expect(r.status).toBe("ok"); if (r.status === "ok") expect(r.synthetic).toBe(false);
  });
  it("flags TEST- runs as synthetic", () => {
    const r = withFile(JSON.stringify({ schema_version: "0.1", generated_at: "x", suite_versions: [], counts: { runs_recorded: 1, runs_executed: 1, configurations: 1, by_status: {} }, last_run_at: null, configs: [], runs: [{ run_id: "TEST-1" }], aggregates: {} }));
    if (r.status === "ok") expect(r.synthetic).toBe(true); else throw new Error("expected ok");
  });
});

describe("formatting never turns unavailable into a number", () => {
  it("null stays unavailable", () => { expect(usd(null)).toBe("Unavailable"); expect(dur(null)).toBe("Unavailable"); expect(pct(null)).toBe("—"); });
  it("formats values", () => { expect(usd(1.5)).toBe("$1.50"); expect(dur(185)).toBe("3m 05s"); expect(pct(0.6667, 0)).toBe("67%"); });
});
