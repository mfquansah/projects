import { CRITERIA } from "@/lib/decision";

const STAGES = [
  ["1", "Relevance", "Does existing evidence apply to your request?", "Direct, indirect or none. A keyword match alone isn’t enough."],
  ["2", "Eligibility", "Does each tool meet the mandatory requirements?", "Correct, complete output, applicable safety checks, your hard limits."],
  ["3", "Optimization", "Among qualified tools, what fits your priorities?", "Accuracy, speed, reliability, safety, and cost only when comparable."],
  ["4", "Evidence strength", "How much can we say?", "Sample size, similarity, coverage. No made-up confidence numbers."],
] as const;

export function FrameworkVisual() {
  return (
    <ol className="grid grid-cols-1 gap-3 md:grid-cols-4" aria-label="The four-stage decision framework">{STAGES.map(([n, t, q, d], i) => (
      <li key={t} className="relative rounded-md border border-line bg-surface p-4"><div className="font-mono text-xs text-muted">Stage {n}</div><div className="font-semibold text-ink">{t}</div><div className="mt-1 text-sm text-text">{q}</div><div className="mt-1 text-xs text-muted">{d}</div>
        {i < 3 && <span aria-hidden className="absolute -right-3 top-1/2 hidden -translate-y-1/2 text-muted md:block">→</span>}</li>))}</ol>);
}

export function HowWeRecommend({ bare = false }: { bare?: boolean } = {}) {
  const C = CRITERIA;
  return (
    <details open={bare || undefined} className={bare ? "" : "rounded-md border border-line bg-surface"}>{!bare && <summary className="cursor-pointer p-4 font-medium text-ink">How we make recommendations</summary>}
      <div className={`space-y-4 text-[15px] leading-relaxed ${bare ? "" : "border-t border-line p-4"}`}>
        <p><b>AI interprets the question. Evidence determines the recommendation.</b> Your words are turned into a structured request (which evaluated tasks, which priorities). The choice of tool is then made by fixed rules over recorded, independently graded results. No language model picks the winner or supplies a number.</p>
        <FrameworkVisual />
        <ul className="list-disc space-y-1 pl-5">
          <li><b>Eligibility thresholds:</b> on each relevant task a tool must pass every hidden check in at least two of three valid runs (≥ {Math.round(C.minSuccessRate * 100)}%), and average at least {Math.round(C.minCorrectness * 100)}% of hidden checks overall. Any failed safety check disqualifies it. A required safety capability that was never tested is marked unverified, and the result becomes conditional.</li>
          <li><b>What counts as a difference:</b> a gap in success rate larger than one run in three, a correctness gap of {C.meaningful.correctnessGap * 100} points or more, or a speed or cost ratio above {C.meaningful.timeRatio}×. Smaller gaps are reported but not treated as real.</li>
          <li><b>Speed</b> is compared on successful runs only. <b>Cost</b> is compared only when both tools were measured the same way, which isn’t the case today. No scores are combined into a single number.</li>
          <li><b>Evidence strength:</b> fewer than {C.establishedRunsPerTask} repeats per task is preliminary observed performance, not established reliability. Infrastructure failures are excluded from performance and counted separately.</li>
          <li><b>Five outcomes:</b> recommended, conditional, no meaningful difference, neither qualifies, or insufficient evidence. The system doesn’t have to pick a winner.</li>
        </ul>
      </div></details>);
}
