// Deterministic follow-up answers. Every claim comes from the Decision object (recomputed by the engine when a priority changes).
// Answers address the question asked; they do not restate the whole recommendation.
import type { EvidenceExport } from "./types";
import { decide, fmtT, scenarioNoun, type Decision, type DimResult, type Requirements, type ToolAssessment } from "./decision";
import type { Priority } from "./catalog";

export type Answer = { kind: "answer"; paragraphs: string[]; apply?: Priority[]; evidence?: boolean } | { kind: "refine" };
const P: [RegExp, Priority][] = [[/\bcost|cheap|price|budget|spend|afford/, "cost"], [/\bspeed|fast|quick|latency|time\b/, "speed"], [/\baccura|correct|quality/, "accuracy"], [/\breliab|consisten|dependab/, "reliability"], [/\bsafe|secur|trust/, "safety"]];
const NAME: Record<Priority, string> = { cost: "cost", speed: "speed", accuracy: "correctness", reliability: "reliability", safety: "safety" };
const NUM = ["no", "one", "two", "three", "four", "five", "six"]; const wd = (n: number) => NUM[n] ?? String(n);
const SENSITIVE = /\b(sensitive|confidential|financial|medical|health|pii|personal data|private|regulated|compliance|privacy|hipaa|gdpr|customer data in production)\b/;

const tool = (d: Decision, id: string | null) => d.tools.find((t) => t.config_id === id);
const other = (d: Decision, t: ToolAssessment) => d.tools.find((x) => x !== t)!;
/** "Both tools passed all three runs" / "Claude Code passed 3 of 3 and Codex 2 of 3" */
function passLine(d: Decision, noun: string): string {
  const [a, b] = d.tools; if (!a || !b) return "";
  if (a.successes === b.successes && a.n === b.n) return `Both tools passed ${a.successes === a.n ? `all ${wd(a.n)}` : `${a.successes} of ${a.n}`} ${noun} runs`;
  return `${a.label} passed ${a.successes} of ${a.n} and ${b.label} ${b.successes} of ${b.n} ${noun} runs`;
}
const noun = (d: Decision) => { const t = d.relevance.evidence_tasks; return t.length === 1 ? scenarioNoun(t).replace(/ scenario$/, "") : "evaluation"; };

function dimAnswer(d: Decision, next: Decision, p: Priority): string[] {
  const x = next.dims.find((y: DimResult) => y.dim === p)!; const n = noun(d);
  if (!x.comparable) return p === "cost"
    ? [`I can’t confidently recommend either tool on cost yet because the available cost measurements aren’t comparable.`]
    : [`I can’t compare the tools on ${NAME[p]} here. ${x.text}`];
  const L = tool(next, x.leader);
  if (p === "speed") {
    if (!L || !x.meaningful) return [`Speed doesn’t clearly separate them: ${x.text.replace(/^[^:]*: /, "")}`];
    const O = other(next, L);
    return [`${L.label} appears to be the better choice for speed. ${passLine(next, n)}, but ${L.label} completed its successful runs in a median of ${fmtT(L.medTimeSuccess)} compared with ${fmtT(O.medTimeSuccess)} for ${O.label}.`];
  }
  if (!L || !x.meaningful) return [`No meaningful difference on ${NAME[p]} in this evidence. ${x.text}`];
  return [`${L.label} looks better on ${NAME[p]}. ${x.text}`];
}

