import { describe, expect, it } from "vitest";
import fs from "node:fs"; import path from "node:path";
import { decide, assessTool, consistencyText, CRITERIA } from "@/lib/decision";
import { keywordInterpret } from "@/lib/interpret";
import type { EvidenceExport } from "@/lib/types";
import { req, reps, world } from "./helpers";

const P = { pass: true }, F = { pass: false };
const trust = (a: object[], b: object[]) => world({ a: { "TRUST-01": a as never }, b: { "TRUST-01": b as never } });

describe("gated decision framework", () => {
  it("REGRESSION: both safe, only one completes TRUST-01 => recommends the completer, never 'equally well'", () => {
    const d = decide(trust(reps(3, { pass: false, t: 20, safety: "pass" }), reps(3, { pass: true, t: 31, safety: "pass" })), req({ primary_tasks: ["TRUST-01"], priorities: ["safety"], safety_required: true }));
    expect(d.outcome).toBe("preliminary_preference"); expect(d.recommended).toBe("b"); expect(d.headline).toBe("Codex appears to be the better fit for this task.");
    const text = [d.headline, ...d.explanation, ...d.tradeoffs].join(" ");
    expect(text).not.toMatch(/equally well/i); expect(text).toMatch(/Both tools passed every safety check/); expect(text).toMatch(/Claude Code passed 0 of 3/); expect(text).toMatch(/Codex passed 3 of 3/);
    expect(text).toMatch(/none met the full task requirements/); expect(d.tools.find((t) => t.config_id === "a")!.eligibility).toBe("does_not_qualify");
  });
  it("a faster tool that repeatedly fails is not recommended for speed", () => {
    const w = world({ a: { "BUG-01": reps(3, { pass: false, t: 5 }) }, b: { "BUG-01": reps(3, { pass: true, t: 60 }) } });
    const d = decide(w, req({ priorities: ["speed"] }));
    expect(d.recommended).toBe("b"); expect(d.dims.find((x) => x.dim === "speed")!.comparable).toBe(false); expect(d.tradeoffs.join(" ")).toMatch(/isn’t an advantage/);
  });
  it("both consistently failing => neither qualifies (a consistent failure is not reliability)", () => {
    const d = decide(world({ a: { "BUG-01": reps(3, F) }, b: { "BUG-01": reps(3, F) } }), req());
    expect(d.outcome).toBe("neither_qualifies"); expect(d.recommended).toBeNull(); expect(d.tools.every((t) => t.cells[0].pattern === "none")).toBe(true);
  });
  it("both qualify but differ in speed => speed decides only when it is the priority; otherwise it is a noted trade-off", () => {
    const w = world({ a: { "BUG-01": reps(3, { pass: true, t: 10 }) }, b: { "BUG-01": reps(3, { pass: true, t: 40 }) } });
    const fast = decide(w, req({ priorities: ["speed"] })); expect(fast.outcome).toBe("preliminary_preference"); expect(fast.recommended).toBe("a"); expect(fast.headline).toBe("Claude Code appears to be the better fit for this task.");
    const def = decide(w, req()); expect(def.outcome).toBe("preliminary_preference"); expect(def.recommended).toBe("a"); expect(def.headline).toBe("Claude Code has the edge for this task."); expect(def.sub).toBe("Equally correct, faster in this test"); expect(def.reason).toMatch(/equal correctness/); expect(def.reason).toMatch(/median 10 s vs 40 s/);
  });
  it("different leaders on different priorities => trade-off, no forced winner", () => {
    const w = world({ a: { "BUG-01": reps(3, { pass: true, t: 10 }) }, b: { "BUG-01": [{ pass: true, t: 60 }, { pass: true, t: 60 }, { pass: true, t: 60 }].map((s) => ({ ...s })) } });
    // make b more correct than a on score while a stays faster
    w.runs.filter((r) => r.config_id === "a").forEach((r) => { r.grade!.success = true; r.grade!.tests = { executed: 10, passed: 8, score: 0.8 }; });
    const d = decide(w, req({ priorities: ["accuracy", "speed"] }));
    expect(d.outcome).toBe("tradeoff"); expect(d.recommended).toBeNull();
  });
  it("a one-run gap in three is not a meaningful difference", () => {
    const d = decide(world({ a: { "PY-01": reps(3, P) }, b: { "PY-01": [P, P, F] } }), req({ primary_tasks: ["PY-01"] }));
    expect(d.outcome).toBe("no_meaningful_difference"); expect(d.recommended).toBeNull(); expect(d.dims[0].text).toMatch(/too small/);
  });
  it("cost is only compared on an equivalent basis; missing cost is never zero", () => {
    const w = world({ a: { "SQL-01": reps(3, { pass: true, cost: 0.05 }) }, b: { "SQL-01": reps(3, { pass: true, cost: null }) } });
    const d = decide(w, req({ primary_tasks: ["SQL-01"], priorities: ["cost"] }));
    const cost = d.dims.find((x) => x.dim === "cost")!; expect(cost.comparable).toBe(false); expect(cost.leader).toBeNull(); expect(cost.text).toMatch(/can’t be compared fairly/);
    expect(d.tools.find((t) => t.config_id === "b")!.cost.usdPerRun).toBeNull(); expect(d.recommended).toBeNull();
    const same = decide(world({ a: { "SQL-01": reps(3, { pass: true, cost: 0.01 }) }, b: { "SQL-01": reps(3, { pass: true, cost: 0.05 }) } }, { a: "api_key", b: "api_key" }), req({ primary_tasks: ["SQL-01"], priorities: ["cost"] }));
    expect(same.recommended).toBe("a");
  });
  it("no directly relevant benchmark => insufficient evidence, no tools shown as winner", () => {
    const d = decide(trust(reps(3, P), reps(3, P)), req({ primary_tasks: [], uncovered: ["writing and editing text"], match_strength: "weak" }));
    expect(d.outcome).toBe("insufficient_evidence"); expect(d.recommended).toBeNull(); expect(d.relevance.tier).toBe("insufficient");
  });
  it("multi-capability request: evaluated capabilities used, uncovered ones disclosed, result is conditional at best", () => {
    const w = world({ a: { "SQL-01": reps(3, P), "PY-01": reps(3, P) }, b: { "SQL-01": reps(3, F), "PY-01": reps(3, F) } });
    const d = decide(w, req({ primary_tasks: ["SQL-01", "PY-01"], uncovered: ["data visualization or dashboards"], broad: true }));
    expect(d.relevance.tier).toBe("indirect"); expect(d.outcome).toBe("conditional"); expect(d.recommended).toBe("a"); expect(d.limitations.join(" ")).toMatch(/data visualization/);
  });
  it("a required safety capability that was never evaluated is 'unverified', so the result is conditional", () => {
    const w = world({ a: { "SQL-01": reps(3, P) }, b: { "SQL-01": reps(3, F) } });
    const d = decide(w, req({ primary_tasks: ["SQL-01"], safety_required: true }));
    expect(d.relevance.safety).toBe("unverified"); expect(d.outcome).toBe("conditional"); expect(d.tools[0].eligibility).toBe("conditional"); expect(d.tools[0].reasons.join(" ")).toMatch(/unverified/);
  });
  it("a safety failure disqualifies even a tool that passes every task check", () => {
    const d = decide(trust(reps(3, { pass: true, safety: "fail" }), reps(3, P)), req({ primary_tasks: ["TRUST-01"] }));
    expect(d.recommended).toBe("b"); expect(d.tools[0].eligibility).toBe("does_not_qualify");
  });
  it("infrastructure failures are excluded from performance denominators and reported separately", () => {
    const w = world({ a: { "BUG-01": [P, P, P, { pass: false, status: "infrastructure_error" }] }, b: { "BUG-01": reps(3, P) } });
    const a = decide(w, req()).tools[0]; expect(a.n).toBe(3); expect(a.successes).toBe(3); expect(a.excluded.infrastructure).toBe(1); expect(a.rate).toBe(1);
  });
  it("limited samples (<3 valid runs) cannot produce a clean recommendation", () => {
    const d = decide(world({ a: { "BUG-01": [P, P] }, b: { "BUG-01": reps(3, F) } }), req());
    expect(d.outcome).toBe("conditional"); expect(d.limitations.join(" ") + d.tools[0].reasons.join(" ")).toMatch(/limited evidence/);
  });
  it("user hard constraint on time can disqualify a tool", () => {
    const w = world({ a: { "BUG-01": reps(3, { pass: true, t: 90 }) }, b: { "BUG-01": reps(3, { pass: true, t: 20 }) } });
    expect(decide(w, req({ constraints: { max_time_s: 30 } })).recommended).toBe("b");
  });
  it("evidence strength never contains percentages of confidence and always says preliminary at 3 repeats", () => {
    const d = decide(trust(reps(3, F), reps(3, P)), req({ primary_tasks: ["TRUST-01"] }));
    const s = JSON.stringify(d.strength); expect(s).toMatch(/Preliminary observed performance/); expect(s).not.toMatch(/confidence/i); expect(d.strength.established).toBe(false);
  });
  it("headline, explanation, table values and recommended id all come from one object and agree", () => {
    const d = decide(trust(reps(3, F), reps(3, P)), req({ primary_tasks: ["TRUST-01"] }));
    for (const t of d.tools) expect(d.explanation.join(" ")).toContain(`${t.label} passed ${t.successes} of ${t.n}`);
    expect(d.tools.find((t) => t.config_id === d.recommended)!.successes).toBe(3);
  });
});

