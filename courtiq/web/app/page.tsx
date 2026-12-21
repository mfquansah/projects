"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { IndexEntry } from "@/lib/types";
import { dateLabel, loadCatalog } from "@/lib/catalog";
import SiteHeader from "@/components/SiteHeader";

/** Points scored per game minute, both teams combined, from a game file's events. Decorative: it does not reveal who won. */
function perMinute(events: { elapsed_s: number; points: number | null }[]): number[] {
  const m: number[] = [];
  for (const e of events) { if (!e.points) continue; const i = Math.floor(e.elapsed_s / 60); m[i] = (m[i] ?? 0) + e.points; }
  return Array.from({ length: m.length }, (_, i) => m[i] ?? 0);
}
const FALLBACK = [6, 9, 12, 8, 14, 10, 7, 11, 13, 9, 15, 12, 8, 10, 14, 11, 9, 13, 16, 12, 10, 14, 11, 15];

function Bars({ values }: { values: number[] }) {
  const max = Math.max(...values, 1), n = values.length, step = 700 / n;
  return (
    <svg viewBox="0 0 700 560" aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 hidden h-auto w-[36%] max-w-[560px] opacity-90 lg:block">
      {values.map((v, i) => (i % 4 === 0
        ? <rect key={i} x={i * step + step / 2 - 1} y={0} width={2} height={560} fill="#6df2c9" opacity={0.4} />
        : <rect key={i} x={i * step} y={560 - (v / max) * 520} width={step * 0.55} height={(v / max) * 520} fill="#6df2c9" />))}
    </svg>
  );
}

const Eyebrow = ({ children }: { children: React.ReactNode }) => <p className="text-sm tracking-[0.14em] text-mint">{children}</p>;
const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="mt-3 max-w-3xl text-4xl font-light leading-[1.05] tracking-tight sm:text-5xl">{children}</h2>;
const Stat = ({ n, of, label }: { n: string; of?: string; label: string }) => (
  <div>
    <div className="text-5xl font-light tracking-tight text-mint">{n}{of && <span className="ml-1 text-2xl text-paper-faint">{of}</span>}</div>
    <p className="mt-2 max-w-[15rem] text-[15px] text-paper-dim">{label}</p>
  </div>
);

