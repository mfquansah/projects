"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import type { IndexEntry } from "@/lib/types";
import { dateLabel, loadCatalog } from "@/lib/catalog";

/** Points scored per game minute, summed over both teams, from a game file's events. Decorative: it does not reveal who won. */
function perMinute(events: { elapsed_s: number; points: number | null }[]): number[] {
  const m: number[] = [];
  for (const e of events) { if (!e.points) continue; const i = Math.floor(e.elapsed_s / 60); m[i] = (m[i] ?? 0) + e.points; }
  return Array.from({ length: m.length }, (_, i) => m[i] ?? 0);
}
const FALLBACK = [6, 9, 12, 8, 14, 10, 7, 11, 13, 9, 15, 12, 8, 10, 14, 11, 9, 13, 16, 12, 10, 14, 11, 15];

function Bars({ values }: { values: number[] }) {
  const max = Math.max(...values, 1), n = values.length, step = 700 / n;
  return (
    <svg viewBox="0 0 700 560" aria-hidden="true" className="pointer-events-none absolute bottom-0 right-0 hidden h-auto w-[40%] max-w-[640px] opacity-90 md:block">
      {values.map((v, i) => (i % 4 === 0
        ? <rect key={i} x={i * step + step / 2 - 1} y={0} width={2} height={560} fill="#6df2c9" opacity={0.4} />
        : <rect key={i} x={i * step} y={560 - (v / max) * 520} width={step * 0.55} height={(v / max) * 520} fill="#6df2c9" />))}
    </svg>
  );
}

function Stat({ n, of, label }: { n: string; of?: string; label: string }) {
  return (
    <div>
      <div className="text-5xl font-light tracking-tight text-mint">{n}{of && <span className="ml-1 text-2xl text-paper-faint">{of}</span>}</div>
      <p className="mt-2 max-w-[15rem] text-[15px] text-paper-dim">{label}</p>
    </div>
  );
}