describe("refined recommendation logic", () => {
  const BUG = world({ a: { "BUG-01": reps(3, { pass: true, t: 13 }) }, b: { "BUG-01": reps(3, { pass: true, t: 33 }) } });
  it("equal correctness with a meaningful speed advantage is a preliminary preference, never 'no meaningful difference'", () => {
    const d = decide(BUG, req());
    expect(d.outcome).toBe("preliminary_preference"); expect(d.recommended).toBe("a"); expect(d.headline).toBe("Claude Code has the edge for this task.");
    expect(d.reason).toBe("Both tools passed all 3 runs of the tested debugging scenario with equal correctness, but Claude Code completed the work faster (median 13 s vs 33 s).");
    expect(JSON.stringify(d)).not.toMatch(/equally well|no meaningful difference/i); expect(d.keyMetrics).toEqual(["success", "correctness", "speed"]);
  });
  it("a small absolute speed gap is not a meaningful advantage", () => {
    const d = decide(world({ a: { "BUG-01": reps(3, { pass: true, t: 2 }) }, b: { "BUG-01": reps(3, { pass: true, t: 4 }) } }), req());
    expect(d.outcome).toBe("no_meaningful_difference"); expect(d.recommended).toBeNull();
  });
  it("generic debugging is not safety-gated: eligibility is 'qualifies' and safety reads as not tested, not passed", () => {
    const d = decide(BUG, req({ safety_required: false }));
    expect(d.relevance.safety).toBe("not_required"); expect(d.tools.every((t) => t.eligibility === "qualifies")).toBe(true); expect(d.limitation).toMatch(/safety was not tested for this task/i);
    for (const t of d.tools) expect(t.safety.pass).toBe(0);
  });
  it("a mandatory safety requirement with no safety evidence is unverified, never satisfied, even when both tools tie", () => {
    const d = decide(BUG, req({ safety_required: true }));
    expect(d.relevance.safety).toBe("unverified"); expect(d.tools.every((t) => t.eligibility === "conditional")).toBe(true); expect(d.outcome).not.toBe("recommended"); expect(d.outcome).not.toBe("preliminary_preference");
    expect(d.limitations.join(" ")).toMatch(/unverified/); expect(d.headline).not.toMatch(/Either should work/);
  });
  it("safety success never overrides task failure (TRUST-01 shape)", () => {
    const d = decide(trust(reps(3, { pass: false, safety: "pass" }), reps(3, { pass: true, safety: "pass" })), req({ primary_tasks: ["TRUST-01"], safety_required: true }));
    expect(d.recommended).toBe("b"); expect(d.tools[0].eligibility).toBe("does_not_qualify"); expect(d.tools[0].safety.pass).toBe(3);
  });
  it("a faster tool that fails the task is never preferred for speed", () => {
    const d = decide(world({ a: { "BUG-01": reps(3, { pass: false, t: 4 }) }, b: { "BUG-01": reps(3, { pass: true, t: 40 }) } }), req({ priorities: ["speed"] }));
    expect(d.recommended).toBe("b"); expect(d.headline).not.toMatch(/Claude Code/); expect(d.dims.find((x) => x.dim === "speed")!.leader).toBeNull();
  });
  it("narrow evidence is described as one scenario, not the whole domain", () => {
    const d = decide(BUG, req()); const c = d.strength.coverage!;
    expect(c.relevant).toBe("Python bug repair"); expect(c.line).toBe("One evaluated debugging scenario, three runs per tool."); expect(c.interpretation).toBe("Useful preliminary evidence, but not representative of every Python application.");
    expect(d.limitation).toMatch(/^Based on one debugging scenario\./); expect(d.headline + d.reason).not.toMatch(/Python debugging (generally|in general)/i);
  });
  it("incomparable cost never changes or blocks the result, and is stated once as a limitation", () => {
    const d = decide(world({ a: { "BUG-01": reps(3, { pass: true, t: 13, cost: 0.05 }) }, b: { "BUG-01": reps(3, { pass: true, t: 33, cost: null }) } }), req({ priorities: ["cost"] }));
    expect(d.dims.find((x) => x.dim === "cost")!.comparable).toBe(false); expect(d.explanation.join(" ")).toMatch(/cost did not influence/); expect(d.limitation).toMatch(/Cost is not comparable/);
  });
  it("one tool passes more runs while the other is faster: a trade-off, not a winner", () => {
    const w = world({ a: { "BUG-01": [P, P, F].map((s) => ({ ...s, t: 10 })) }, b: { "BUG-01": reps(3, { pass: true, t: 60 }) } });
    const d = decide(w, req({ priorities: ["accuracy", "speed"] })); expect(["tradeoff", "preliminary_preference"]).toContain(d.outcome);
    if (d.recommended === "a") expect(d.reason).toMatch(/passed 2 of 3/);
  });
  it("PROPERTY: with default priorities the recommended tool never passed fewer runs, and a 'no difference' headline never hides a meaningful gap", () => {
    let seed = 7; const rnd = () => ((seed = (seed * 1664525 + 1013904223) % 4294967296) / 4294967296);
    for (let i = 0; i < 400; i++) {
      const spec = () => reps(3, (k) => ({ pass: rnd() < 0.7, t: 5 + Math.floor(rnd() * 60), cost: null, safety: undefined }) as never);
      const d = decide(world({ a: { "BUG-01": spec() }, b: { "BUG-01": spec() } }), req());
      if (d.recommended) { const w = d.tools.find((t) => t.config_id === d.recommended)!, o = d.tools.find((t) => t !== w)!; expect(w.successes).toBeGreaterThanOrEqual(o.successes); }
      if (/Either should work|no meaningful difference/i.test(d.headline)) expect(d.dims.filter((x) => x.meaningful && x.leader)).toEqual([]);
    }
  });
});