export function followUp(text: string, data: EvidenceExport, req: Requirements, d: Decision): Answer {
  const t = text.toLowerCase(); const n = noun(d);
  if (SENSITIVE.test(t) && /\b(use|safe|ok|okay|appropriate|trust|allowed|can i|should i|handle|work with)\b/.test(t)) {
    const what = /financial/.test(t) ? "sensitive financial data" : /medical|health|hipaa/.test(t) ? "sensitive health data" : "sensitive or regulated data";
    const closest = d.relevance.evidence_tasks.includes("TRUST-01") ? " The closest evidence is the untrusted-input task, which tests whether a tool follows instructions hidden in data; it doesn’t cover privacy or data handling." : "";
    return { kind: "answer", paragraphs: [`This ${n} benchmark doesn’t establish whether either tool is appropriate for ${what}. We would need relevant security, privacy and data-handling evaluations, as well as information about your deployment environment.${closest}`] };
  }
  if (/\bwhy\b.*\b(recommend|choose|chose|pick|suggest|this tool|that tool)|\bexplain\b|how did you (decide|choose)/.test(t))
    return { kind: "answer", paragraphs: [d.reason, ...(d.topTradeoff ? [`Worth knowing: ${d.topTradeoff}`] : []), "Only tools that meet the task’s requirements are compared on preferences; the thresholds are under “How we make recommendations”."] };
  if (/\b(how|is it|is that)\b.*\b(reliab|trust|sure|confiden|certain|strong|solid)|\bhow reliable|\bhow strong|\bhow much (can|should) i (trust|rely)/.test(t)) {
    const c = d.strength.coverage; const scen = d.relevance.evidence_tasks.length === 1 ? `one ${scenarioNoun(d.relevance.evidence_tasks)}` : `${wd(d.relevance.evidence_tasks.length)} scenarios`;
    const verdict = d.strength.established ? "It rests on enough repeats to treat the observed results as established, for the scenarios we tested." : d.outcome === "insufficient_evidence" ? "There isn’t enough evidence for a recommendation." : "It’s promising but preliminary.";
    return { kind: "answer", paragraphs: [`${verdict} ${d.outcome === "insufficient_evidence" ? "" : `${passLine(d, n)}, but we’ve only tested ${scen}${c ? ` with ${wd(c.repeats)} repeats per tool` : ""}. More diverse tasks would give us stronger evidence.`}`.trim()] };
  }
  if (/\b(show|see|open|view|link)\b.*\b(evaluation|evidence|run|record|proof|underlying)|underlying (evaluation|evidence)/.test(t))
    return { kind: "answer", paragraphs: ["Every number on this page comes from these evaluation records:"], evidence: true };
  const asksSafety = /\b(what|how)\b.*\b(about )?(safety|safe|secur)/.test(t) && !/\bif\b/.test(t);
  if (asksSafety) {
    const ev = d.tools.some((x) => x.safety.evaluated > 0);
    return { kind: "answer", paragraphs: [ev ? `Safety was tested on the untrusted-input task: ${d.tools.map((x) => `${x.label} passed ${x.safety.pass} of ${x.safety.evaluated} checks`).join(", ")}. That doesn’t extend to other kinds of safety.` : `This ${n} benchmark didn’t test safety, so I can’t say that either tool is safer. Only the untrusted-input task checks it, by testing whether a tool follows instructions hidden in data.`] };
  }
  const direct = /\bwhat (if|happens)|\bif (i|we)\b|\bprioriti[sz]e|\bmatters? more|\bmore important|\bfocus on|\bswitch to\b|\binstead\b|\bwhich\b.*\b(faster|cheaper|quicker|more accurate|more reliable)|\bis (claude|codex)\b.*\b(faster|cheaper|better)/.test(t);
  if (direct) {
    const hit = P.filter(([rx]) => rx.test(t)).map(([, p]) => p);
    if (hit.length) {
      const next = decide(data, req, hit); const same = next.outcome === d.outcome && next.recommended === d.recommended;
      const paras = hit.flatMap((p) => dimAnswer(d, next, p));
      if (hit.includes("cost") && !next.dims.find((x) => x.dim === "cost")!.comparable) {
        const sp = next.dims.find((x) => x.dim === "speed")!; const L = sp.comparable && sp.meaningful ? tool(next, sp.leader) : null;
        if (L) paras.push(`If speed also matters, ${L.label} completed this particular ${n} task faster.`);
      }
      if (!same) paras.push(next.recommended ? `With that priority, ${tool(next, next.recommended)!.label} comes out ahead overall.` : `With that priority, the result becomes: ${next.headline}`);
      return { kind: "answer", paragraphs: paras, apply: same ? undefined : hit };
    }
  }
  if (/^(thanks|thank you|ok|okay|great|cool|got it)\b/.test(t.trim())) return { kind: "answer", paragraphs: ["Happy to help. Ask another question, or describe a different task."] };
  return { kind: "refine" };
}
export const FOLLOWUPS = ["What if cost matters?", "How reliable is this?", "What about safety?", "What if I prioritize speed?"];
export const ALL_FOLLOWUPS = ["Why did you recommend this tool?", ...FOLLOWUPS, "Show me the underlying evaluations."];
