import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Diagram, Eyebrow, SiteFooter, SiteNav } from "@/components/Marketing";

export const metadata: Metadata = { title: "GameCompass: Rethinking game discovery through personalization", description: "A product case study on game discovery and personalization, supported by a working prototype. Independent; not affiliated with Amazon or Luna." };

const P = ({ children, first = false }: { children: ReactNode; first?: boolean }) => <p className={`${first ? "" : "mt-4"} text-lg leading-[1.7] text-[#C9CEE2]`}>{children}</p>;
const B = ({ children }: { children: ReactNode }) => <b className="text-warm">{children}</b>;
function Sec({ label, title, color, children }: { label: string; title: string; color?: string; children: ReactNode }) {
  return (
    <section className="grid gap-4 pt-14 md:grid-cols-[280px_1fr] md:gap-16 md:pt-16">
      <div><Eyebrow color={color}>{label}</Eyebrow><h2 className="mt-3 font-display text-[28px] font-bold leading-tight md:text-[30px]">{title}</h2></div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}
const Ul = ({ items }: { items: ReactNode[] }) => <ul className="mt-4 list-disc space-y-2 pl-6 text-[17px] leading-[1.7] text-[#C9CEE2]">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;
function Table({ head, rows, caption }: { head: string[]; rows: ReactNode[][]; caption: string }) {
  return (
    <div className="mt-5 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-[15px] text-[#C9CEE2]"><caption className="sr-only">{caption}</caption>
      <thead><tr className="border-b border-line text-[13px] uppercase tracking-[.06em] text-[#9AA1BC]">{head.map((h) => <th key={h} scope="col" className="py-2 pr-4 font-semibold">{h}</th>)}</tr></thead>
      <tbody>{rows.map((r, i) => <tr key={i} className="border-b border-[#20274a] align-top">{r.map((c, j) => <td key={j} className={`py-3 pr-4 leading-relaxed ${j === 0 ? "font-semibold text-warm" : ""}`}>{c}</td>)}</tr>)}</tbody></table></div>
  );
}
const Shot = ({ src, alt, cap }: { src: string; alt: string; cap: string }) => (
  <figure><div className="overflow-hidden rounded-[14px] border border-line bg-surface">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={src} alt={alt} loading="lazy" className="block h-auto w-full" /></div><figcaption className="mt-3 text-sm text-[#9AA1BC]">{cap}</figcaption></figure>
);

export default function CaseStudy() {
  return (
    <>
      <SiteNav active="case" />
      <main className="mx-auto max-w-[1120px] px-6 pb-8">
        <header className="pt-10 md:pt-14">
          <Eyebrow>Product case study</Eyebrow>
          <h1 className="mt-3.5 max-w-[900px] font-display text-[38px] font-extrabold leading-[1.06] tracking-tight sm:text-[56px]">GameCompass: Rethinking game discovery through personalization</h1>
          <p className="mt-5 max-w-[800px] text-xl leading-relaxed text-[#D3D7E8]">When I came across Amazon Luna’s ambition to make gaming accessible to more people, I started thinking about what accessibility means after someone has access to a game catalog. How do we help them find an experience they’ll genuinely enjoy, especially if they have little gaming history or are playing with others?</p>
          <p className="mt-4 max-w-[800px] text-lg leading-relaxed text-[#C9CEE2]">GameCompass gave me an opportunity to explore that question through a working product, bringing together customer experience, recommendation systems and the measurement of product impact. I am writing from the outside: I have not seen Luna’s data, catalog or roadmap, and nothing here claims to know what Luna does today.</p>
          <p className="mt-6 flex flex-wrap gap-3"><Link href="/demo" className="rounded bg-violet px-6 py-3 text-base font-extrabold text-ground hover:brightness-110">Try GameCompass →</Link><Link href="/behind" className="rounded border border-[#4a5280] px-5 py-3 text-base font-semibold hover:bg-raised">Full evaluation</Link></p>
        </header>

        <Sec label="1 · The customer problem" title="Discovery is a decision problem as much as a catalog problem">
          <P first>A new player may not know the genres or titles to search for. A returning player may want something unlike their usual choices. A group may have competing preferences and practical constraints. Finding a game is not the goal: playing one they enjoy, and coming back, is.</P>
          <Table caption="Customers and jobs to be done" head={["Audience", "Job to be done", "Product response"]} rows={[
            ["New or casual player", "Find a game without knowing titles or gaming jargon", "Plain-language discovery, short preference controls, clear reasons"],
            ["Returning player", "Find a relevant next game, not the same popular titles", "Adaptive recommendations from stated preferences and available history"],
            ["Family, friends or host", "Find a game that works for a shared occasion", "Game Night, verified group constraints, transparent eligibility"],
            ["Experienced player", "Discover something new without losing relevance", "Related titles, meaningful diversity, adjustable preferences"],
          ]} />
          <P>These are outside-in hypotheses, not findings from interviews with Luna customers.</P>
        </Sec>

        <Sec label="2 · The product vision" title="Start from the experience someone wants, not from the catalog">
          <P first>I wanted to explore discovery that begins with the experience someone is looking for, rather than requiring them to understand the catalog first. A shared personalization foundation could combine intent, preferences, catalog metadata and appropriate behavioral signals to support several discovery contexts. It should evolve with feedback, respect constraints and be reusable across experiences.</P>
          <div className="mt-6"><Diagram /></div>
          <P>The public prototype implements the solid boxes. The historical behavior signals were used only in private offline research. Cross-device reuse is an architecture opportunity; nothing here synchronizes across devices or integrates with Luna.</P>
        </Sec>

        <Sec label="3 · Where I would start and why" title="New-player discovery first" color="text-[#F0B07A]">
          <P first>Making a catalog available is only one part of accessibility. Helping someone identify a suitable first game is the next challenge, and it is also the cold-start problem: a new player has no history, and a newly added game has no plays. Recommenders trained on history have little to work with in both cases.</P>
          <P>The alternatives, and why I did not start with them:</P>
          <Ul items={[<><B>A popularity list</B> is an effective low-friction baseline. I would test against it before replacing it.</>, <><B>A deeply personalized home feed</B> may help returning players, but needs meaningful behavioral signals.</>, <><B>Intent-based discovery</B> lets someone say what they want right now, even with no history.</>, <><B>Game Night</B> explores group needs, but depends on reliable compatibility metadata.</>]} />
          <P>The strategy is to test the customer-value hypothesis first, and invest in more complex personalization where the evidence supports it. Every recommendation says why it appeared, so people can trust it and correct it, and so a team can check it.</P>
          <Ul items={[<><B>First:</B> validate whether intent-based discovery makes the first selection and first play easier.</>, <><B>Next:</B> improve signals and ranking only where incremental value is shown.</>, <><B>Expand:</B> group preferences and contextual recommendations.</>, <><B>Scale:</B> reuse across surfaces, once identity, consent and eligibility are validated.</>]} />
        </Sec>

        <Sec label="4 · The product experience" title="How context changes the result">
          <P first>These are screens from the working app, not mock-ups. You can try both flows yourself.</P>
          <div className="mt-6 grid gap-7 md:grid-cols-2">
            <Shot src="/screens/discover.jpg" alt="Discovery page showing what was understood from a search" cap="Discovery: describe what you feel like playing; the interpreted tags are shown and editable." />
            <Shot src="/screens/game-night.jpg" alt="Game Night page with group form and confirmed games" cap="Game Night: set the group and see only games the data confirms." />
          </div>
          <Ul items={[<>A new player describes what they want, or picks games they like. A phrase such as “relaxing, with friends” is read by keyword rules first. If nothing matches (for example “an emo game”), a small language model chooses tags from this catalog’s own list, and the page labels that as an AI guess.</>, <>The interpreted preferences appear as a compact row of chips that can be removed; play-style requirements are marked “required”. Eligible games are retrieved and ranked by the public recommender. Each pick lists its reason.</>, <>Liking or skipping a game changes the results immediately. Preferences are stored only in the browser and can be reset.</>, <>In Game Night, the group size, same-room or online play and age rating are hard filters. A game appears only if the data confirms it, and the page says when it cannot tell.</>]} />
          <p className="mt-6 flex flex-wrap gap-3"><Link href="/demo" className="rounded bg-violet px-6 py-3 text-base font-extrabold text-ground hover:brightness-110">Try discovery →</Link><Link href="/game-night" className="rounded border border-[#4a5280] px-5 py-3 text-base font-semibold hover:bg-raised">Try Game Night</Link></p>
        </Sec>

        <Sec label="5 · The personalization foundation" title="What actually runs">
          <Ul items={[<><B>Catalog normalization:</B> 1,214 Wikidata games, with genres, release dates and the play modes that are recorded.</>, <><B>Intent signals:</B> keyword rules, with a bounded language-model fallback that can only choose existing tags.</>, <><B>Eligibility and retrieval:</B> hard filters first, then candidates by content similarity and a popularity measure.</>, <><B>Ranking:</B> a content-based score with a diversity step, and evidence-based reasons. No language model is involved in ranking.</>, <><B>Reusable interface:</B> one typed recommend request and response behind the discovery page, the game page and Game Night.</>]} />
          <P>Two things to keep apart. The <B>public recommender</B> is content-based: it has no play data and does not use the Steam research data. Its weights are untuned, and its popularity signal is Wikipedia notability, not how many people play a game. The <B>offline benchmark</B> ran on private historical Steam data and compared popularity, content, collaborative and hybrid approaches. The engine was written in Python, ported to TypeScript, and checked against saved test cases.</P>
        </Sec>

        <Sec label="6 · Decisions and trade-offs" title="What I chose, and why it matters">
          <Table caption="Product decisions and why they matter" head={["Decision", "Why it matters"]} rows={[
            ["Start with intent and explicit preferences", "Enables discovery without much history."],
            ["Compare against popularity", "Tests whether extra complexity actually helps."],
            ["Make interpreted preferences editable", "Lets people correct a misunderstanding and stay in control."],
            ["Enforce verified Game Night constraints", "Relevance must not override compatibility. Unknown is never treated as a match."],
            ["Explain each recommendation", "Supports trust without implying a calibrated probability."],
            ["Keep private research apart from the public catalog", "Respects data rights and avoids claiming the demo uses behavior it does not have."],
          ]} />
          <P>Limits that came with these choices: in this catalog, same-room play is recorded for only 8 of 1,214 games and online play for 2, so Game Night often returns few or no confirmed games. For a team with better data, that is a product problem to solve, not a side task.</P>
        </Sec>

        <Sec label="7 · Evaluation" title="What the offline test showed" color="text-warn">
          <P first>I compared approaches offline on historical Steam reviews (UCSD research release, 2010 to January 2018), training on data up to June 2017 and testing after September 2017, a metric chosen before the results (NDCG@10), 2,000 sampled users per cohort and the full candidate universe. For returning players, the popularity baseline scored 0.038, the collaborative model 0.034 and the hybrid 0.031, with overlapping confidence intervals. The content-only model scored 0.016.</P>
          <P>The comparison did not establish an improvement over the popularity baseline for returning players. That is not proof that they are equivalent. Rather than assuming more sophisticated personalization is better, I would investigate where it adds value, including players with sparse history and specific discovery contexts. For new players only popularity is possible, which scored 0.065. For newly added games, the hybrid scored zero until I reserved one slot for a content match, which lifted it to 0.005; that still trails the content-only model at 0.011.</P>
          <P>I also ran a small smoke test on the search wording: 40 phrases, rated by me. 27 gave sensible results, 4 were weak, 3 missed and 6 correctly returned no match. It also exposed a ranking defect, where tag matches did not reliably decide the results (“racing” returned Grand Theft Auto V first), which I fixed. That was my own judgement on a small sample, not a measured accuracy.</P>
          <P>These results come from private data that is not part of the public site, and they say nothing about online engagement, first play or retention. The full method, cohorts, limits and the results that went against me are on the <Link href="/behind" className="underline underline-offset-4">Evaluation page</Link>.</P>
        </Sec>

        <Sec label="8 · Measuring product impact" title="Getting people to games they want to play and return to">
          <P first>The objective is not recommendation clicks. These are proposed measures; the prototype does not stream games and cannot measure play or retention. A like, a detail view or a demo selection is not first play.</P>
          <Table caption="Proposed product measures" head={["Objective", "Proposed measure"]} rows={[
            ["Reduce discovery friction", "Time from discovery exposure to first game selection; time to first successful play where instrumented"],
            ["Improve activation", "First successful play rate within a predeclared window after eligible discovery exposure"],
            ["Improve relevance", "Recommendation-to-play conversion at a defined attribution scope"],
            ["Sustain engagement", "Repeat play and return rate over set intervals (for example day 7), read alongside meaningful play"],
            ["Expand discovery", "Catalog coverage, new-title activation, concentration and diversity of exposure"],
            ["Maintain quality and trust", "Eligibility violations, no-result rate, dismiss and hide rate, latency, customer feedback"],
          ]} />
          <P>For Game Night I would also look at time to reach group consensus and actual group play starts, not an unvalidated suitability score.</P>
        </Sec>

        <Sec label="9 · How I would validate it" title="From observation to a real experiment">
          <ol className="mt-4 list-decimal space-y-3 pl-6 text-[17px] leading-[1.7] text-[#C9CEE2]">
            <li>Observe new and casual users in an existing discovery experience: terminology, choice overload, selection barriers.</li>
            <li>Usability-test intent-based discovery and Game Night with representative users. A small sample can surface problems; it cannot show business impact.</li>
            <li>Use offline comparisons to filter promising approaches and see cohort trade-offs.</li>
            <li>In a real product, run a controlled online experiment once instrumentation exists.</li>
          </ol>
          <P><B>Proposed online test:</B> compare the existing discovery or popularity experience with an intent-aware personalized one. Randomize at a stable account level. Predefine eligibility, exposure, attribution, the primary first-play metric, guardrails and the follow-up interval, and size the test from the observed baseline, variance and minimum detectable effect. I have not run this test.</P>
        </Sec>

        <Sec label="10 · What comes next" title="Questions I would explore with a real team" color="text-warn">
          <Ul items={["Where do new and returning players find discovery hardest, and how is first play measured today?", "Which customer, content and contextual signals are available with consent and enough quality?", "In which cohorts does personalization beat simpler discovery, and what quality, cost and latency trade-offs are acceptable?", "How does Game Night differ from individual discovery in needs, eligibility and success measures?"]} />
          <p className="mt-8 flex flex-wrap gap-3"><Link href="/demo" className="inline-block rounded bg-violet px-7 py-4 text-[17px] font-extrabold text-ground hover:brightness-110">Try GameCompass →</Link><Link href="/about" className="inline-block rounded border border-[#4a5280] px-6 py-4 text-[17px] font-semibold hover:bg-raised">About me</Link></p>
        </Sec>

        <Sec label="11 · Sources and disclosures" title="Methodology and limits" color="text-[#9AA1BC]">
          <Ul items={[<>The public demo uses 1,214 games from Wikidata (CC0) and Wikimedia Commons images with their authors credited. It has no gameplay data.</>, <>The Steam research data (UCSD) has no stated license, so it stays private. Its results are reported; the data is not published.</>, <>Metadata can be incomplete for multiplayer and age ratings. Unknown is never treated as compatible, age-appropriate or available.</>, <>The language-model search fallback was not evaluated offline. It uses a small hosted model, limited per visitor.</>, <>I used generative AI throughout, from exploring ideas to implementation and testing. I directed the vision, made the decisions and reviewed the output.</>]} />
          <P>GameCompass is an independent portfolio project. It is not affiliated with Amazon Luna or any game publisher, it is not a live cloud-gaming service, and it makes no claim about Luna’s catalog, customers or results. Offline results do not establish online customer or business impact.</P>
        </Sec>
      </main>
      <SiteFooter />
    </>
  );
}
