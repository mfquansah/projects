import Link from "next/link";
import SiteHeader, { DEMO_HREF } from "@/components/SiteHeader";
import Diagram from "@/components/Diagram";

export const metadata = {
  title: "CourtIQ | See the story inside the game",
  description: "An independent product exploration of how sports data can become timely stories, performance intelligence and richer experiences.",
};

const Eyebrow = ({ children }: { children: React.ReactNode }) => <p className="text-sm tracking-[0.14em] text-mint">{children}</p>;
const H2 = ({ id, children }: { id: string; children: React.ReactNode }) => <h2 id={id} className="mt-3 max-w-3xl text-4xl font-light leading-[1.05] tracking-tight sm:text-5xl">{children}</h2>;
const Stat = ({ n, of, label, scope }: { n: string; of?: string; label: string; scope: string }) => (
  <div className="max-w-[17rem]">
    <div className="text-5xl font-light tracking-tight text-mint">{n}{of && <span className="ml-1 text-2xl text-paper-faint">{of}</span>}</div>
    <p className="mt-2 text-[15px] text-paper">{label}</p>
    <p className="mt-1 text-xs text-paper-faint">{scope}</p>
  </div>
);

export default function Overview() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="mx-auto grid max-w-[1280px] gap-12 px-6 pb-20 pt-14 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)] lg:items-center lg:pt-20">
          <div>
            <h1 className="text-6xl font-light leading-[0.95] tracking-[-0.04em] sm:text-7xl">See the story inside the game.</h1>
            <p className="mt-7 max-w-xl text-xl leading-relaxed text-paper-dim">An exploration of how sports data can become timely stories, performance intelligence and richer experiences for broadcasters, teams and digital partners.</p>
            <div className="mt-9 flex flex-wrap gap-3">
              <Link href={DEMO_HREF} className="bg-mint px-8 py-4 text-lg font-medium text-ink-950 hover:brightness-110">Try CourtIQ</Link>
              <Link href="/case-study/" className="border border-ink-600 px-8 py-4 text-lg hover:border-paper-dim">Explore the case study</Link>
            </div>
            <p className="mt-6 text-sm text-paper-faint">Independent product exploration by Michael Quansah.</p>
          </div>
          <figure>
            <Link href={DEMO_HREF} aria-label="Open the live prototype">
              <img src="/preview/story-engine.png" width={2040} height={1290} alt="The CourtIQ Story Engine mid-replay: a score-margin chart with story markers beside ranked story cards, labelled as a synthetic demo game." className="w-full border border-ink-700" />
            </Link>
            <figcaption className="mt-2 text-xs text-paper-faint">The working prototype, replaying a synthetic (fictional) game.</figcaption>
          </figure>
        </section>

        <section className="bg-ink-900 py-20" aria-labelledby="motivation">
          <div className="mx-auto max-w-[1280px] px-6">
            <Eyebrow>MOTIVATION</Eyebrow>
            <H2 id="motivation">Beyond the box score</H2>
            <div className="mt-6 max-w-2xl space-y-4 text-lg leading-relaxed text-paper-dim">
              <p>Sports generate enormous amounts of data, but much of its value depends on how quickly people can turn it into something meaningful.</p>
              <p>I wanted to explore how a shared intelligence platform could help broadcasters tell better stories, analysts understand performance, and partners build richer experiences from the same data.</p>
              <p>CourtIQ explores that opportunity, with basketball as the starting point.</p>
            </div>
          </div>
        </section>

        <section className="mx-auto max-w-[1280px] px-6 py-20" aria-labelledby="vision">
          <Eyebrow>VISION</Eyebrow>
          <H2 id="vision">Build the intelligence once. Deliver value across multiple experiences.</H2>
          <div className="mt-10"><Diagram /></div>
        </section>

        <section className="bg-ink-900 py-20" aria-labelledby="strategy">
          <div className="mx-auto max-w-[1280px] px-6">
            <Eyebrow>STRATEGY</Eyebrow>
            <H2 id="strategy">Where I would start</H2>
            <p className="mt-5 max-w-2xl text-lg text-paper-dim">Start with storytelling, validate whether it improves a real editorial workflow, then build on the same foundation.</p>
            <ol className="mt-8 grid gap-0 border-t border-ink-600 sm:grid-cols-3">
              {[["First", "Meaningful, evidence-backed stories."], ["Next", "Performance intelligence and audience-specific relevance."], ["Later", "Partner integrations and additional sports."]].map(([k, v], i) => (
                <li key={k} className={`py-5 ${i ? "sm:border-l sm:border-ink-600 sm:pl-6" : ""} sm:pr-6`}><div className="text-sm tracking-[0.12em] text-mint">{k.toUpperCase()}</div><p className="mt-1 text-lg">{v}</p></li>))}
            </ol>
            <Link href="/case-study/#start" className="mt-6 inline-block text-mint underline underline-offset-4">The reasoning behind this order</Link>
          </div>
        </section>

        <section className="mx-auto max-w-[1280px] px-6 py-20" aria-labelledby="built">
          <Eyebrow>WHAT I BUILT</Eyebrow>
          <H2 id="built">Making the vision tangible</H2>
          <p className="mt-5 max-w-2xl text-lg text-paper-dim">A working prototype that identifies and ranks game developments, lets users replay a game, and connects each insight to the evidence behind it.</p>
          <ul className="mt-8 grid gap-8 sm:grid-cols-3">
            {[["Story Engine", "Discover significant moments."], ["Performance Studio", "Explore performance."], ["Data Explorer", "Inspect the underlying evidence."]].map(([t, d]) => (
              <li key={t} className="border-t-2 border-mint pt-4"><div className="text-xl font-medium">{t}</div><p className="mt-1 text-paper-dim">{d}</p></li>))}
          </ul>
          <Link href={DEMO_HREF} className="mt-10 inline-block bg-mint px-8 py-4 text-lg font-medium text-ink-950 hover:brightness-110">Try CourtIQ</Link>
          <p role="note" className="mt-4 max-w-2xl text-sm text-paper-faint">The interactive public experience uses a clearly labeled synthetic game. The underlying pipeline was tested locally on historical basketball data; public redistribution rights for the historical records have not been cleared.</p>
        </section>

        <section className="bg-ink-900 py-20" aria-labelledby="evidence">
          <div className="mx-auto max-w-[1280px] px-6">
            <Eyebrow>EVIDENCE</Eyebrow>
            <H2 id="evidence">Built on a foundation of trust</H2>
            <p className="mt-5 max-w-2xl text-lg text-paper-dim">Game events are normalized and checked before stories are generated. Numerical claims are computed by deterministic rules and linked to supporting events.</p>
            <div className="mt-10 flex flex-wrap gap-x-14 gap-y-8">
              <Stat n="1,227" of="/ 1,230" label="games pass every hard data check" scope="Full 2024-25 regular season, local run on historical play-by-play" />
              <Stat n="0" of="/ 363" label="story updates failed an independent recomputation" scope="Five selected games, 79 stories. A consistency check, not editorial review" />
              <Stat n="0" label="future events shown in the replay" scope="Automated tests plus browser checks on the same five games" />
            </div>
            <p className="mt-8 text-sm text-paper-faint">These checks show internal consistency. They do not show that producers would find the stories useful. <Link href="/method/" className="text-mint underline underline-offset-4">Methodology and limits</Link></p>
          </div>
        </section>

        <section className="mx-auto max-w-[1280px] px-6 py-16">
          <div className="flex flex-wrap gap-x-10 gap-y-3 text-lg">
            <Link href="/case-study/" className="text-mint underline underline-offset-4">Read the full case study</Link>
            <Link href="/about/" className="text-mint underline underline-offset-4">About me</Link>
          </div>
        </section>
      </main>
    </>
  );
}
