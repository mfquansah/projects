import Link from "next/link";
import type { Metadata } from "next";
import { GameArt } from "@/components/GameArt";
import { Eyebrow, SiteFooter, SiteNav, repoUrl } from "@/components/Marketing";

export const metadata: Metadata = { title: "GameCompass: a game recommender that explains its picks", description: "An independent prototype for game discovery and personalization, with a case study and honest test results. Not affiliated with Amazon or Luna." };

const Card = ({ n, t, d, c }: { n: string; t: string; d: string; c: string }) => (
  <div className="rounded-[20px] bg-surface p-7"><div className="text-[15px] font-extrabold" style={{ color: c }}>{n}</div><h3 className="mb-2 mt-2.5 font-display text-[23px] font-bold leading-tight">{t}</h3><p className="text-base leading-relaxed text-[#B7BDD3]">{d}</p></div>
);
const Learned = ({ t, d, c }: { t: string; d: string; c: string }) => (
  <div><div className="mb-4 h-1 w-10" style={{ background: c }} /><h3 className="font-display text-[22px] font-bold leading-snug">{t}</h3><p className="mt-2.5 text-[17px] leading-relaxed text-[#C3C9DD]">{d}</p></div>
);
const Shot = ({ src, alt, cap }: { src: string; alt: string; cap: string }) => (
  <figure><div className="overflow-hidden rounded-[14px] border border-line bg-surface">{/* eslint-disable-next-line @next/next/no-img-element */}<img src={src} alt={alt} loading="lazy" className="block h-auto w-full" /></div><figcaption className="mt-3 text-sm text-[#9AA1BC]">{cap}</figcaption></figure>
);

export default function Overview() {
  return (
    <>
      <div className="relative overflow-hidden">
        <div aria-hidden className="pointer-events-none absolute -left-20 top-4 flex origin-center -rotate-6 scale-110 flex-col gap-4 opacity-50">
          {[0, 1, 2].map((r) => (
            <div key={r} className="flex gap-4" style={{ marginLeft: -60 * r }}>
              {Array.from({ length: 11 }, (_, i) => (<div key={i} className="h-[210px] w-[150px] flex-none overflow-hidden rounded-[14px]"><GameArt id={`wall-${r}-${i}`} genre={`g${(r * 5 + i) % 8}`} className="h-full w-full" /></div>))}
            </div>
          ))}
        </div>
        <div aria-hidden className="absolute inset-0 bg-[linear-gradient(90deg,#0E1220_18%,rgba(14,18,32,.6)_55%,rgba(14,18,32,.2)_100%)] max-md:bg-[rgba(14,18,32,.8)]" />
        <div aria-hidden className="absolute inset-x-0 bottom-0 h-48 bg-[linear-gradient(0deg,#0E1220,rgba(14,18,32,0))]" />
        <SiteNav active="overview" overlay />
        <section className="relative mx-auto max-w-[1120px] px-6 pb-24 pt-16 md:pt-24">
          <div className="max-w-[720px]">
            <Eyebrow>Independent product exploration</Eyebrow>
            <h1 className="mt-4 font-display text-[40px] font-extrabold leading-[1.06] tracking-tight sm:text-[60px]">A game recommender that explains its picks</h1>
            <p className="mt-6 text-lg leading-relaxed text-[#D3D7E8] sm:text-xl">GameCompass is a working prototype. You describe a mood or choose games you like, and it suggests games and says why. A second mode helps a group pick something to play together. I built it to practise the product side of recommendations: what data you can use, how to test it, and how to report results that are mixed.</p>
            <div className="mt-9 flex flex-wrap gap-3.5">
              <Link href="/demo" className="rounded bg-violet px-7 py-4 text-[17px] font-extrabold text-ground hover:brightness-110">Try the demo →</Link>
              <Link href="/case-study" className="rounded border border-[#4a5280] px-6 py-4 text-[17px] font-semibold hover:bg-raised">Read the case study</Link>
            </div>
          </div>
        </section>
      </div>

      <main className="mx-auto max-w-[1120px] px-6">
        <section aria-labelledby="demo-h"><Eyebrow><span id="demo-h">What you can do in the demo</span></Eyebrow>
          <div className="mt-5 grid gap-6 md:grid-cols-3">
            <Card n="01" t="Describe a mood" d="Type something like “relaxing, with friends”. The demo shows which genres it matched and lets you remove any of them." c="#8B7CF6" />
            <Card n="02" t="Plan a Game Night" d="Choose how many people, same room or online, and an age rating. It lists only games whose details are recorded, and says when it can’t tell." c="#F0B07A" />
            <Card n="03" t="See why a game was picked" d="Every suggestion lists its reason. A separate page explains how the system works and how it was tested." c="#C4BAFF" />
          </div>
        </section>

        <section className="mt-14" aria-labelledby="shots-h"><Eyebrow><span id="shots-h">From the demo</span></Eyebrow>
          <div className="mt-5 grid gap-7 md:grid-cols-2">
            <Shot src="/screens/discover.jpg" alt="Discovery page with a puzzle search, the chips showing what was understood, and the first pick" cap="Discovery: the search shows what it understood and lets you edit it." />
            <Shot src="/screens/game-night.jpg" alt="Game Night page with the group form and the list of games confirmed by the catalog" cap="Game Night: the filters, and how many games the data confirms." />
          </div>
        </section>

        <section className="mt-20" aria-labelledby="learned-h"><Eyebrow color="text-warn"><span id="learned-h">What I learned</span></Eyebrow>
          <div className="mt-6 grid gap-10 md:grid-cols-3">
            <Learned c="#8B7CF6" t="Test against the simplest option" d="I compared the personalised version with a plain list of popular games. For returning players the two scored about the same, so I could not claim personalisation helped." />
            <Learned c="#C4BAFF" t="Write the test plan first" d="I fixed the dates and the measure before seeing any results, so I could not shape the test to look good. I report the results that went against me." />
            <Learned c="#F0B07A" t="Say what was not tested" d="The public demo has no play data, so it has not been tested this way. The site says so, and says where details such as co-op or age rating are missing." />
          </div>
          <p className="mt-8"><Link href="/behind" className="font-semibold text-lav underline underline-offset-4">See the full results on the Evaluation page →</Link></p>
        </section>

        <section className="mt-20 grid gap-12 md:grid-cols-2">
          <div><Eyebrow>The data</Eyebrow><p className="mt-3 text-[17px] leading-relaxed text-[#C3C9DD]">The Steam research data has no stated license, so it stays private and is not part of the public site. The demo runs on 1,214 games from Wikidata (CC0). Images come from Wikimedia Commons with their authors credited. Where a detail such as co-op or age rating isn’t recorded, the demo says so instead of guessing.</p></div>
          <div><Eyebrow>How this was built</Eyebrow><p className="mt-3 text-[17px] leading-relaxed text-[#C3C9DD]">I used generative AI throughout, from exploring ideas to writing code and testing. I set the scope and the rules, made the decisions, and reviewed what it produced. GameCompass is an independent prototype. It is not an Amazon Luna product and does not stream games. <a href={repoUrl} className="underline underline-offset-4">Source code</a>.</p></div>
        </section>
      </main>
      <SiteFooter />
    </>
  );
}
