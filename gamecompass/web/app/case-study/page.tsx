import Link from "next/link";
import type { Metadata } from "next";
import type { ReactNode } from "react";
import { Eyebrow, SiteFooter, SiteNav } from "@/components/Marketing";

export const metadata: Metadata = { title: "Case study: how I’d think about game discovery for Amazon Luna", description: "An outside-in product perspective on game discovery and personalization, with a working prototype. Independent; not affiliated with Amazon or Luna." };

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
function Idea({ n, title, color, featured = false, rows }: { n: string; title: string; color: string; featured?: boolean; rows: [string, string][] }) {
  return (
    <article className={`mt-5 rounded-[20px] p-6 sm:p-8 ${featured ? "border border-[#4a3568] bg-[linear-gradient(135deg,#1E2440,#261A35)]" : "bg-surface"}`}>
      <div className="flex items-baseline gap-4"><span className="text-[15px] font-extrabold" style={{ color }}>{n}</span><h3 className={`font-display font-bold leading-tight ${featured ? "text-[26px] sm:text-[28px]" : "text-2xl"}`}>{title}</h3></div>
      <dl className="mt-4">{rows.map(([k, v]) => (<div key={k} className="grid gap-1 border-t border-[#20274a] py-3 sm:grid-cols-[120px_1fr] sm:gap-5"><dt className="text-[13px] font-semibold uppercase tracking-[.06em] text-[#9AA1BC]">{k}</dt><dd className="text-base leading-relaxed text-[#C3C9DD]">{v}</dd></div>))}</dl>
    </article>
  );
}
const Ul = ({ items }: { items: ReactNode[] }) => <ul className="mt-4 list-disc space-y-2 pl-6 text-[17px] leading-[1.7] text-[#C9CEE2]">{items.map((x, i) => <li key={i}>{x}</li>)}</ul>;

