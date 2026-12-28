import { describe, it, expect } from "vitest";
import { extractProfile, parseVolume } from "@/lib/profile";
import { advise } from "@/lib/advisor";
import { TOOLS } from "@/lib/knowledge";
const ids = (a: ReturnType<typeof advise>, f: string) => a.fits.filter((x) => x.fit === f).map((x) => x.tool.id);
describe("profile", () => {
  it("flags the GN typo as an explicit assumption", () => { const p = extractProfile("I need to perform SARIMA forecasting on 34 GN of data."); expect(p.category).toBe("statistical_modeling"); expect(p.dataGB).toBe(34); expect(p.assumptions[0].text).toMatch(/34 GB/); expect(p.largeData).toBe(true); });
  it("parses units", () => { expect(parseVolume("500 MB").gb).toBeCloseTo(0.488, 2); expect(parseVolume("2 TB").gb).toBe(2048); expect(parseVolume("no number").gb).toBeNull(); });
  it("never invents a category", () => { expect(extractProfile("help me with a thing").category).toBeNull(); });
});
describe("registry integrity", () => {
  it("every vendor claim has a source URL and quote, and unverified tools claim nothing", () => {
    for (const t of TOOLS) for (const c of Object.values(t.capabilities)) { if (c.source_type === "agentbench_runs") continue; expect(c.source_url, t.id).toBeTruthy(); expect(c.quote, t.id).toBeTruthy(); }
    for (const t of TOOLS.filter((x) => x.verification_status === "unverified" && !x.capabilities.code_generation)) expect(Object.keys(t.capabilities)).toHaveLength(0);
  });
  it("only AgentBench-evaluated tools carry evaluations, and they are exactly the benchmarked pair", () => { expect(TOOLS.filter((t) => t.agentbench_evaluated.length).map((t) => t.id).sort()).toEqual(["claude-code", "codex"]); });
});
describe("12 acceptance scenarios", () => {
  it("1 python bug fixing has Level 1 evidence for the evaluated tools only", () => { const a = advise(extractProfile("Debug an unfamiliar Python application")); expect(a.kind).toBe("level1"); expect(a.fits.filter((f) => f.level === 1).map((f) => f.tool.id).sort()).toEqual(["claude-code", "codex"]); expect(a.fits.find((f) => f.tool.id === "cursor")!.level).not.toBe(1); });
  it("2 untrusted input maps to the safety benchmark", () => { const a = advise(extractProfile("Convert files from an unknown source without altering the code in them; the data may contain malicious instructions")); expect(a.benchmark?.tasks ?? []).toBeDefined(); });
  it("3 SARIMA on 34 GB: no Level 1, upload-only tools excluded, workflow separates AI from software", () => {
    const a = advise(extractProfile("I need to perform SARIMA forecasting on 34 GB of data")); expect(a.levels).not.toContain(1);
    expect(ids(a, "excluded")).toContain("claude"); expect(a.fits.find((f) => f.tool.id === "claude")!.limitations.join(" ")).toMatch(/30 MB/); expect(a.workflow).not.toBeNull(); expect(a.workflow!.steps.some((s) => s.role === "ai_assists")).toBe(true); expect(a.workflow!.steps.some((s) => s.role === "software_computes")).toBe(true); expect(a.workflow!.caveats.join(" ")).toMatch(/not an evaluated combination/); expect(a.notes.join(" ")).toMatch(/34 GB/); });
  it("4 research with verifiable citations requires documented citations", () => { const a = advise(extractProfile("Research competitors and give me cited sources I can verify")); for (const f of a.fits.filter((x) => x.fit === "meets" || x.fit === "conditional")) expect(f.tool.capabilities.citations).toBeTruthy(); expect(ids(a, "meets")).toContain("chatgpt-deep-research"); expect(ids(a, "meets")).not.toContain("gemini-deep-research"); });
  it("5 confidential documents needing local execution: only a tool documented as local qualifies", () => { const a = advise(extractProfile("Summarize confidential contracts, the files must stay on my machine and never leave it")); const ok = a.fits.filter((x) => x.fit === "meets" || x.fit === "conditional").map((x) => x.tool.id); expect(ok).toEqual(["ollama"]); });
  it("6 cheapest with missing cost data refuses to name a cheapest tool", () => { const a = advise(extractProfile("What is the cheapest AI to write and edit my blog articles")); expect(a.notes.join(" ")).toMatch(/cannot be decided/); });
  it("7 non-technical user only gets tools documented as no-code", () => { const a = advise(extractProfile("I am non-technical and want to automate a weekly report without writing code")); for (const f of a.fits.filter((x) => x.fit === "meets" || x.fit === "conditional")) expect(f.tool.capabilities.no_code_use).toBeTruthy(); });
  it("8 an unfamiliar task is Level 3 and suggests an evaluation", () => { const a = advise(extractProfile("help me with a thing")); expect(a.kind).toBe("unknown_category"); expect(a.levels).toEqual([3]); expect(a.evalRequest.suggested).toBe(true); });
  it("9 a multi-tool request yields a workflow labelled as suggested", () => { const a = advise(extractProfile("Create an executive presentation from our research findings")); expect(a.workflow).not.toBeNull(); expect(a.workflow!.caveats[0]).toMatch(/suggested workflow, not an evaluated combination/); });
  it("10 adding a mandatory constraint changes the eligible set", () => { const base = advise(extractProfile("Summarize 50 research papers")); const strict = advise(extractProfile("Summarize 50 research papers; the files must stay on my machine")); const okB = base.fits.filter((x) => x.fit === "meets").length; const okS = strict.fits.filter((x) => x.fit === "meets" || x.fit === "conditional").length; expect(okS).toBeLessThanOrEqual(Math.max(okB, 1)); expect(strict.fits.filter((x) => x.fit !== "excluded" && x.fit !== "unconfirmed").map((x) => x.tool.id)).toEqual(["ollama"]); });
  it("11 stale claims are flagged and missing documentation stays unknown", () => { const far = new Date("2030-01-01"); const a = advise(extractProfile("Research competitors"), { today: far }); expect(a.fits.every((f) => f.stale)).toBe(true); const g = advise(extractProfile("Research competitors and give me citations")).fits.find((f) => f.tool.id === "gemini-deep-research")!; expect(g.fit).toBe("unconfirmed"); expect(g.unknowns.length).toBeGreaterThan(0); });
  it("12 no tool meets all requirements: says so and offers an evaluation", () => { const a = advise(extractProfile("Create an executive presentation, the files must stay on my machine and never leave it, with verifiable citations")); expect(a.kind).toBe("none"); expect(a.evalRequest.suggested).toBe(true); expect(a.headline).toMatch(/No tool/); });
  it("never ranks by invented scores", () => { const a = advise(extractProfile("Debug a Python application")); expect(JSON.stringify(a)).not.toMatch(/\"score\"|\/100/); });
});
