"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Header } from "@/components/Header";
import { GameCard, Modes, TagNote } from "@/components/GameCard";
import { GameVisual } from "@/components/GameVisual";
import { ActionBar } from "@/components/Actions";
import { useRecommender } from "@/lib/useRecommender";
import { actions, useProfile } from "@/lib/store";
import { parseIntent } from "@/lib/intent";
import { gameNight } from "@/lib/recommend/gamenight";
import { reasonLine } from "@/lib/text";
import type { Recommendation, RecRequest } from "@/lib/recommend/types";

const ALL_CHIPS = ["Something relaxing", "A puzzle game", "Something to play with friends", "Strategy", "A shooter", "Role-playing"];

export default function Home() {
  const { rec, error } = useRecommender(); const p = useProfile(); const [draft, setDraft] = useState("");
  useEffect(() => setDraft(p.intent), [p.intent]);
  const vocab = useMemo(() => new Set(rec?.model.vocab ?? []), [rec]);
  const intent = useMemo(() => parseIntent(p.intent, vocab), [p.intent, vocab]);
  const CHIPS = useMemo(() => (rec ? ALL_CHIPS.filter((c) => parseIntent(c, vocab).matched.length > 0).slice(0, 4) : ALL_CHIPS.slice(0, 4)), [rec, vocab]);
  const needAi = !!rec && !!p.intent && intent.matched.length === 0 && !intent.notes.some((n) => /isn't a tag/.test(n));
  const [ai, setAi] = useState<{ text: string; tags: string[]; why: string; state: "loading" | "done" | "failed" } | null>(null);
  useEffect(() => {
    if (!needAi) { setAi(null); return; }
    const text = p.intent; let off = false; setAi({ text, tags: [], why: "", state: "loading" });
    fetch("/api/interpret", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text }) })
      .then((r) => (r.ok ? r.json() : Promise.reject(r.status)))
      .then((j) => { if (!off) setAi({ text, tags: (j.tags ?? []).filter((t: string) => vocab.has(`t:${t}`) || vocab.has(`g:${t}`)), why: j.why ?? "", state: "done" }); })
      .catch(() => { if (!off) setAi({ text, tags: [], why: "", state: "failed" }); });
    return () => { off = true; };
  }, [needAi, p.intent]); // eslint-disable-line
  const aiTags = ai && ai.text === p.intent && ai.state === "done" ? ai.tags : [];
  const tags = [...intent.tags, ...aiTags].filter((t) => !p.removedTags.includes(t));
  const filtered = p.removedTags.length > 0;
  const base: RecRequest = useMemo(() => ({ liked: p.liked, hidden: p.hidden, intent_tags: tags, intent_strict: tags.length > 0, any_specs: intent.anySpecs, required_specs: intent.requiredSpecs }), [p.liked, p.hidden, tags.join("|"), intent.anySpecs.join("|"), intent.requiredSpecs.join("|")]); // eslint-disable-line
  const sig = JSON.stringify(base) + p.surprise;
  const main = useMemo<Recommendation[]>(() => (rec ? rec.recommend({ ...base, limit: 9, ...(p.surprise ? { mmr_lambda: 0.3 } : {}) }) : []), [rec, sig]); // eslint-disable-line
  const shown = main.map((r) => r.game_id);
  const because = useMemo(() => (rec ? p.liked.slice(-2).reverse().map((id) => ({ id, recs: rec.recommend({ liked: [id], hidden: p.hidden, seen: [...p.liked, ...shown], limit: 4, cold_slots: 0 }) })) : []), [rec, p.liked.join("|"), p.hidden.join("|"), sig]); // eslint-disable-line
  const different = useMemo<Recommendation[]>(() => (rec && (p.liked.length || tags.length) ? rec.recommend({ ...base, seen: [...shown, ...because.flatMap((x) => x.recs.map((r) => r.game_id))], limit: 3, mmr_lambda: 0.25, cold_slots: 0 }) : []), [rec, sig, because]); // eslint-disable-line
  const requestId = useMemo(() => Math.random().toString(36).slice(2, 10), [sig]);
  useEffect(() => { if (rec) actions.log({ type: "recommendation_requested", surface: "home", request_id: requestId, model_version: rec.model.model_version }); }, [requestId, rec]);
  const night = useMemo(() => { if (!rec) return null; const a = gameNight(rec, { players: 4, where: "local", style: "coop", hidden: p.hidden, limit: 3 }); return a.confirmed.length ? { r: a, where: "in one room" } : { r: gameNight(rec, { players: 4, where: "either", style: "coop", hidden: p.hidden, limit: 3 }), where: "anywhere" }; }, [rec, p.hidden.join("|")]); // eslint-disable-line
  const g = (id: string) => rec!.model.games[rec!.index(id)!];
  const cold = main[0]?.mode === "popularity_fallback"; const notab = rec?.model.meta?.popularity === "notability";
  const hero = main[0];

  return (
    <>
      <Header rec={rec} />
      <main className="mx-auto max-w-[1120px] px-6 pb-24">
        <h1 className="font-display text-4xl font-bold leading-[1.05] tracking-tight sm:text-6xl lg:text-7xl">What are you in<br className="hidden sm:block" /> the mood to play?</h1>
        <form className="mt-8 flex max-w-3xl flex-col gap-2 rounded-2xl border border-line bg-surface p-2 sm:flex-row sm:items-center" onSubmit={(e) => { e.preventDefault(); actions.setIntent(draft); }} role="search">
          <label htmlFor="intent" className="sr-only">Describe what you feel like playing</label>
          <input id="intent" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="Try “something relaxing to play with friends”" className="min-h-12 min-w-0 flex-1 bg-transparent px-4 text-lg placeholder:text-muted focus:outline-none" maxLength={120} />
          <button className="min-h-12 rounded-xl bg-violet px-6 font-semibold text-ground">Find games</button>
        </form>
        <div className="mt-4 flex flex-wrap gap-2" aria-label="Quick starts">
          {CHIPS.map((c) => <button key={c} type="button" onClick={() => actions.setIntent(c)} className="rounded border border-line px-4 py-2 text-[15px] hover:bg-raised">{c}</button>)}
          <button type="button" onClick={() => actions.setSurprise(true)} aria-pressed={p.surprise} className={`rounded border px-4 py-2 text-[15px] hover:bg-raised ${p.surprise ? "border-lav text-lav" : "border-line"}`}>Surprise me</button>
        </div>
        {(p.intent || p.surprise) && (
          <section aria-live="polite" className="mt-5 rounded-2xl border border-line bg-surface/60 p-4 text-[15px]">
            <p className="font-semibold">What I understood {filtered && <span className="font-normal text-muted">(edited)</span>}</p>
            <div className="mt-2 flex flex-wrap items-center gap-2">
              {p.surprise && <span className="rounded bg-raised px-3 py-1">Wider variety (more diversity)</span>}
              {tags.map((t) => <button key={t} onClick={() => actions.removeTag(t)} aria-label={`Remove tag ${t}`} className="rounded bg-raised px-3 py-1 hover:line-through">{t.replace(/_/g, " ")} ✕</button>)}
              {intent.anySpecs.length > 0 && <span className="rounded bg-raised px-3 py-1">Must list: {intent.anySpecs.slice(0, 3).join(" / ")}{intent.anySpecs.length > 3 ? "…" : ""} (recorded in {rec?.model.meta?.listing_noun ?? "source"})</span>}
              {!tags.length && !intent.anySpecs.length && !p.surprise && <span className="text-muted">{ai?.state === "loading" ? "Asking an AI model to read that…" : "Nothing usable yet."}</span>}
            </div>
            {p.liked.length > 0 && tags.length > 0 && <p className="mt-2 text-muted">Your likes also steer these results, so a game can appear because of them even if it doesn’t match every tag.</p>}
            {aiTags.length > 0 && <p className="mt-2 text-muted">My keyword rules didn’t recognise that, so an AI model chose these catalog tags{ai?.why ? `: ${ai.why}` : "."} It can only pick tags that exist here, but it is a guess. Remove any chip that doesn’t fit.</p>}
            {intent.notes.filter((n) => !(aiTags.length > 0 && /couldn't map/.test(n))).map((n) => <p key={n} className="mt-2 text-muted">{n}</p>)}
          </section>
        )}

        {error && <p role="alert" className="mt-10 text-warn">Could not load the recommendation model: {error}. Run recommender/export.py to generate web/public/data/model.json.</p>}
        {!rec && !error && <p className="mt-10 text-muted">Loading the catalog…</p>}

        {rec && hero && (<>
          {cold && <p className="mt-10 rounded-2xl border border-line bg-surface/60 p-4 text-[15px]"><strong>Start here.</strong> {notab ? "These are widely documented on Wikipedia. That is not personalised and not a measure of how many people play them." : "These are popular in the historical data and not personalised."} Like a few games, or describe a mood above, and the list will change.</p>}
          {main.length === 0 && <p className="mt-10">No games match. Remove a filter above.</p>}
          <section className="mt-10 grid overflow-hidden rounded-3xl border border-line bg-surface md:grid-cols-2 fade-in" key={hero.game_id} aria-label="Top pick">
            <Link href={`/game/${hero.game_id}`} aria-label={`Open ${g(hero.game_id).title}`}><GameVisual id={hero.game_id} genre={g(hero.game_id).genres[0]} className="h-64 w-full md:h-full" /></Link>
            <div className="flex flex-col gap-3 p-8">
              <p className="text-xs font-semibold uppercase tracking-[.12em] text-lav">{cold ? (notab ? "Widely documented" : "Popular in the data") : "Top pick for you right now"}</p>
              <h2 className="font-display text-4xl font-bold leading-tight sm:text-5xl"><Link href={`/game/${hero.game_id}`} className="hover:underline">{g(hero.game_id).title}</Link></h2>
              <p className="text-muted">{g(hero.game_id).genres.slice(0, 3).join(" · ")}{g(hero.game_id).release ? ` · ${g(hero.game_id).release!.slice(0, 4)}` : ""}</p>
              <Modes g={g(hero.game_id)} />
              <p className="text-lav">✦ {reasonLine(hero.reasons)}</p>
              <TagNote g={g(hero.game_id)} tags={tags} />
              <div className="mt-auto"><ActionBar id={hero.game_id} p={p} ctx={{ surface: "home_hero", rank: 1, model_version: hero.model_version }} big /></div>
            </div>
          </section>

          <section className="mt-14" aria-labelledby="foryou"><h2 id="foryou" className="font-display text-3xl font-bold">{cold ? (notab ? "Widely documented games" : "Popular right now in the data") : "Recommended for you"}</h2>
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{main.slice(1, 9).map((r) => <GameCard key={r.game_id} g={g(r.game_id)} rec={r} p={p} surface="home_for_you" compact tags={tags} />)}</div></section>

          {because.filter((b) => b.recs.length).map((b) => (
            <section key={b.id} className="mt-14" aria-label={`Because you liked ${g(b.id).title}`}><h2 className="font-display text-3xl font-bold">Because you liked {g(b.id).title}</h2>
              <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">{b.recs.map((r) => <GameCard key={r.game_id} g={g(r.game_id)} rec={r} p={p} surface="home_because" compact />)}</div></section>))}

          {different.length > 0 && (<section className="mt-14" aria-labelledby="diff"><h2 id="diff" className="font-display text-3xl font-bold">Discover something different</h2>
            <p className="text-muted">Re-ranked for variety: still related to your taste, but less similar to the picks above.</p>
            <div className="mt-5 grid gap-5 sm:grid-cols-3">{different.map((r) => <GameCard key={r.game_id} g={g(r.game_id)} rec={r} p={p} surface="home_different" compact />)}</div></section>)}
          {night && night.r.confirmed.length > 0 && (
            <section className="-mx-6 mt-16 bg-[#1b1326] px-6 py-12" aria-label="Game Night">
              <div className="mx-auto grid max-w-[1120px] gap-8 md:grid-cols-2">
                <div><p className="text-xs font-semibold uppercase tracking-[.12em] text-[#f0b07a]">Games for a night with friends</p>
                  <h2 className="mt-2 font-display text-4xl font-bold leading-tight">Good games. Better together.</h2>
                  <p className="mt-3 text-[#cbbbd9]">Tell us who is playing and where. We only call a game a match when the store listing says it fits, and we say what we can’t confirm.</p>
                  <Link href="/game-night" className="mt-5 inline-flex min-h-12 items-center rounded bg-[#f0b07a] px-6 font-semibold text-[#1b1326]">Plan a Game Night →</Link></div>
                <ul className="space-y-3">{night.r.confirmed.map((r) => { const gg = g(r.game_id); return (<li key={r.game_id}><Link href={`/game/${gg.id}`} className="flex overflow-hidden rounded-2xl border border-[#4a3568] bg-[#261a35] hover:bg-[#31224a]"><GameVisual id={gg.id} genre={gg.genres[0]} className="h-20 w-28 shrink-0" /><span className="p-3"><span className="block font-display text-lg font-bold">{gg.title}</span><span className="text-sm text-[#f7cfa6]">✓ Co-op {rec.model.meta?.evidence_phrase ?? "listed on the store page"}</span></span></Link></li>); })}
                  <li className="text-sm text-[#cbbbd9]">Example for 4 players {night.where}, co-op.</li></ul>
              </div>
            </section>)}
        </>)}
      </main>
      <footer className="border-t border-line px-6 py-8 text-sm text-muted"><div className="mx-auto max-w-[1120px]">GameCompass is an independent prototype built with generative AI under the owner’s direction. Data: {rec?.model.meta?.dataset === "wikidata" ? "Wikidata structured data (CC0), retrieved 2026-12-20; no play data" : "UCSD Steam Video Game and Bundle Data (Kang and McAuley, 2018), historical"}, no availability or prices shown. Offline results do not establish online customer or business impact. It does not stream or launch games. <Link href="/behind" className="underline">Behind the recommendations</Link></div></footer>
    </>
  );
}