export default function CaseStudy() {
  return (
    <>
      <SiteNav active="case" />
      <main className="mx-auto max-w-[1120px] px-6 pb-8">
        <header className="pt-10 md:pt-14">
          <Eyebrow>Case study</Eyebrow>
          <h1 className="mt-3.5 max-w-[900px] font-display text-[38px] font-extrabold leading-[1.06] tracking-tight sm:text-[56px]">How I’d think about game discovery for Amazon Luna</h1>
          <p className="mt-5 max-w-[760px] text-xl leading-relaxed text-[#D3D7E8]">An outside-in product perspective, with a working prototype to test the ideas.</p>
        </header>

        <Sec label="Why I wrote this" title="Accessibility, seen through discovery">
          <P first>When I came across Amazon Luna’s mission to make gaming accessible to more people, I started thinking about accessibility from a discovery perspective. How do we help people find games they’ll genuinely enjoy, especially those who don’t necessarily consider themselves gamers? GameCompass gave me an opportunity to explore that question through a working prototype, bringing together my interests in product development, behavioral analytics, personalization and AI.</P>
          <P>I’m writing from the outside. I have not seen Luna’s data, catalog or roadmap, so nothing here claims to know what Luna does today. These are questions and hypotheses, and the prototype lets me test some of them instead of only describing them.</P>
        </Sec>

        <Sec label="The thread" title="Finding a game is not the goal. Playing one you enjoy, and coming back, is.">
          <P first>A good discovery experience is not one with many clicks on recommendations. It is one where someone starts a game they like and returns to play again. So every idea below is judged by <B>first play</B> and <B>return</B>, not by how many suggestions were viewed.</P>
        </Sec>

        <Sec label="The central challenge" title="How do we understand someone before they have played their first game?">
          <P first>A person who is new to gaming, or new to the service, has no history. A game that was just added has no plays. Recommenders trained on history have very little to go on for both, and these are the people the accessibility mission is about.</P>
          <Idea n="01" title="Cold start: new players and new games" color="#F0B07A" featured rows={[
            ["The idea", "Start from what the person tells us, such as a mood or a couple of games they like, instead of waiting for history. Show a clearly labelled starting list until we know more, and learn from the first likes and skips. For new games, reserve one slot for a content match so they can be found at all."],
            ["What I built", "A starting list that says it is not personalised, a search by mood, like and skip buttons that change results at once, and one reserved slot for a new title."],
            ["What I found", "For new players, only the popularity list is possible, because there is nothing else to personalise from. It scored 0.065 in my test. For new games, the hybrid scored zero until I added the reserved slot, which lifted it to 0.005. That still trails the content-only model at 0.011, and it costs a slot that would hold a likelier pick."],
            ["How I’d measure", "First-play rate and time to first play for new accounts, and for newly added games. Then return in the first week."],
            ["Risk", "People who tell us little get generic results. Asking for too much up front can also push casual players away."],
          ]} />
        </Sec>

        <Sec label="Supporting ideas" title="Three ways to build on that">
          <Idea n="02" title="Plain-language discovery, to reduce friction for casual players" color="#8B7CF6" rows={[
            ["The problem", "Search by title or genre needs vocabulary that people who don’t think of themselves as gamers may not have."],
            ["The idea", "Let people say what they feel like, such as “relaxing, with friends”, show how it was understood, and let them change it. The point is less effort for the player, not AI for its own sake."],
            ["What I built", "A search box and an editable “what I understood” row. Keyword rules read the phrase first. When they find nothing (for example “an emo game”), a small language model maps the phrase onto tags that exist in this catalog, and the page says so. The model only picks tags; the ranking is ordinary, non-AI code. When a mood has no matching tag, related genres are used and flagged as a guess."],
            ["How I’d measure", "Time from landing to first play, and how often people have to edit or remove the interpretation."],
            ["Risk", "Mood is rarely a data field. Without the metadata, this needs tagging work behind it."],
          ]} />
          <Idea n="03" title="Game Night: personalization beyond the individual" color="#C4BAFF" rows={[
            ["The idea", "Most personalization is about one person. Choosing for a group is different: the right game depends on everyone at the table, the room, and the rules. It is a chance to personalize for a shared moment."],
            ["What I built", "A Game Night mode with filters for people, same room or online, and age rating. It lists only games whose details are recorded, shows the evidence, and says when it can’t tell."],
            ["How I’d measure", "Share of group sessions that end in a game being played, and whether the group plays together again."],
            ["Risk", "The mode is only as good as the metadata. In my test catalog, same-room play is recorded for 8 of 1,214 games. For a team like Luna’s, that data is a product problem, not a side task."],
          ]} />
          <Idea n="04" title="A reusable personalization service, not a one-off feature" color="#8B7CF6" rows={[
            ["The idea", "If discovery is built once as a service with one clear request and response, any surface, such as a home screen, a game page or a group mode, can use it without its own ranking rules. That is how personalization scales across products and devices."],
            ["What I built", "One recommendation engine behind the discovery page, the game page and Game Night, with a typed request and response. It was written in Python, ported to TypeScript, and checked against saved test cases so both give the same answers."],
            ["How I’d measure", "How many surfaces use it without custom work, response time, and how much ranking logic can be removed from individual screens."],
            ["Risk", "Different surfaces want different things. I did not build cross-device identity or run this at scale, so this shows the design, not the proof."],
          ]} />
        </Sec>

        <Sec label="A principle" title="Every recommendation says why" color="text-[#9AA1BC]">
          <P first>This is not a feature on its own. It is how I want everything above to behave. Each pick carries a plain reason, and says when it is not personalised. It builds trust with the player and makes the system easier for a team to check. The risk is wording that sounds more confident than the signal, so it has to stay honest.</P>
        </Sec>

        <Sec label="How I’d prioritise" title="Fix the foundations first">
          <P first>Cold start and plain-language search both depend on metadata that has to exist: moods, play modes, player counts, ratings. So the first step would be to check how complete it is, before building more ranking.</P>
          <Ul items={[<><B>First:</B> audit metadata coverage, and define the shared service contract.</>, <><B>Then:</B> the cold-start path and plain-language search, on a small slice of traffic.</>, <><B>Later:</B> Game Night, once group-play data is reliable.</>]} />
        </Sec>

        <Sec label="How I’d test it for real" title="An online experiment, not offline scores">
          <P first>Offline scores show how rankings compare on old data. They can’t show whether people play more. A real test would assign accounts to the current discovery experience or the new one, and compare how many start a game within a set time, then how many return within a week. I’d watch guardrails: load time, empty results, content rule violations, and how often people dismiss picks. I have not run this. The plan is written down. For the offline results, see the <Link href="/behind" className="underline underline-offset-4">Evaluation page</Link>.</P>
        </Sec>

        <Sec label="What I’d want to learn" title="Questions for the team" color="text-warn">
          <Ul items={["What signals exist today across devices, and how reliable are they?", "How complete is catalog metadata for play modes, player counts and ratings?", "What is the latency and cost budget for anything that uses generative AI?", "Where do people give up today, and how do you know?"]} />
        </Sec>

        <Sec label="Limits" title="What this is not" color="text-[#9AA1BC]">
          <P first>It is an independent prototype built with generative AI under my direction. It is not an Amazon Luna product, it does not stream games, and it makes no claim about Luna’s catalog, customers or results. The public demo has no play data and hasn’t been tested offline. Offline results do not establish online customer or business impact.</P>
          <p className="mt-8"><Link href="/demo" className="inline-block rounded bg-violet px-7 py-4 text-[17px] font-extrabold text-ground hover:brightness-110">Try the demo →</Link></p>
        </Sec>
      </main>
      <SiteFooter />
    </>
  );
}