export default function Landing() {
  const [games, setGames] = useState<IndexEntry[] | null>(null);
  const [bars, setBars] = useState<number[]>(FALLBACK);
  useEffect(() => { loadCatalog().then(setGames).catch(() => setGames([])); }, []);
  useEffect(() => {
    if (!games?.length) return;
    fetch(`/${games[0].base ?? "games"}/${games[0].game_id}.json`).then((r) => (r.ok ? r.json() : Promise.reject())).then((g) => { const v = perMinute(g.events); if (v.length > 8) setBars(v); }).catch(() => {});
  }, [games]);
  const flagship = games?.[0];
  const demoHref = flagship ? `/game/?id=${flagship.game_id}` : undefined;
  const hasReal = !!games?.some((g) => !g.synthetic);
  return (
    <>
      <SiteHeader demoHref={demoHref} />
      <main>
        {/* 1. Frame the product before any demo */}
        <div className="relative overflow-hidden">
          <Bars values={bars} />
          <section className="relative mx-auto max-w-[1280px] px-6 pb-20 pt-16 sm:pt-24">
            <Eyebrow>INDEPENDENT PRODUCT EXPLORATION · BASKETBALL DATA</Eyebrow>
            <h1 className="mt-5 max-w-4xl text-6xl font-light leading-[0.95] tracking-[-0.04em] sm:text-8xl">What if a game could tell you its <span className="font-normal text-mint">story</span> as it happens?</h1>
            <p className="mt-8 max-w-2xl text-xl leading-relaxed text-paper-dim">CourtIQ is a prototype of a basketball data product. It reads play-by-play, finds the moments that changed a game, ranks them and attaches the evidence to every one. I designed it, directed generative AI to build it, and checked what it produced.</p>
            <div className="mt-9 flex flex-wrap items-center gap-x-8 gap-y-4">
              <Link href="/case-study/" className="bg-mint px-8 py-4 text-lg font-medium text-ink-950 hover:brightness-110">Read the case study</Link>
              {demoHref && <Link href={demoHref} className="text-lg text-mint underline underline-offset-4">Then try the live demo</Link>}
              <Link href="/method/" className="text-lg text-paper-dim underline underline-offset-4 hover:text-paper">How it works</Link>
            </div>
            <dl className="mt-14 flex flex-wrap gap-x-10 gap-y-6 border-t border-ink-700 pt-8 text-sm lg:max-w-[58%]">
              {[["Role", "Product owner and designer; AI builds under my direction"], ["Scope", "Data pipeline, story engine, replay UI, verification"], ["Status", "Working prototype; public demo is synthetic"]].map(([k, v]) => (
                <div key={k} className="max-w-[18rem]"><dt className="text-xs tracking-[0.12em] text-paper-faint">{k.toUpperCase()}</dt><dd className="mt-1 text-paper-dim">{v}</dd></div>))}
            </dl>
          </section>
        </div>

        {/* 2. The problem and who it is for */}
        <section className="bg-ink-900 py-20" aria-labelledby="problem">
          <div className="mx-auto max-w-[1280px] px-6">
            <Eyebrow>THE PROBLEM</Eyebrow>
            <h2 id="problem" className="mt-3 max-w-3xl text-4xl font-light leading-[1.05] tracking-tight sm:text-5xl">A box score says what happened. Nobody has time to find out what changed.</h2>
            <p className="mt-5 max-w-2xl text-lg leading-relaxed text-paper-dim">Play-by-play records every event but ranks none of them. Three audiences need the same thing in different forms.</p>
            <ul className="mt-10 grid gap-5 sm:grid-cols-3">
              {[["BROADCAST PRODUCER", "Find an accurate story fast enough to use on air", "A ranked feed with an on-air line and the plays that prove it."],
                ["ANALYST", "See how performance shifted, and check the evidence", "Shot charts and player lines that follow the replay clock."],
                ["DATA PROVIDER", "Build the intelligence once, reuse it across products", "One verified event foundation behind stories, stats and charts."]].map(([k, t, d]) => (
                <li key={k} className="border border-ink-700 bg-ink-800 p-7">
                  <div className="text-xs tracking-[0.12em] text-mint">{k}</div>
                  <div className="mt-3 text-2xl leading-tight">{t}</div>
                  <p className="mt-3 text-[15px] leading-relaxed text-paper-dim">{d}</p>
                </li>))}
            </ul>
          </div>
        </section>

        {/* 3. What was built */}
        <section className="mx-auto max-w-[1280px] px-6 py-20" aria-labelledby="built">
          <Eyebrow>WHAT I BUILT</Eyebrow>
          <h2 id="built" className="mt-3 max-w-3xl text-4xl font-light leading-[1.05] tracking-tight sm:text-5xl">From a play to a story card in four steps</h2>
          <ol className="mt-10 grid gap-8 sm:grid-cols-2 lg:grid-cols-4">
            {[["Events", "Raw play-by-play is cleaned into one schema and validated before anything is built on it."],
              ["Metrics", "Runs, lead changes, comebacks and scoring bursts are computed by fixed rules, not a model."],
              ["Ranking", "Impact, context, novelty and evidence are scored with published weights."],
              ["Story cards", "Template copy in broadcast, analyst or fan voice, each number re-checked against its events."]].map(([t, d], i) => (
              <li key={t} className="border-t-2 border-mint pt-4"><div className="text-sm text-paper-faint">0{i + 1}</div><div className="mt-1 text-xl font-medium">{t}</div><p className="mt-2 text-[15px] leading-relaxed text-paper-dim">{d}</p></li>))}
          </ol>
        </section>

        {/* 4. Evidence it works */}
        <section className="bg-ink-900 py-20" aria-labelledby="proof">
          <div className="mx-auto max-w-[1280px] px-6">
            <Eyebrow>HOW I KNOW IT WORKS</Eyebrow>
            <h2 id="proof" className="mt-3 max-w-3xl text-4xl font-light leading-[1.05] tracking-tight sm:text-5xl">Checked against the data, not against my own opinion</h2>
            <div className="mt-10 flex flex-wrap gap-x-14 gap-y-8">
              <Stat n="1,227" of="/ 1,230" label="games in a full season pass every hard data check" />
              <Stat n="219,529" label="shots placed on the court, none missing" />
              <Stat n="0" label="failed checks across 363 story updates in five games" />
              <Stat n="0" label="future events used in a replay" />
            </div>
            <p className="mt-6 max-w-2xl text-sm text-paper-faint">Measured locally on real 2024-25 play-by-play. A separate verifier recomputes each figure from the cited events. It checks internal consistency; a human review of the stories is still to do, and the case study says so.</p>
          </div>
        </section>

        {/* 5. Decisions and judgment */}
        <section className="mx-auto max-w-[1280px] px-6 py-20" aria-labelledby="decisions">
          <Eyebrow>DECISIONS I MADE</Eyebrow>
          <h2 id="decisions" className="mt-3 max-w-3xl text-4xl font-light leading-[1.05] tracking-tight sm:text-5xl">The product calls that shaped it</h2>
          <ul className="mt-10 grid gap-x-12 gap-y-8 md:grid-cols-2">
            {[["Rules first, language second", "Numbers come from deterministic rules. Wording comes from templates. A model is optional and bounded, so no story can invent a fact."],
              ["No peeking", "The replay only sees events up to the clock and hides the result until you open the recap, so it behaves like a live product."],
              ["Check the data rights before building on them", "The public display rights for the NBA play-by-play are not cleared, so real games run locally and this site shows a clearly labelled synthetic game."],
              ["Say what is not verified", "Source health and the case study list what was checked, what was not, and what the data cannot tell you."]].map(([t, d]) => (
              <li key={t} className="border-t border-ink-600 pt-4"><div className="text-xl font-medium">{t}</div><p className="mt-2 text-[15px] leading-relaxed text-paper-dim">{d}</p></li>))}
          </ul>
          <Link href="/case-study/" className="mt-10 inline-block border border-mint px-7 py-3.5 text-mint hover:bg-mint hover:text-ink-950">Read the full case study</Link>
        </section>

        {/* 6. Only now, the demo */}
        <section className="bg-ink-900 py-20" aria-labelledby="demo">
          <div className="mx-auto max-w-[1280px] px-6">
            <Eyebrow>THE PROTOTYPE</Eyebrow>
            <h2 id="demo" className="mt-3 max-w-3xl text-4xl font-light leading-[1.05] tracking-tight sm:text-5xl">Now try it</h2>
            <p className="mt-4 max-w-2xl text-lg text-paper-dim">Press play on a game and watch the stories surface. The result stays hidden until you open the recap.</p>
            {games !== null && games.length === 0 && (
              <div className="mt-8 max-w-2xl border border-dashed border-ink-600 p-6 text-sm text-paper-dim"><h3 className="text-xl text-paper">No game data in this build</h3><p className="mt-2">The public display rights for the source data have not been cleared, so real games run only in a local build.</p></div>
            )}
            {!!games?.length && (
              <ul className="mt-8 grid gap-5 sm:grid-cols-2">
                {games.map((g) => (
                  <li key={g.game_id}>
                    <Link href={`/game/?id=${g.game_id}`} className={`block p-7 ${g.synthetic ? "bg-mint text-ink-950" : "border border-ink-700 bg-ink-800 hover:border-ink-600"}`}>
                      <div className={`text-xs tracking-[0.12em] ${g.synthetic ? "font-semibold" : "text-paper-dim"}`}>{g.synthetic ? "SYNTHETIC DEMO · FICTIONAL" : `${dateLabel(g)} · NBA 2024-25`}</div>
                      <div className="mt-3 text-3xl leading-tight">{g.synthetic ? `${g.away_name ?? g.away} at ${g.home_name ?? g.home}` : `${g.away} @ ${g.home}`}</div>
                      {g.synthetic && <div className="mt-2 text-sm">A comeback storyline with 11 stories to explore. Teams and players are generated by a script.</div>}
                    </Link>
                  </li>))}
              </ul>
            )}
            {!!games?.length && !hasReal && (
              <p role="note" className="mt-6 max-w-2xl text-sm text-paper-dim">This public build contains only the synthetic demo. The prototype is built for real historical play-by-play, but the public display rights for that data are not cleared, so real games run only in a local build.</p>
            )}
          </div>
        </section>

        {/* 7. How it was built */}
        <section className="mx-auto max-w-[1280px] px-6 py-16" aria-labelledby="ai">
          <div className="grid gap-x-12 gap-y-4 md:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
            <h2 id="ai" className="text-sm tracking-[0.14em] text-mint">A NOTE ON HOW THIS WAS BUILT</h2>
            <p className="max-w-[62ch] leading-relaxed text-paper-dim">I used generative AI extensively, from exploring ideas to writing code and tests. I set the product direction, made the design decisions and reviewed what it produced. Part of the exercise was seeing how far AI can take a product manager from an idea to a working product.</p>
          </div>
        </section>
      </main>
    </>
  );
}
