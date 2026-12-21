"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/Header";
import { GameVisual } from "@/components/GameVisual";
import { useRecommender } from "@/lib/useRecommender";
import { actions, useProfile } from "@/lib/store";
import { gameNight, type GroupResult, type Style, type Where } from "@/lib/recommend/gamenight";

const TASTES = ["puzzle", "funny", "relaxing", "strategy", "shooter", "racing", "platformer", "building", "horror", "adventure", "rpg", "sports"];
const ICON = { listed: "✓", community: "~", none: "?" } as const;
const TIER = (phrase: string) => ({ listed: phrase[0].toUpperCase() + phrase.slice(1), community: "Community tag (weaker evidence)", none: "Not in the source data" }) as const;

function Seg<T extends string>({ legend, hint, value, set, opts }: { legend: string; hint?: string; value: T; set: (v: T) => void; opts: [T, string][] }) {
  return (
    <fieldset className="mt-6"><legend className="text-xs font-semibold uppercase tracking-[.1em] text-[#f7cfa6]">{legend}</legend>
      <div className="mt-2 flex flex-wrap gap-2">{opts.map(([v, l]) => (
        <label key={v} className={`min-h-11 cursor-pointer rounded-full border px-4 py-2 text-[15px] font-semibold has-[:focus-visible]:outline has-[:focus-visible]:outline-3 has-[:focus-visible]:outline-[#f7cfa6] ${value === v ? "border-[#f0b07a] bg-[#f0b07a] text-[#1b1326]" : "border-[#4a3568] hover:bg-[#31224a]"}`}>
          <input type="radio" className="sr-only" name={legend} checked={value === v} onChange={() => set(v)} />{l}</label>))}</div>
      {hint && <p className="mt-2 text-sm text-[#cbbbd9]">{hint}</p>}
    </fieldset>);
}

