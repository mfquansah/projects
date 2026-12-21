import Link from "next/link";
export const metadata = { title: "How CourtIQ works" };
export default function Method() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-14 leading-relaxed">
      <p><Link href="/" className="text-paper-dim underline">← CourtIQ</Link></p>
      <p className="mt-2 text-sm"><Link href="/case-study/" className="text-paper-dim underline">Read the case study</Link></p>
      <h1 className="mt-4 font-display text-4xl">How it works</h1>
      <p className="mt-4 text-paper-dim">A data product with a storytelling layer, not a model guessing what happened. Every number in a story is computed from game events, and every story links to the events behind it.</p>
      <h2 className="mt-8 font-display text-2xl">Pipeline</h2>
      <p className="mt-2 text-paper-dim">Historical event data is normalized and validated (ordering, clocks including overtime, score reconciliation), then detectors look for runs, lead changes, comebacks, scoring bursts and late-game pressure. Candidates are ranked, de-duplicated and written up with deterministic templates.</p>
      <h2 className="mt-8 font-display text-2xl">No future leakage</h2>
      <p className="mt-2 text-paper-dim">Each detector sees only the events up to the replay point. Automated tests confirm that stories computed from a truncated game match the full-game stories clipped to the same point. Results stay hidden until you open the recap.</p>
      <h2 className="mt-8 font-display text-2xl">Ranking</h2>
      <p className="mt-2 text-paper-dim">Score = 35% impact + 25% context + 20% novelty + 20% evidence strength. These are proposed heuristic weights, not tuned to editorial preferences, and each story shows its breakdown.</p>
      <h2 className="mt-8 font-display text-2xl">Limits</h2>
      <ul className="mt-2 list-disc pl-5 text-paper-dim">
        <li>Copy is template-generated. No language model is used.</li>
        <li>Numbers are verified for internal consistency against evidence events, not against an official game summary.</li>
        <li>Event data only: no tracking, no player movement, no win probability, no predictions, no causal claims.</li>
        <li>Public display rights for the source data are not yet cleared.</li>
      </ul>
    </main>
  );
}
