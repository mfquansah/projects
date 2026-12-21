import Link from "next/link";
import type { Metadata } from "next";
import { GameArt } from "@/components/GameArt";
import { Diagram, Eyebrow, SiteFooter, SiteNav, repoUrl } from "@/components/Marketing";

export const metadata: Metadata = { title: "GameCompass: Reimagining game discovery through intelligent personalization", description: "An independent prototype for game discovery and personalization, with a case study and honest test results. Not affiliated with Amazon or Luna." };

const Step = ({ t, d, c }: { t: string; d: string; c: string }) => (
  <div className="rounded-[16px] bg-surface p-5"><div className="text-[15px] font-extrabold" style={{ color: c }}>{t}</div><p className="mt-2 text-base leading-relaxed text-[#C3C9DD]">{d}</p></div>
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
            <h1 className="mt-4 font-display text-[40px] font-extrabold leading-[1.06] tracking-tight sm:text-[60px]">Reimagining game discovery through intelligent personalization</h1>
            <p className="mt-6 text-lg leading-relaxed text-[#D3D7E8] sm:text-xl">An exploration of how personalized discovery can make gaming more accessible, helping people find experiences that match their interests, circumstances and the people they want to play with.</p>
            <div className="mt-9 flex flex-wrap gap-3.5">
              <Link href="/demo" className="rounded bg-violet px-7 py-4 text-[17px] font-extrabold text-ground hover:brightness-110">Try GameCompass →</Link>
              <Link href="/case-study" className="rounded border border-[#4a5280] px-6 py-4 text-[17px] font-semibold hover:bg-raised">Explore the case study</Link>
            </div>
            <p className="mt-5 text-sm text-[#9AA1BC]">Independent product exploration by Michael Quansah.</p>
          </div>
        </section>
      </div>

      <main className="mx-auto max-w-[1120px] px-6">
        <section aria-labelledby="mot-h" className="grid gap-4 md:grid-cols-[280px_1fr] md:gap-16"><div><Eyebrow><span id="mot-h">Motivation</span></Eyebrow><h2 className="mt-3 font-display text-[28px] font-bold leading-tight">Making gaming more accessible</h2></div>
          <div className="space-y-4 text-lg leading-[1.7] text-[#C9CEE2]">
            <p>When I came across Amazon Luna’s mission to make gaming accessible to more people, I started thinking about accessibility from a discovery perspective.</p>
            <p>What if the challenge isn’t just making games available, but helping people find games they will genuinely enjoy, particularly those who don’t necessarily consider themselves gamers?</p>
            <p>GameCompass explores that question.</p>
          </div></section>

        <section className="mt-20 grid gap-6 md:grid-cols-[280px_1fr] md:gap-16" aria-labelledby="vis-h"><div><Eyebrow><span id="vis-h">Product vision</span></Eyebrow><h2 className="mt-3 font-display text-[28px] font-bold leading-tight">From browsing games to finding experiences</h2></div>
          <div><Diagram /><p className="mt-5 text-[17px] leading-relaxed text-[#C3C9DD]">One reusable personalization foundation could support different discovery experiences. It should respond to what someone wants in a particular moment, not only to what they have played before. Using it across devices is an opportunity, not something I built.</p></div></section>

        <section className="mt-20 grid gap-6 md:grid-cols-[280px_1fr] md:gap-16" aria-labelledby="strat-h"><div><Eyebrow><span id="strat-h">Product strategy</span></Eyebrow><h2 className="mt-3 font-display text-[28px] font-bold leading-tight">Where I would start</h2></div>
          <div><p className="text-lg leading-[1.7] text-[#C9CEE2]">Help new players discover something worth playing, check which personalization capabilities add value, and extend that foundation to other contexts.</p>
            <div className="mt-6 grid gap-4 sm:grid-cols-3">
              <Step t="First" d="Reduce friction for new players." c="#F0B07A" /><Step t="Next" d="Test and improve adaptive recommendations." c="#8B7CF6" /><Step t="Expand" d="Explore shared choices and reusable discovery across surfaces." c="#C4BAFF" />
            </div>
            <p className="mt-6"><Link href="/case-study" className="font-semibold text-lav underline underline-offset-4">Read the strategic rationale in the case study →</Link></p></div></section>

        <section className="mt-20" aria-labelledby="shots-h"><Eyebrow><span id="shots-h">What I built</span></Eyebrow>
          <h2 className="mt-3 font-display text-[28px] font-bold leading-tight">Making the vision tangible</h2>
          <p className="mt-3 max-w-[760px] text-lg leading-[1.7] text-[#C9CEE2]">A working game discovery prototype that turns everyday preferences into recommendations, helps groups identify suitable games, and explains why each result appeared. It does not stream or launch games.</p>
          <div className="mt-7 grid gap-7 md:grid-cols-2">
            <Shot src="/screens/discover.jpg" alt="Discovery page with a puzzle search, the chips showing what was understood, and the first pick" cap="Discovery: describe what you feel like playing and refine the interpreted preferences." />
            <Shot src="/screens/game-night.jpg" alt="Game Night page with the group form and the list of games confirmed by the catalog" cap="Game Night: say who is playing and see games that match the available compatibility data." />
          </div>
          <p className="mt-6"><Link href="/demo" className="inline-block rounded bg-violet px-7 py-4 text-[17px] font-extrabold text-ground hover:brightness-110">Try GameCompass →</Link></p>
        </section>

        <section className="mt-20 grid gap-6 md:grid-cols-[280px_1fr] md:gap-16" aria-labelledby="learned-h"><div><Eyebrow color="text-warn"><span id="learned-h">What I learned</span></Eyebrow><h2 className="mt-3 font-display text-[28px] font-bold leading-tight">Personalization has to earn its place.</h2></div>
          <div><p className="text-lg leading-[1.7] text-[#C9CEE2]">In my offline comparison on historical Steam data, the personalized approaches did not show an improvement over a simple popularity list for returning players. The differences were within the margin of error, which is not proof that the approaches are equal. I would focus next on the places where personalization could add measurable value, such as players with little history and specific discovery contexts.</p>
            <p className="mt-5"><Link href="/behind" className="font-semibold text-lav underline underline-offset-4">See the full evaluation →</Link></p></div></section>

        <section className="mt-20 grid gap-6 md:grid-cols-[280px_1fr] md:gap-16"><div><Eyebrow>Data note</Eyebrow></div>
          <p className="text-[17px] leading-relaxed text-[#C3C9DD]">The public experience uses 1,214 games from Wikidata (CC0), with credited Wikimedia Commons images where a free-licensed one exists. It contains no gameplay data. The historical Steam data was used only in private research, because no license is stated, and it is not part of the public site. Where a detail such as co-op or age rating isn’t recorded, the demo says so instead of guessing. The prototype does not represent Amazon Luna’s catalog. <a href={repoUrl} className="underline underline-offset-4">Source code</a>.</p></section>
      </main>
      <SiteFooter />
    </>
  );
}