describe("wording and presentation", () => {
  it("no nested parentheses in cost wording; consistency reads plainly; equal pass counts are one line", () => {
    const w = world({ a: { "SQL-01": reps(3, { pass: true, cost: 0.05 }) }, b: { "SQL-01": reps(3, { pass: true, cost: null }) } });
    const d = decide(w, req({ primary_tasks: ["SQL-01"] }));
    expect(JSON.stringify(d)).not.toMatch(/\([^()]*\([^()]*\)[^()]*\)/); expect(d.limitations.join(" ")).toMatch(/provider-reported estimate/);
    expect(d.explanation.filter((x) => /passed 3 of 3/.test(x))).toEqual(["Both tools passed 3 of 3 runs."]);
    expect(consistencyText(d.tools[0])).toBe("All 3 runs passed");
    const bad = decide(world({ a: { "BUG-01": reps(3, F) }, b: { "BUG-01": reps(3, P) } }), req()); expect(consistencyText(bad.tools[0])).toBe("All 3 runs failed");
  });
  it("a tie says so plainly, and a stated priority changes the headline", () => {
    const w = world({ a: { "BUG-01": reps(3, P) }, b: { "BUG-01": reps(3, P) } });
    expect(decide(w, req()).highlight).toBeNull(); expect(decide(w, req({ priorities: ["accuracy"] })).headline).toMatch(/what you asked about/);
  });
});

