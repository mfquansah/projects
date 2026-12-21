import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
export const metadata = { title: "How CourtIQ works" };
export default function Method() {
  return (
    <>
    <SiteHeader />
    <main className="mx-auto max-w-3xl px-4 pb-14 pt-10 leading-relaxed">
      <h1 className="mt-4 font-display text-4xl">Methodology and limitations</h1>
      <p className="mt-4 text-paper-dim">A data product with a storytelling layer, not a model guessing what happened. Every number in a story is computed from game events, and every story links to the events behind it.</p>
      <h2 className="mt-8 font-display text-2xl">Pipeline</h2>
      <p className="mt-2 text-paper-dim">Historical event data is normalized and validated (ordering, clocks including overtime, score reconciliation), then detectors look for runs, lead changes, comebacks, scoring bursts and late-game pressure. Candidates are ranked, de-duplicated and written up with deterministic templates.</p>
      <h2 className="mt-8 font-display text-2xl">No future leakage</h2>
      <p className="mt-2 text-paper-dim">Each detector sees only the events up to the replay point. Automated tests confirm that stories computed from a truncated game match the full-game stories clipped to the same point. Results stay hidden until you open the recap.</p>
      <h2 className="mt-8 font-display text-2xl">Ranking</h2>
      <p className="mt-2 text-paper-dim">Score = 35% impact + 25% context + 20% novelty + 20% evidence strength. These are proposed heuristic weights, not tuned to editorial preferences, and each story shows its breakdown.</p>
      <h2 className="mt-8 font-display text-2xl">Sources and the public demo</h2>
      <p className="mt-2 text-paper-dim">Historical analysis used the open-source <code>shufinskiy/nba_data</code> compilation of 2024-25 NBA play-by-play (commit pinned in the repository; archive checksums recorded). That repository&apos;s Apache-2.0 license covers its code, not the underlying NBA data, and public redistribution rights for the records have not been cleared. Raw and derived real-game files therefore stay local and out of version control. The public demo is a seeded synthetic game with fictional teams (Stamford Knights and Greenwich Cardinals) and jersey-number players. It goes through the identical normalize, validate, detect, rank, narrate and verify steps.</p>
      <h2 className="mt-8 font-display text-2xl">What was checked</h2>
      <ul className="mt-2 list-disc pl-5 text-paper-dim">
        <li>1,230 regular-season games swept for event order, clocks (including overtime) and score reconciliation: 1,227 pass, 3 blocked for source ordering errors.</li>
        <li>Rebound and turnover counts match a second feed from the same provider exactly in 1,222 and 1,226 of 1,230 games.</li>
        <li>219,529 field-goal events have coordinates (completeness, not accuracy). Every three-pointer is at least 21.9 ft and every two-pointer at most 24.0 ft from the basket.</li>
        <li>Five games chosen from computed signals produced 79 stories and 363 eligible updates, all passing an independent recomputation; a random sample of 60 games gave 2,411 updates with no failures.</li>
        <li>Figures in the Performance Studio match an independent calculation from raw rows.</li>
      </ul>
      <h2 className="mt-8 font-display text-2xl">Limits</h2>
      <ul className="mt-2 list-disc pl-5 text-paper-dim">
        <li>Copy is template-generated. No language model is used.</li>
        <li>Numbers are verified for internal consistency against evidence events, not against an official game summary.</li>
        <li>Event data only: no tracking, no player movement, no win probability, no predictions, no causal claims.</li>
        <li>Public display rights for the source data are not yet cleared.</li>
        <li>No human review of story usefulness has been done, and there are no customer or workflow results.</li>
        <li>Final scores agree with other feeds from the same provider, not an official game summary.</li>
      </ul>
    </main>
    </>
  );
}
