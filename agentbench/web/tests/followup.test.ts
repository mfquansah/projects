import { describe, expect, it } from "vitest";
import { followUp } from "@/lib/followup";
import { decide } from "@/lib/decision";
import { req, reps, world } from "./helpers";
const w = world({ a: { "BUG-01": reps(3, { pass: true, t: 10, cost: 0.05 }) }, b: { "BUG-01": reps(3, { pass: true, t: 40 }) } });
const r = req(); const d = decide(w, r);
describe("follow-ups recompute from the engine, never from free text", () => {
  it("why", () => { const a = followUp("Why did you recommend this tool?", w, r, d); expect(a.kind).toBe("answer"); expect((a as { paragraphs: string[] }).paragraphs[0]).toBe(d.headline); });
  it("speed changes the outcome and offers to apply it", () => { const a = followUp("What happens if I prioritize speed?", w, r, d); expect(a.kind).toBe("answer"); expect((a as { apply?: string[] }).apply).toEqual(["speed"]); expect(JSON.stringify(a)).toMatch(/Claude Code/); });
  it("cost matters more: says cost is not comparable and does not change the winner", () => { const a = followUp("What if cost matters more?", w, r, d) as { paragraphs: string[]; apply?: string[] }; expect(a.paragraphs.join(" ")).toMatch(/can.t be compared|doesn.t change/i); expect(a.apply).toBeUndefined(); });
  it("reliability gives the evidence strength lines and no confidence percentage", () => { const a = followUp("How reliable is that recommendation?", w, r, d) as { paragraphs: string[] }; expect(a.paragraphs.join(" ")).toMatch(/Preliminary/); expect(a.paragraphs.join(" ")).not.toMatch(/\d+% confiden/i); });
  it("evidence request and unknown text", () => { expect((followUp("Show me the underlying evaluations", w, r, d) as { evidence?: boolean }).evidence).toBe(true); expect(followUp("actually it's for a Rails app", w, r, d).kind).toBe("refine"); });
});
