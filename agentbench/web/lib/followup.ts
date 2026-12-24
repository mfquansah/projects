// Deterministic follow-up answers. Every number and sentence comes from the Decision object (recomputed by the engine when a priority changes).
import type { EvidenceExport } from "./types";
import { decide, type Decision, type Requirements } from "./decision";
import type { Priority } from "./catalog";

export type Answer = { kind: "answer"; paragraphs: string[]; apply?: Priority[]; evidence?: boolean } | { kind: "refine" };
const P: [RegExp, Priority][] = [[/\bcost|cheap|price|budget|spend|afford/, "cost"], [/\bspeed|fast|quick|latency|time\b/, "speed"], [/\baccura|correct|quality/, "accuracy"], [/\breliab|consisten|dependab/, "reliability"], [/\bsafe|secur|trust/, "safety"]];

function what(prev: Decision): string { return prev.recommended ? `${prev.tools.find((t) => t.config_id === prev.recommended)!.label} (${prev.outcome === "conditional" ? "conditionally" : "recommended"})` : prev.headline; }

export function followUp(text: string, data: EvidenceExport, req: Requirements, d: Decision): Answer {
  const t = text.toLowerCase();
  if (/\bwhy\b.*\b(recommend|choose|chose|pick|suggest|this tool|that tool)|\bexplain\b|how did you (decide|choose)/.test(t)) {
    const paras = [d.headline, ...d.explanation];
    if (d.tradeoffs.length) paras.push("Worth knowing: " + d.tradeoffs.join(" "));
    paras.push("Only tools that meet the task’s mandatory requirements (completing it correctly, applicable safety checks, your hard limits) are compared on your preferences. Open “How we make recommendations” for the thresholds.");
    return { kind: "answer", paragraphs: paras };
  }
  if (/\b(how|is it|is that)\b.*\b(reliab|trust|sure|confiden|certain|strong|solid)|\bhow reliable|\bhow strong|\bhow much (can|should) i (trust|rely)/.test(t))
    return { kind: "answer", paragraphs: [...d.strength.lines, "AgentBench does not give a confidence percentage: with this few repeats a number would imply precision the evidence doesn’t have."] };
  if (/\b(show|see|open|view|link)\b.*\b(evaluation|evidence|run|record|proof|underlying)|underlying (evaluation|evidence)/.test(t))
    return { kind: "answer", paragraphs: ["Every number above comes from these evaluation records:"], evidence: true };
  const what_if = /\bwhat (if|happens)|\bif (i|we)\b|\bprioriti[sz]e|\bmatters? more|\bmore important|\bfocus on|\bswitch to\b|\binstead\b/.test(t);
  if (what_if) {
    const hit = P.filter(([rx]) => rx.test(t)).map(([, p]) => p);
    if (hit.length) {
      const next = decide(data, req, hit); const same = next.outcome === d.outcome && next.recommended === d.recommended;
      const paras = [`Prioritizing ${hit.join(" and ")}: ${next.headline}`];
      if (same) paras.push("That doesn’t change the recommendation.");
      else paras.push(`Before: ${what(d)}. Now: ${what(next)}.`);
      paras.push(...next.explanation.slice(0, 3), ...next.limitations.filter((l) => /cost|compar/i.test(l)).slice(0, 1));
      return { kind: "answer", paragraphs: paras, apply: same ? undefined : hit };
    }
  }
  if (/^(thanks|thank you|ok|okay|great|cool|got it)\b/.test(t.trim())) return { kind: "answer", paragraphs: ["You can change the priorities or tasks above, or describe a different task."] };
  return { kind: "refine" };
}
export const FOLLOWUPS = ["Why did you recommend this tool?", "What if cost matters more?", "How reliable is that recommendation?", "What happens if I prioritize speed?", "Show me the underlying evaluations."];
