import { describe, expect, it } from "vitest";
import { followUp } from "@/lib/followup";
import { decide } from "@/lib/decision";
import { req, reps, world } from "./helpers";
type A = { kind: string; paragraphs: string[]; apply?: string[]; evidence?: boolean };
const w = world({ a: { "BUG-01": reps(3, { pass: true, t: 13, cost: 0.05 }) }, b: { "BUG-01": reps(3, { pass: true, t: 33 }) } });
const r = req(); const d = decide(w, r); const ask = (q: string, world = w, rq = r, dd = d) => followUp(q, world, rq, dd) as A;
const text = (a: A) => a.paragraphs.join(" ");

describe("follow-ups are contextual, answer the question asked and recompute only when requirements change", () => {
  it("cost: cannot recommend on cost; mentions speed as the tie-breaker; does not restate the recommendation or reset", () => {
    const a = ask("What if cost matters more?");
    expect(text(a)).toBe("I can’t confidently recommend either tool on cost yet because the available cost measurements aren’t comparable. If speed also matters, Claude Code completed this particular debugging task faster.");
    expect(a.apply).toBeUndefined(); expect(text(a)).not.toMatch(/Both tools passed|3 of 3|equally/);
  });
  it("speed: names the leader with both medians, no reset when the result is unchanged", () => {
    const a = ask("What if I prioritize speed?");
    expect(text(a)).toBe("Claude Code appears to be the better choice for speed. Both tools passed all three debugging runs, but Claude Code completed its successful runs in a median of 13 s compared with 33 s for Codex.");
    expect(a.apply).toBeUndefined();
  });
  it("a priority that changes the answer is applied (recomputed), not just described", () => {
    const w2 = world({ a: { "BUG-01": reps(3, { pass: true, t: 10 }) }, b: { "BUG-01": reps(3, { pass: true, t: 60 }) } });
    w2.runs.filter((x) => x.config_id === "a").forEach((x) => { x.grade!.tests = { executed: 10, passed: 8, score: 0.8 } as never; });
    const d2 = decide(w2, r); const a = ask("What happens if I prioritize accuracy?", w2, r, d2); expect(d2.recommended).toBe("b"); expect(a.kind).toBe("answer");
    const s = ask("What if speed matters more?", w2, r, d2); expect(s.apply).toEqual(["speed"]); expect(text(s)).toMatch(/Claude Code appears to be the better choice for speed/);
  });
  it("reliability: promising but preliminary, states what was and wasn't tested, no percentage", () => {
    const a = ask("How reliable is that recommendation?");
    expect(text(a)).toBe("It’s promising but preliminary. Both tools passed all three debugging runs, but we’ve only tested one debugging scenario with three repeats per tool. More diverse tasks would give us stronger evidence.");
    expect(text(a)).not.toMatch(/%/); expect(a.apply).toBeUndefined();
  });
  it("sensitive data: says the benchmark doesn't establish suitability and what evidence would be needed", () => {
    const a = ask("Can I use either tool with sensitive financial data?");
    expect(text(a)).toMatch(/^This debugging benchmark doesn’t establish whether either tool is appropriate for sensitive financial data\. We would need relevant security, privacy and data-handling evaluations, as well as information about your deployment environment\./);
    expect(a.apply).toBeUndefined();
  });
  it("safety question when safety wasn't tested does not claim either tool is safe", () => { expect(text(ask("What about safety?"))).toMatch(/didn’t test safety, so I can’t say that either tool is safer/); });
  it("explanation-only questions do not reset the decision", () => { const a = ask("Why did you recommend this tool?"); expect(a.apply).toBeUndefined(); expect(a.paragraphs[0]).toBe(d.reason); });
  it("evidence request and unknown text", () => { expect(ask("Show me the underlying evaluations").evidence).toBe(true); expect(followUp("actually it's for a Rails app", w, r, d).kind).toBe("refine"); });
  it("every number in an answer is traceable to the decision object", () => {
    const nums = (s: string) => [...s.matchAll(/\d+(?:\.\d+)? s\b/g)].map((m) => m[0]); const known = new Set(d.tools.flatMap((t) => [`${Math.round(t.medTimeSuccess!)} s`]));
    for (const q of ["What if I prioritize speed?", "Why did you recommend this tool?"]) for (const n of nums(text(ask(q)))) expect(known.has(n)).toBe(true);
  });
});