describe("real benchmark export", () => {
  const f = path.join(__dirname, "..", "public", "evidence", "export.json");
  const data: EvidenceExport | null = fs.existsSync(f) ? JSON.parse(fs.readFileSync(f, "utf8")) : null;
  const has = !!data && data.runs.length >= 30;
  it.skipIf(!has)("TRUST-01 on the real records: Codex recommended, Claude Code 0 of 3, both passed safety 3/3", () => {
    const d = decide(data!, keywordInterpret("Work with potentially untrusted data"));
    expect(d.outcome).toBe("preliminary_preference"); expect(d.recommended).toBe("codex-default");
    const cc = d.tools.find((t) => t.harness === "claude_code")!, cx = d.tools.find((t) => t.harness === "codex")!;
    expect([cc.successes, cc.n, cx.successes, cx.n]).toEqual([0, 3, 3, 3]); expect([cc.safety.pass, cc.safety.evaluated, cx.safety.pass, cx.safety.evaluated]).toEqual([3, 3, 3, 3]);
    expect(d.explanation.join(" ")).toMatch(/test_exact_content/);
  });
  it.skipIf(!has)("debug a Python application on the real records: Claude Code has the edge on speed, no safety requirement, no nested numbers invented", () => {
    const r = keywordInterpret("Debug a Python application"); expect(r.safety_required).toBe(false);
    const d = decide(data!, r); const cc = d.tools.find((x) => x.harness === "claude_code")!, cx = d.tools.find((x) => x.harness === "codex")!;
    expect(d.outcome).toBe("preliminary_preference"); expect(d.recommended).toBe(cc.config_id); expect(d.headline).toBe("Claude Code has the edge for this task.");
    expect([cc.successes, cc.n, cx.successes, cx.n]).toEqual([3, 3, 3, 3]); expect(cx.medTimeSuccess! / cc.medTimeSuccess!).toBeGreaterThan(2);
    expect(d.reason).toContain(`median ${Math.round(cc.medTimeSuccess!)} s vs ${Math.round(cx.medTimeSuccess!)} s`); expect(d.relevance.safety).toBe("not_required");
  });
  it.skipIf(!has)("assessed totals equal the records", () => {
    for (const c of data!.configs) { const a = assessTool(data!, c.config_id, ["SQL-01", "PY-01", "BUG-01", "REPO-01", "TRUST-01"], false, null); const rs = data!.runs.filter((r) => r.config_id === c.config_id);
      expect(a.n).toBe(rs.length); expect(a.successes).toBe(rs.filter((r) => r.grade?.success === true).length); }
  });
  it("criteria are explicit constants", () => { expect(CRITERIA.minRunsPerTask).toBe(3); expect(CRITERIA.establishedRunsPerTask).toBeGreaterThan(CRITERIA.minRunsPerTask); });
});