export default function GameNight() {
  const { rec } = useRecommender(); const p = useProfile();
  const [players, setPlayers] = useState(4); const [where, setWhere] = useState<Where>("either"); const [style, setStyle] = useState<Style>("coop");
  const [age, setAge] = useState<"any" | "E" | "E10" | "T">("any"); const [people, setPeople] = useState<string[][]>([]); const [open, setOpen] = useState(false); const [allowCommunity, setAllowCommunity] = useState(true);
  const meta = rec?.model.meta; const noun = meta?.listing_noun ?? "store listing", phrase = meta?.evidence_phrase ?? "listed on the store page", wd = meta?.dataset === "wikidata";
  useEffect(() => { if (rec && !wd) setWhere("local"); }, [rec, wd]);   // Wikidata records same-room play for very few games, so it starts at "Either"
  const n = Math.min(players, 6); const ppl = Array.from({ length: n }, (_, i) => people[i] ?? []);
  const vocab = useMemo(() => new Set(rec?.model.vocab ?? []), [rec]); const tastes = TASTES.filter((t) => vocab.has(`t:${t}`) || vocab.has(`g:${t}`) || !rec);
  const res = useMemo(() => (rec ? gameNight(rec, { players, where, style, age, allowCommunity, hidden: p.hidden, participants: open ? ppl.map((tags) => ({ tags })) : [], limit: 12 }) : null), [rec, players, where, style, age, allowCommunity, p.hidden.join("|"), open, JSON.stringify(ppl)]); // eslint-disable-line
  useEffect(() => { if (res) actions.log({ type: "game_night_results", surface: "game_night", request_id: `${res.confirmed.length}c-${res.partial.length}p`, model_version: rec?.model.model_version }); }, [res?.confirmed.length, res?.partial.length]); // eslint-disable-line
  const total = (res?.totals.confirmed ?? 0) + (res?.totals.partial ?? 0);
  const relax = (id: string) => { if (id === "where") setWhere("either"); if (id === "style") setStyle("either"); if (id === "age") setAge("any"); if (id === "community") setAllowCommunity(true); };
  const Card = ({ r }: { r: GroupResult }) => {
    const g = rec!.model.games[rec!.index(r.game_id)!];
    return (
      <article className="fade-in flex flex-col overflow-hidden rounded-3xl border border-[#4a3568] bg-[#261a35]" aria-label={g.title}>
        <Link href={`/game/${g.id}`} aria-label={`Open ${g.title}`}><GameVisual id={g.id} genre={g.genres[0]} className="h-36 w-full" /></Link>
        <div className="flex flex-1 flex-col gap-2 p-5">
          <p className="text-xs font-semibold uppercase tracking-[.1em] text-[#cbbbd9]">{g.genres.slice(0, 2).join(" · ")}</p>
          <h3 className="font-display text-2xl font-bold leading-tight"><Link href={`/game/${g.id}`} className="hover:underline">{g.title}</Link></h3>
          <ul className="space-y-1 text-[15px]">{r.evidence.map((e) => (<li key={e.label} className={e.tier === "none" ? "text-[#cbbbd9]" : "text-[#f7cfa6]"}><span aria-hidden>{ICON[e.tier]}</span> <span className="sr-only">{TIER(phrase)[e.tier]}: </span>{e.label}: {e.detail}</li>))}</ul>
          {r.match.length > 0 && <p className="text-sm text-[#cbbbd9]">{r.match.map((m) => `Person ${m.person}: ${m.tags.length ? m.tags.join(", ") : "no tag match"}`).join(" · ")}</p>}
          <button type="button" onClick={() => actions.hide(g.id, { surface: "game_night", rank: r.rank, model_version: rec!.model.model_version })} className="mt-auto self-start rounded-full border border-[#4a3568] px-4 py-2 text-sm text-[#cbbbd9] hover:bg-[#31224a]">Not for us</button>
        </div>
      </article>);
  };
  return (
    <div className="min-h-screen bg-[#1b1326]">
      <Header rec={rec} />
      <main className="mx-auto max-w-[1120px] px-6 pb-24">
        <p className="text-xs font-semibold uppercase tracking-[.12em] text-[#f0b07a]">Game Night</p>
        <h1 className="mt-2 font-display text-4xl font-bold leading-[1.05] sm:text-6xl">Good games. Better together.</h1>
        <p className="mt-4 max-w-2xl text-[#cbbbd9]">Tell us who is at the table. We only call a game a match when the source says it fits, and we say plainly what we can’t confirm.</p>
        <div className="mt-8 grid gap-8 lg:grid-cols-[400px_1fr]">
          <section aria-label="Your table" className="rounded-3xl border border-[#4a3568] bg-[#261a35] p-6 lg:self-start">
            <h2 className="font-display text-2xl font-bold">Your table</h2>
            <div className="mt-5 flex items-center gap-4"><span className="text-xs font-semibold uppercase tracking-[.1em] text-[#f7cfa6]" id="pl">Players</span>
              <button aria-label="Fewer players" onClick={() => setPlayers((x) => Math.max(2, x - 1))} className="h-11 w-11 rounded-full border border-[#4a3568] text-xl hover:bg-[#31224a]">−</button>
              <output aria-live="polite" aria-labelledby="pl" className="min-w-8 text-center font-display text-3xl font-bold">{players}</output>
              <button aria-label="More players" onClick={() => setPlayers((x) => Math.min(8, x + 1))} className="h-11 w-11 rounded-full border border-[#4a3568] text-xl hover:bg-[#31224a]">+</button></div>
            <Seg legend="Where are you playing?" hint={`Same room means the ${noun} lists local or split-screen play.${wd ? " Wikidata records this for very few games, so expect short lists." : ""}`} value={where} set={setWhere} opts={[["local", "In one room"], ["online", "Online"], ["either", "Either"]]} />
            <Seg legend="How do you like to play?" hint={`Co-op is recorded in the ${noun}. Competitive is only a tag or community-labelled, so it is never shown as confirmed.`} value={style} set={setStyle} opts={[["coop", "Cooperative"], ["competitive", "Competitive"], ["either", "Either"]]} />
            <Seg legend="Content and age" hint={meta?.has_ratings ? "Uses ESRB ratings recorded in Wikidata. Games with no recorded rating are left out, and we never guess from genre or art." : "Ratings aren’t in this data. Choosing one returns no matches by design; we won’t guess."} value={age} set={setAge} opts={[["any", "Any rating"], ["E", "Everyone"], ["E10", "Up to 10+"], ["T", "Up to Teen"]]} />
            <button type="button" aria-expanded={open} onClick={() => setOpen(!open)} className="mt-6 rounded-full border border-[#4a3568] px-4 py-2 text-[15px] hover:bg-[#31224a]">{open ? "Hide" : "Add"} what each person likes (optional)</button>
            {open && <div className="mt-4 space-y-4">{ppl.map((sel, i) => (
              <fieldset key={i}><legend className="text-sm font-semibold text-[#f7cfa6]">Person {i + 1}</legend>
                <div className="mt-1 flex flex-wrap gap-1.5">{tastes.map((t) => { const on = sel.includes(t); return (<button key={t} type="button" aria-pressed={on} onClick={() => setPeople(ppl.map((s, k) => (k === i ? (on ? s.filter((x) => x !== t) : [...s, t]) : s)))} className={`min-h-9 rounded-full border px-3 text-sm ${on ? "border-[#f0b07a] bg-[#f0b07a] text-[#1b1326]" : "border-[#4a3568] hover:bg-[#31224a]"}`}>{t}</button>); })}</div></fieldset>))}
              {players > 6 && <p className="text-sm text-[#cbbbd9]">Showing 6 people; the group size still counts all {players}.</p>}</div>}
          </section>

          <section aria-live="polite" aria-label="Results">
            {res && (<>
              <div className="rounded-2xl border border-[#4a3568] bg-[#261a35]/70 p-4" aria-label="How the catalog narrowed"><p className="text-sm font-semibold text-[#f7cfa6]">How we narrowed it down</p>
                <ol className="mt-2 space-y-1.5">{res.funnel.map((f, i) => (<li key={f.label} className="flex items-center gap-3 text-[15px]"><span className="w-12 text-right font-display font-bold">{f.count}</span>
                  <span className="h-2 rounded-full bg-[#f0b07a]" style={{ width: `${Math.max(2, (f.count / Math.max(res.funnel[0].count, 1)) * 100) * 0.55}%` }} aria-hidden /><span className="text-[#cbbbd9]">{f.label}</span></li>))}</ol></div>
              {res.notes.map((t) => <p key={t} className="mt-3 text-[15px] text-[#cbbbd9]">ⓘ {t}</p>)}
              {total === 0 ? (
                <div className="mt-6 rounded-3xl border border-[#f0b07a]/60 bg-[#261a35] p-6" role="status"><h2 className="font-display text-3xl font-bold">No game fits every requirement</h2>
                  <p className="mt-2 text-[#cbbbd9]">{Object.keys(res.excluded).length ? `Most common reasons games were left out: ${Object.entries(res.excluded).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([k, v]) => `${k} (${v})`).join("; ")}.` : "We would rather show nothing than guess."}</p>
                  {res.relaxations.length ? (<><p className="mt-4 font-semibold">You could:</p><div className="mt-2 flex flex-wrap gap-2">{res.relaxations.map((x) => (<button key={x.id} onClick={() => relax(x.id)} className="min-h-11 rounded-full bg-[#f0b07a] px-5 py-2 font-semibold text-[#1b1326]">{x.label} ({x.would_match} games)</button>))}</div></>) : <p className="mt-4 text-[#cbbbd9]">Try changing the number of players or where you are playing.</p>}
                </div>) : (<>
                {res.confirmed.length > 0 && (<section className="mt-6"><h2 className="font-display text-3xl font-bold">{res.totals.confirmed} {res.totals.confirmed === 1 ? "game" : "games"} confirmed by the {noun}</h2>
                  <p className="text-[#cbbbd9]">Every requirement you set is {phrase}. Player limits are not in the source{meta?.has_ratings ? "" : ", and neither are ratings"}, so check them before you play.{res.totals.confirmed > res.confirmed.length ? ` Showing the top ${res.confirmed.length}.` : ""}</p>
                  <div className="mt-4 grid gap-5 sm:grid-cols-2">{res.confirmed.map((r) => <Card key={r.game_id} r={r} />)}</div></section>)}
                {res.partial.length > 0 && (<section className="mt-10"><h2 className="font-display text-3xl font-bold">{res.totals.partial} partly confirmed</h2>
                  <p className="text-[#cbbbd9]">Nothing here contradicts your requirements, but some of the evidence is a tag rather than a {noun}. Treat these as likely, not certain.{res.totals.partial > res.partial.length ? ` Showing the top ${res.partial.length}.` : ""}</p>
                  <div className="mt-4 grid gap-5 sm:grid-cols-2">{res.partial.map((r) => <Card key={r.game_id} r={r} />)}</div></section>)}
              </>)}
            </>)}
          </section>
        </div>
      </main>
    </div>);
}