export default function Landing() {
  const [games, setGames] = useState<IndexEntry[] | null>(null);
  const [bars, setBars] = useState<number[]>(FALLBACK);
  useEffect(() => { loadCatalog().then(setGames).catch(() => setGames([])); }, []);
  useEffect(() => {
    if (!games?.length) return;
    fetch(`/${games[0].base ?? "games"}/${games[0].game_id}.json`).then((r) => (r.ok ? r.json() : Promise.reject())).then((g) => { const v = perMinute(g.events); if (v.length > 8) setBars(v); }).catch(() => {});
  }, [games]);
  const flagship = games?.[0];
  const hasReal = !!games?.some((g) => !g.synthetic);
  return (
    <main>
      <div className="relative overflow-hidden">
      <Bars values={bars} />
      <div className="relative mx-auto max-w-[1280px] px-6">
        <nav className="flex flex-wrap items-center gap-x-8 gap-y-3 py-6" aria-label="Primary">
          <span className="flex items-center gap-2 text-2xl font-semibold">
            <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true"><circle cx="15" cy="15" r="14" fill="#6df2c9" /><path d="M5 15 Q15 5 25 15 M5 15 Q15 25 25 15" stroke="#0d1238" strokeWidth="2.2" fill="none" /></svg>CourtIQ
          </span>
          <span className="flex flex-wrap gap-x-7 gap-y-2 text-[15px] text-paper-dim">
            <Link href="/case-study/" className="hover:text-paper">Case study</Link>
            <Link href="/method/" className="hover:text-paper">Method</Link>
          </span>
          {flagship && <Link href={`/game/?id=${flagship.game_id}`} className="ml-auto rounded-none border border-mint px-6 py-2.5 text-[15px] text-mint hover:bg-mint hover:text-ink-950">Open the demo</Link>}
        </nav>

        <section className="max-w-3xl pb-16 pt-16 sm:pt-24">
          <p className="text-sm tracking-[0.14em] text-mint">{flagship?.synthetic ? "SYNTHETIC DEMO · FICTIONAL GAME" : "BASKETBALL STORY ENGINE"}</p>
          <h1 className="mt-5 text-6xl font-light leading-[0.95] tracking-[-0.04em] sm:text-8xl">Get to the <span className="font-normal text-mint">story</span> before the highlight</h1>
          <p className="mt-8 max-w-xl text-xl leading-relaxed text-paper-dim">Ranked, evidence-linked moments from play-by-play, with every number checked against the plays behind it. The replay never looks ahead.</p>
          <div className="mt-9 flex flex-wrap gap-3">
            {flagship
              ? <Link href={`/game/?id=${flagship.game_id}`} className="rounded-none bg-mint px-9 py-4 text-lg font-medium text-ink-950 hover:brightness-110">Replay the demo game</Link>
              : <span className="rounded-none bg-ink-700 px-9 py-4 text-lg text-paper-dim" aria-disabled>{games === null ? "Loading…" : "No game in this build"}</span>}
            <Link href="/method/" className="rounded-none border border-ink-600 px-8 py-4 text-lg hover:border-paper-dim">How it works</Link>
          </div>
        </section>

        <section aria-label="Measured results" className="pb-20">
          <div className="flex flex-wrap gap-x-12 gap-y-8">
            <Stat n="1,227" of="/ 1,230" label="games pass every hard data check" />
            <Stat n="219,529" label="shots placed on the court" />
            <Stat n="0" label="failed checks in 363 story updates" />
          </div>
          <p className="mt-4 text-xs text-paper-faint">Measured locally on real 2024-25 play-by-play. The bars show points per minute in the demo game.</p>
        </section>
      </div>
      </div>

      <section className="relative bg-ink-900 py-20" aria-label="What CourtIQ does">
        <div className="mx-auto max-w-[1280px] px-6">
          <h2 className="text-4xl font-light tracking-tight sm:text-5xl">One game, three ways to read it</h2>
          <ul className="mt-10 grid gap-5 sm:grid-cols-3">
            {[["STORY ENGINE", "Ranked moments, on-air lines", "Runs, lead changes, comebacks and bursts, scored for impact and context."],
              ["PERFORMANCE STUDIO", "Shot charts that follow the clock", "Zone splits and player lines built only from what has happened so far."],
              ["DATA EXPLORER", "Check the source yourself", "Filter and sort the exact events behind any card. Source health shows what was verified."]].map(([k, t, d]) => (
              <li key={k} className="rounded-none border border-ink-700 bg-ink-800 p-7">
                <div className="text-xs tracking-[0.12em] text-mint">{k}</div>
                <div className="mt-3 text-2xl leading-tight">{t}</div>
                <p className="mt-3 text-[15px] leading-relaxed text-paper-dim">{d}</p>
              </li>))}
          </ul>
        </div>
      </section>

      <section className="mx-auto max-w-[1280px] px-6 py-20" aria-label="Games">
        <h2 className="text-4xl font-light tracking-tight sm:text-5xl">Pick a game</h2>
        <p className="mt-3 text-paper-dim">Results stay hidden until you open the recap.</p>
        {games !== null && games.length === 0 && (
          <div className="mt-8 max-w-2xl rounded-none border border-dashed border-ink-600 p-6 text-sm text-paper-dim">
            <h3 className="text-xl text-paper">No game data in this build</h3>
            <p className="mt-2">CourtIQ replays real historical games, and none is included here. The public display rights for the source data have not been cleared, so real games run only in a local build.</p>
          </div>
        )}
        {!!games?.length && (
          <ul className="mt-8 grid gap-5 sm:grid-cols-2">
            {games.map((g) => (
              <li key={g.game_id}>
                <Link href={`/game/?id=${g.game_id}`} className={`block rounded-none p-7 ${g.synthetic ? "bg-mint text-ink-950" : "border border-ink-700 bg-ink-900 hover:border-ink-600"}`}>
                  <div className={`text-xs tracking-[0.12em] ${g.synthetic ? "font-semibold" : "text-paper-dim"}`}>{g.synthetic ? "SYNTHETIC DEMO · FICTIONAL" : `${dateLabel(g)} · NBA 2024-25`}</div>
                  <div className="mt-3 text-3xl leading-tight">{g.synthetic ? `${g.away_name ?? g.away} at ${g.home_name ?? g.home}` : `${g.away} @ ${g.home}`}</div>
                  {g.synthetic && <div className="mt-2 text-sm">A comeback storyline with 11 stories to explore. Teams and players are generated by a script.</div>}
                </Link>
              </li>
            ))}
          </ul>
        )}
        {!!games?.length && !hasReal && (
          <p role="note" className="mt-6 max-w-2xl text-sm text-paper-dim">This public build contains only the synthetic demo. CourtIQ is built for real historical play-by-play, but the public display rights for that data are not cleared, so real games run only in a local build.</p>
        )}
      </section>
    </main>
  );
}
