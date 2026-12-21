import Link from "next/link";

export const metadata = {
  title: "CourtIQ case study",
  description: "How a basketball data product can find the story inside a game, and prove it. Problem, choices, architecture, verified results and limits.",
};

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-12">
      <h2 className="font-display text-2xl sm:text-3xl">{title}</h2>
      <div className="mt-3 space-y-3 text-paper-dim leading-relaxed">{children}</div>
    </section>
  );
}

export default function CaseStudy() {
  return (
    <main className="mx-auto max-w-3xl px-4 py-14">
      <p><Link href="/" className="text-paper-dim underline underline-offset-4">← CourtIQ</Link></p>
      <p className="mt-8 text-xs uppercase tracking-[0.2em] text-paper-dim">Case study · independent portfolio prototype</p>
      <h1 className="mt-3 font-display text-4xl leading-tight sm:text-5xl">Finding the story inside a basketball game</h1>
      <p className="mt-6 text-lg text-paper">
        I wanted to explore how the enormous volume of information generated during a basketball game could become something more useful than a box score.
        CourtIQ is an attempt to take real game events, surface meaningful developments as they unfold, and ground every story in evidence. The same data
        foundation also supports team performance analytics.
      </p>

      <aside className="mt-8 rounded border border-signal/50 bg-signal/10 p-4 text-sm text-paper" aria-label="Current status">
        <b>Where it stands.</b> The product is built and runs locally on real 2024-25 NBA regular-season games. A public replay of real games is not available
        yet: the source data&apos;s public-display rights are not cleared, so this site carries no game data. Nothing here is simulated.
      </aside>

      <Section title="The problem">
        <p>A box score says what happened. Play-by-play records every event. Neither says what changed, why it matters to an audience, or which moments deserve attention.</p>
        <p>For a broadcast producer the job is to find an accurate, interesting story quickly enough to use on air. For an analyst it is to see how performance shifted and to check the evidence behind an interpretation. For a data provider it is to build intelligence once and reuse it across products.</p>
      </Section>

      <Section title="Who it is for">
        <ul className="list-disc pl-5 space-y-1">
          <li><b className="text-paper">Producers and commentators</b> get ranked, evidence-backed story cards and a short on-air line they can edit.</li>
          <li><b className="text-paper">Analysts</b> get team and player views, shot locations and a filterable event inspector, using the same data.</li>
          <li><b className="text-paper">Data partners</b> get one consistent event schema and stable evidence IDs, which is the basis for a future API.</li>
        </ul>
      </Section>

      <Section title="Product choices">
        <p><b className="text-paper">Compute first, write second.</b> A deterministic engine computes every number; a separate layer words it. The copy is template-generated today, so no language model can invent a figure. An AI-written variant is a possible later step, and only with checks against the computed facts.</p>
        <p><b className="text-paper">No future leakage.</b> During replay, nothing from later in the game appears: not the result, not a later story, not even whether the game goes to overtime. The result sits behind a separate recap mode.</p>
        <p><b className="text-paper">Abstain rather than guess.</b> A story needs enough evidence to qualify. Runs are called unanswered only when the opponent scored zero. Comebacks are never called complete while a team still trails, and nothing predicts a winner or claims a cause.</p>
        <p><b className="text-paper">One focal point.</b> The Story Engine is the product. Performance Studio and Data Explorer are supporting views on the same data. I did not build a separate evaluation dashboard; the quality checks live in the workflow.</p>
      </Section>

      <Section title="How it works">
        <p>Authorized historical events are imported with provenance, normalized and validated, turned into a timeline of game state, and then passed through five rule-based detectors: scoring runs, lead changes, comebacks, player scoring bursts and late-game pressure. Candidates are ranked, merged when one story evolves, and rendered with templates.</p>
        <p>Ranking is a transparent heuristic: 35% impact, 25% context, 20% novelty and 20% evidence strength. These weights are proposals, not tuned to editors&apos; preferences, and every card shows its own breakdown under &quot;why this surfaced&quot;. Every number in a story is recomputed from the events behind it, and each story links to them.</p>
      </Section>

      <Section title="What was verified">
        <ul className="list-disc pl-5 space-y-1.5">
          <li><b className="text-paper">Source data.</b> 1,230 regular-season games were checked for event order, clocks (including overtime) and score reconciliation. 1,227 passed; 3 were blocked from use because of ordering errors in the source.</li>
          <li><b className="text-paper">Cross-checks.</b> Rebound and turnover counts matched a second feed from the same provider exactly in 1,222 and 1,226 of 1,230 games. All 219,529 shots had coordinates, every three-pointer was at least 21.9 ft from the basket and every two-pointer at most 24.0 ft, consistent with court geometry.</li>
          <li><b className="text-paper">Games.</b> Five games were chosen from computed signals, not a pre-set narrative: a close regulation finish, an overtime comeback, the season&apos;s largest comeback in double overtime, a 61-point individual performance, and a 32-lead-change back-and-forth game. Together they produced 79 stories and 363 eligible story updates, all of which pass an independent recomputation. A further random sample of 60 games produced 2,411 updates with no failures.</li>
          <li><b className="text-paper">No lookahead.</b> Automated tests confirm that stories computed from a truncated game equal the full-game stories clipped to the same point, and a real-browser suite confirms the page never shows later stories, the result, or overtime early.</li>
          <li><b className="text-paper">Performance figures.</b> The numbers on screen matched an independent calculation from the raw source rows for team stats, period scoring, lead changes, shot zones and top scorers.</li>
        </ul>
      </Section>

      <Section title="Limits, stated plainly">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>Final scores agree with two other feeds from the same provider but have not been checked against an official game summary.</li>
          <li>The data rights for public display are unresolved, so the real-game replay is local only.</li>
          <li>A human review of sampled stories for editorial usefulness has not been done. The automated checks prove accuracy and traceability, not that a producer would use the story.</li>
          <li>Stats are derived from events and are not the official box score. Minutes, assists, plus/minus and lineups are not shown because the source does not support them reliably. There is no tracking data, win probability or prediction.</li>
          <li>No live feed, no betting features, and no measured effect on any workflow. I have no adoption or time-saving results to report.</li>
        </ul>
      </Section>

      <Section title="Where it could go (hypotheses, not validated)">
        <ul className="list-disc pl-5 space-y-1.5">
          <li>A versioned insight API and embeddable components, since the same facts and evidence IDs already back every view.</li>
          <li>Adapters for other leagues and sports behind the same story interface.</li>
          <li>An editorial workflow with approval and exports, and a feedback loop for ranking. None of this learning exists today.</li>
          <li>AI-assisted copy, measured against templates for accuracy and usefulness before it is trusted.</li>
        </ul>
        <p>If this were deployed, I would track median time from event to verified story, story acceptance rate by producers, factual error rate, evidence completeness, and cost per verified story. These are proposed targets, not results.</p>
      </Section>

      <p className="mt-14 text-sm text-paper-faint">
        <Link href="/method/" className="underline underline-offset-4">How the engine works in more detail</Link>
      </p>
    </main>
  );
}
