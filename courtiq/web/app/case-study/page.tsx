import Link from "next/link";
import SiteHeader, { DEMO_HREF } from "@/components/SiteHeader";
import Diagram from "@/components/Diagram";

export const metadata = {
  title: "CourtIQ: From sports data to sports intelligence",
  description: "A product case study: the opportunity, where I would start and why, the decisions behind a working prototype, and how I would measure and validate it.",
};

function Section({ id, title, children }: { id: string; title: string; children: React.ReactNode }) {
  return (
    <section id={id} className="mt-14 scroll-mt-6" aria-labelledby={`${id}-h`}>
      <h2 id={`${id}-h`} className="text-3xl font-light tracking-tight sm:text-4xl">{title}</h2>
      <div className="mt-4 space-y-4 leading-relaxed text-paper-dim">{children}</div>
    </section>
  );
}
const P = ({ children, className }: { children: React.ReactNode; className?: string }) => <p className={className}>{children}</p>;
const B = ({ children }: { children: React.ReactNode }) => <b className="font-medium text-paper">{children}</b>;
const th = "border-b border-ink-600 px-3 py-2 text-left text-xs font-medium tracking-wide text-paper-faint";
const td = "border-b border-ink-700 px-3 py-3 align-top";

export default function CaseStudy() {
  return (
    <>
      <SiteHeader />
      <main className="mx-auto max-w-3xl px-5 pb-20 pt-12">
        <p className="text-xs tracking-[0.14em] text-paper-faint">PRODUCT CASE STUDY · INDEPENDENT EXPLORATION</p>
        <h1 className="mt-3 text-5xl font-light leading-[1.02] tracking-tight sm:text-6xl">CourtIQ: From sports data to sports intelligence</h1>
        <p className="mt-6 text-xl leading-relaxed text-paper">I wanted to explore what becomes possible when sports data is treated not only as a record of events, but as a foundation for discovering and communicating meaningful insights. CourtIQ allowed me to make that idea tangible through basketball, while thinking about the different users who could benefit from a shared intelligence layer.</p>
        <p className="mt-4 text-sm text-paper-faint">The prototype explores these hypotheses. It does not establish customer demand, commercial viability, production readiness or business impact. Those require research and testing.</p>
        <nav aria-label="On this page" className="mt-8 flex flex-wrap gap-x-5 gap-y-2 border-y border-ink-700 py-3 text-sm text-paper-dim">
          {[["opportunity", "Opportunity"], ["start", "Where I'd start"], ["experience", "The experience"], ["layer", "Intelligence layer"], ["decisions", "Decisions"], ["demonstrates", "What it demonstrates"], ["measure", "Measuring success"], ["validate", "Validation"], ["next", "What's next"]].map(([h, l]) => <a key={h} href={`#${h}`} className="hover:text-paper">{l}</a>)}
        </nav>

        <Section id="opportunity" title="The opportunity">
          <P>A game generates many potentially interesting developments, but relevance depends on who is consuming the information and what they need to do with it. A producer needs a timely talking point; an analyst may want evidence of changing performance; a digital partner may need a reliable, reusable insight.</P>
          <P>The product opportunity is to identify those developments, prioritize them and provide the evidence required to use them confidently.</P>
          <div className="overflow-x-auto"><table className="w-full min-w-[34rem] text-sm">
            <caption className="pb-2 text-left text-xs text-paper-faint">Outside-in hypotheses about customer needs. Not customer research; they need validating with real users.</caption>
            <thead><tr><th className={th}>Audience</th><th className={th}>Job to be done</th><th className={th}>Opportunity</th></tr></thead>
            <tbody>
              <tr><td className={td}><B>Broadcast producer</B></td><td className={td}>Find a usable story during a fast-moving game</td><td className={td}>A prioritized feed of timely, evidence-backed moments</td></tr>
              <tr><td className={td}><B>Team analyst</B></td><td className={td}>Understand performance changes and inspect the underlying data</td><td className={td}>Synchronized charts, statistics and event evidence</td></tr>
              <tr><td className={td}><B>Digital partner</B></td><td className={td}>Deliver relevant sports content without building the intelligence stack</td><td className={td}>Reusable, trustworthy insights via integrations</td></tr>
            </tbody></table></div>
          <P><B>Core user story (broadcast producer, the initial persona):</B> I want to identify the most meaningful developments quickly, understand why they matter and inspect the supporting evidence, so I can confidently use them in coverage.</P>
        </Section>

        <Section id="start" title="Where I would start, and why">
          <P>My first bet would be an evidence-backed storytelling workflow. It offers a focused way to test whether automated discovery helps producers find and verify meaningful moments, while establishing an intelligence foundation that other products can reuse.</P>
          <ul className="list-disc space-y-2 pl-5">
            <li><B>Performance analytics first</B> could be valuable, but may begin with a narrower analytical workflow.</li>
            <li><B>A broad platform or API first</B> could create flexibility, but risks building infrastructure before validating a specific customer need.</li>
            <li><B>Story Engine first</B> is a concrete test of end-user value, and the architecture can still be reused.</li>
          </ul>
          <P>This is a choice with trade-offs, not a claim that it is always the right order. Commercially, a reusable intelligence layer could reduce time spent searching and verifying, increase the relevant content that can be produced, and support new product surfaces without duplicating infrastructure. Willingness to adopt, workflow fit, integration cost, content rights and latency are all open questions.</P>
          <P><B>Deliberately not prioritized yet:</B> a live feed, betting features, win probabilities, multi-sport support, a generic chatbot and an evaluation dashboard.</P>
        </Section>

        <Section id="experience" title="How the experience works">
          <ol className="list-decimal space-y-1 pl-5">
            <li>Select a game and replay it.</li>
            <li>Watch a significant moment surface.</li>
            <li>Inspect the underlying events and statistics.</li>
            <li>Review a concise talking point or fuller narrative.</li>
          </ol>
          <figure>
            <img src="/preview/story-engine.png" width={2040} height={1290} alt="The Story Engine replaying a synthetic game: a margin chart with story markers beside ranked story cards." className="w-full border border-ink-700" />
            <figcaption className="mt-2 text-xs text-paper-faint">The implemented prototype replaying the synthetic game. Teams and players are fictional.</figcaption>
          </figure>
          <Link href={DEMO_HREF} className="inline-block bg-mint px-7 py-3.5 font-medium text-ink-950 hover:brightness-110">Try CourtIQ</Link>
        </Section>

        <Section id="layer" title="The intelligence layer">
          <Diagram />
          <ul className="list-disc space-y-1 pl-5">
            <li>Normalize and validate source events.</li>
            <li>Compute statistics and detect candidate stories using documented rules.</li>
            <li>Rank candidates by impact, context, novelty and evidence.</li>
            <li>Render narratives from verified facts and link back to source events.</li>
          </ul>
          <P>The rules and template copy are a deliberate reliability choice: numbers never depend on a language model. Generative AI could help with wording later, but only where validated against the computed facts. The current prototype does not use a language model to write stories.</P>
          <details className="border border-ink-700 bg-ink-900 p-4">
            <summary className="cursor-pointer text-paper">Technical definitions</summary>
            <div className="mt-3 space-y-3 text-sm">
              <P>Five detectors: scoring run (net 8+ points within 3 minutes), lead change, comeback, player scoring burst and late-game pressure. Ranking is 35% impact, 25% context, 20% novelty and 20% evidence strength. These weights are proposed heuristics, not tuned to editorial preferences, and each card shows its breakdown under &quot;why this surfaced&quot;.</P>
              <P>Every detector sees only the events up to the replay clock. <Link href="/method/" className="text-mint underline underline-offset-4">Full methodology</Link></P>
            </div>
          </details>
        </Section>

        <Section id="decisions" title="Product decisions and trade-offs">
          <div className="overflow-x-auto"><table className="w-full min-w-[34rem] text-sm">
            <thead><tr><th className={th}>Decision</th><th className={th}>Why I made it</th></tr></thead>
            <tbody>
              {[["Storytelling first", "Establish a clear end-user workflow before expanding the platform."],
                ["Deterministic numerical facts", "Keep statistical accuracy independent of a language model."],
                ["Ranked stories, not a stream of alerts", "Focus attention on meaningful developments and reduce repeated stories."],
                ["Evidence at the point of use", "Make claims inspectable and easier to trust."],
                ["Historical replay, no future context", "Test the product in a time-ordered environment without pretending it is live."],
                ["Public synthetic demonstration", "Make the experience accessible while respecting unresolved real-data redistribution rights."]].map(([a, b]) => <tr key={a}><td className={td}><B>{a}</B></td><td className={td}>{b}</td></tr>)}
            </tbody></table></div>
          <P className="text-sm">All six are implemented in the prototype. Enhancements discussed elsewhere on this page are proposals.</P>
        </Section>

        <Section id="demonstrates" title="What the prototype demonstrates">
          <P>Locally measured checks on historical 2024-25 NBA play-by-play, run on my machine:</P>
          <ul className="list-disc space-y-2 pl-5">
            <li><B>1,227 of 1,230</B> regular-season games pass every hard data check (event order, clocks including overtime, score reconciliation). Three were blocked from use because of ordering errors in the source.</li>
            <li><B>219,529</B> field-goal events carry shot coordinates, with none missing. This shows completeness, not accuracy; coordinates were also consistent with court geometry.</li>
            <li><B>0 of 363</B> story updates failed an independent recomputation. The updates come from 79 stories across five games, chosen for their computed signals. A separate random sample of 60 games (2,411 updates) also had no failures.</li>
            <li><B>0</B> future events in the checked replay. Stories computed from a truncated game equal the full-game stories clipped to the same point, and a browser suite confirms the page never shows later stories, the result or overtime early.</li>
          </ul>
          <P><B>What this does not show.</B> The checks test internal consistency. A human review of sampled stories for editorial usefulness has not been done, there are no customer results, and final scores were checked against other feeds from the same provider rather than an official game summary. I do not claim the quality of a whole season from five games.</P>
          <P className="text-sm">The public demo uses a synthetic game because public redistribution rights for the historical records have not been cleared.</P>
        </Section>

        <Section id="measure" title="How I would measure success">
          <P><B>North-star hypothesis:</B> verified, useful stories successfully incorporated into the intended workflow.</P>
          <ul className="list-disc space-y-1.5 pl-5">
            <li><B>Time to first usable story:</B> median time from a relevant moment to an accepted story.</li>
            <li><B>Story acceptance or use rate:</B> accepted stories divided by eligible stories presented.</li>
            <li><B>Trust:</B> factual error rate and evidence completeness, assessed by independent review.</li>
            <li><B>Guardrails:</B> repetition, irrelevant alerts, missed important moments and time spent verifying.</li>
            <li><B>System performance:</B> event-to-insight latency, ingestion reliability and availability.</li>
          </ul>
          <P className="text-sm">These are proposed measures, not achieved results.</P>
        </Section>

        <Section id="validate" title="How I would validate the opportunity">
          <ol className="list-decimal space-y-2 pl-5">
            <li>Interview and observe producers and analysts to understand current workflows, decision points and pain points. Separate the user from the buyer.</li>
            <li>Run a structured pilot on historical replay, comparing the current workflow with an assisted one on time, story usefulness, errors and omissions, using a rubric agreed in advance.</li>
            <li>Test ranking alternatives and editorial formats with independent reviewers, then test real-time constraints.</li>
            <li>Decide whether to deepen the producer workflow, widen to more audiences or invest in partner delivery, based on what the evidence shows.</li>
          </ol>
          <details className="border border-ink-700 bg-ink-900 p-4">
            <summary className="cursor-pointer text-paper">Pilot design notes</summary>
            <p className="mt-3 text-sm">Define the unit of analysis, metrics and assignment up front, for example counterbalanced tasks or randomized assignment by producer or session. Use comparable game scenarios, and avoid one participant seeing the same game in both conditions without accounting for learning. Record sample size and uncertainty, and set minimum detectable effect and power only once baseline data exists. No improvement figures are claimed.</p>
          </details>
        </Section>

        <Section id="next" title="What comes next">
          <ul className="list-disc space-y-1.5 pl-5">
            <li><B>First:</B> validate usefulness, accuracy and workflow fit for storytelling.</li>
            <li><B>Next:</B> improve relevance ranking and support distinct audience and analyst needs.</li>
            <li><B>Later:</B> evaluate partner delivery, broader data coverage and cross-sport adapters.</li>
          </ul>
          <P>Questions I would explore with an actual product team:</P>
          <ol className="list-decimal space-y-1 pl-5">
            <li>Which customer workflows have the greatest unmet need for automated intelligence?</li>
            <li>How should timeliness, editorial relevance and accuracy be balanced?</li>
            <li>Which intelligence capabilities would create the most reusable value across existing products and integrations?</li>
          </ol>
        </Section>

        <section id="method" className="mt-14 border-t border-ink-600 pt-8" aria-labelledby="method-h">
          <h2 id="method-h" className="text-2xl font-light">Methodology and limitations</h2>
          <p className="mt-3 text-paper-dim">Source provenance, scoring formulas, verification outcomes and known limits are documented separately. <Link href="/method/" className="text-mint underline underline-offset-4">Read the methodology</Link></p>
        </section>

        <div className="mt-12 flex flex-wrap items-center gap-x-8 gap-y-3 border-t border-ink-700 pt-8">
          <Link href={DEMO_HREF} className="bg-mint px-7 py-3.5 font-medium text-ink-950 hover:brightness-110">Try CourtIQ</Link>
          <p className="text-paper-dim">By Michael Quansah · <Link href="/about/" className="text-mint underline underline-offset-4">About me</Link></p>
        </div>
      </main>
    </>
  );
}
