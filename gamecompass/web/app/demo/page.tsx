"use client";
import Link from "next/link";
import { useEffect, useMemo, useRef, useState } from "react";
import { Header } from "@/components/Header";
import { GameCard } from "@/components/GameCard";
import { GameVisual } from "@/components/GameVisual";
import { useRecommender } from "@/lib/useRecommender";
import { actions, useProfile } from "@/lib/store";
import { parseIntent, pretty, type Group } from "@/lib/intent";
import { prefRequest } from "@/lib/prefs";
import { gameNight } from "@/lib/recommend/gamenight";
import type { Recommendation, RecRequest } from "@/lib/recommend/types";

const CHIPS = ["Relaxing", "Play with friends", "Puzzle games", "Adventure", "Challenge myself"];
const has = (g: Group[], ...k: string[]) => g.some((x) => k.includes(x.key));
const Skeletons = ({ n = 10 }: { n?: number }) => (
  <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5" aria-hidden>
    {Array.from({ length: n }, (_, i) => (<div key={i}><div className="aspect-[4/5] animate-pulse rounded-xl bg-surface" /><div className="mt-3 h-4 w-3/4 animate-pulse rounded bg-surface" /><div className="mt-2 h-3 w-1/2 animate-pulse rounded bg-surface" /></div>))}
  </div>
);
const Grid = ({ children }: { children: React.ReactNode }) => <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-5">{children}</div>;
const SearchIcon = () => (<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round"><circle cx="11" cy="11" r="7" /><path d="M20 20l-3.500-3.500" /></svg>);

export default function Discover() {
  const { rec, error } = useRecommender(); const p = useProfile(); const [draft, setDraft] = useState(""); const input = useRef<HTMLInputElement>(null);
  useEffect(() => { if (!p.intent && !p.surprise) setDraft(""); else if (p.intent) setDraft(p.intent); }, [p.intent, p.surprise]);
  const vocab = useMemo(() => new Set(rec?.model.vocab ?? []), [rec]);
  const intent = useMemo(() => parseIntent(p.intent, vocab), [p.intent, vocab]);

  // When no keyword rule matches, a small language model may suggest catalog tags (see /api/interpret).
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
  const aiLoading = needAi && (!ai || ai.text !== p.intent || ai.state === "loading");
  const aiTags = ai && ai.text === p.intent && ai.state === "done" ? ai.tags : [];

  const intentActive = !!p.intent;
  const groups: Group[] = useMemo(() => [...intent.groups, ...aiTags.map((t): Group => ({ key: `ai:${t}`, label: pretty(t), tags: [t], specs: [], hard: false, guess: true }))], [intent, aiTags.join("|")]); // eslint-disable-line
  const active = groups.filter((g) => !p.removedTags.includes(g.key));
  const pref = useMemo(() => prefRequest(p, vocab), [p.genres.join("|"), p.modes.join("|"), vocab]); // eslint-disable-line
  const usePrefs = !intentActive && !p.surprise;
  const tags = intentActive ? [...new Set(active.flatMap((g) => g.tags))] : usePrefs ? pref.tags : [];
  const specs = intentActive ? [...new Set(active.flatMap((g) => g.specs))] : usePrefs ? pref.specs : [];
  const base: RecRequest = useMemo(() => ({ liked: p.liked, hidden: p.hidden, intent_tags: tags, intent_strict: intentActive && tags.length > 0, any_specs: specs, required_specs: intentActive ? intent.requiredSpecs : [] }), [p.liked.join("|"), p.hidden.join("|"), tags.join("|"), specs.join("|"), intentActive]); // eslint-disable-line
  const sig = JSON.stringify(base) + p.surprise;
  const main = useMemo<Recommendation[]>(() => (rec ? rec.recommend({ ...base, limit: 10, ...(p.surprise ? { mmr_lambda: 0.3 } : {}) }) : []), [rec, sig]); // eslint-disable-line
  const shown = main.map((r) => r.game_id);
  const because = useMemo(() => (rec ? p.liked.slice(-2).reverse().map((id) => ({ id, recs: rec.recommend({ liked: [id], hidden: p.hidden, seen: [...p.liked, ...shown], limit: 5, cold_slots: 0 }) })) : []), [rec, p.liked.join("|"), p.hidden.join("|"), sig]); // eslint-disable-line
  const requestId = useMemo(() => Math.random().toString(36).slice(2, 10), [sig]);
  useEffect(() => { if (rec) actions.log({ type: "recommendation_requested", surface: "home", request_id: requestId, model_version: rec.model.model_version }); }, [requestId, rec]);
  const night = useMemo(() => { if (!rec) return null; const a = gameNight(rec, { players: 4, where: "local", style: "coop", hidden: p.hidden, limit: 3 }); return a.confirmed.length ? { r: a, where: "in one room" } : { r: gameNight(rec, { players: 4, where: "either", style: "coop", hidden: p.hidden, limit: 3 }), where: "anywhere" }; }, [rec, p.hidden.join("|")]); // eslint-disable-line
  const g = (id: string) => rec!.model.games[rec!.index(id)!];

  // Preference row: only when the visitor has searched, picked Surprise me, or saved preferences.
  type Item = { key: string; label: string; hard: boolean; guess: boolean; remove: () => void };
  const items: Item[] = intentActive
    ? active.map((x) => ({ key: x.key, label: x.label, hard: x.hard, guess: x.guess, remove: () => actions.removeTag(x.key) }))
    : usePrefs ? [...p.genres.map((x) => ({ key: `g${x}`, label: x, hard: false, guess: false, remove: () => actions.toggleGenre(x) })), ...p.modes.map((x) => ({ key: `m${x}`, label: x, hard: true, guess: false, remove: () => actions.toggleMode(x) }))] : [];
  const showRow = intentActive || p.surprise || items.length > 0;

  // Heading copy follows the interpreted preferences, and only claims personalization when likes are in play.
  const [h, sub] = useMemo<[string, string]>(() => {
    if (p.surprise) return ["Something different", "A wider mix of games, chosen for variety."];
    const act = intentActive ? active : [];
    if (intentActive && act.length) {
      if (has(act, "multiplayer", "co-op", "same room")) return ["Better together", "Discover games to enjoy with friends."];
      if (has(act, "relaxing", "casual")) return ["Unwind with these games", "Explore games that offer a more relaxed experience."];
      if (has(act, "puzzle")) return ["Put your mind to work", "Discover games built around puzzles and problem-solving."];
      if (has(act, "horror")) return ["Not for the faint of heart", "Discover games built to unsettle."];
      if (has(act, "strategy")) return ["Plan your next move", "Discover games that reward planning and strategy."];
      if (has(act, "adventure", "exploration")) return ["Set out on an adventure", "Discover games full of places to explore."];
      if (has(act, "racing")) return ["Ready, set, race", "Discover games built around speed."];
      return ["Picked for what you asked for", "Games that match your preferences."];
    }
    if (!intentActive && p.liked.length) return ["Recommended for you", "Based on the games you’ve liked."];
    if (!intentActive && items.length) return ["Based on your preferences", "Games that fit the genres and play style you chose."];
    return ["Find your next favorite", "Not sure where to start? Explore these games."];
  }, [p.surprise, intentActive, active.map((x) => x.key).join("|"), p.liked.length, items.length]); // eslint-disable-line

  const loading = (!rec && !error) || aiLoading;
  const empty = !!rec && !aiLoading && main.length === 0;
  const submit = (e: React.FormEvent) => { e.preventDefault(); const t = draft.trim(); if (t) actions.setIntent(t); else actions.clearIntent(); };

  return (
    <>
      <Header rec={rec} />
      <main className="mx-auto max-w-[1120px] px-6 pb-20">
        <section className="pt-3 sm:pt-6">
          <h1 className="font-display text-3xl font-extrabold leading-tight tracking-tight sm:text-5xl">What are you in the mood to play?</h1>
          <p className="mt-2 text-base text-muted sm:text-lg">Discover games that match your mood, interests and play style.</p>
          <form className="mt-5 flex max-w-3xl items-center gap-2 rounded-xl bg-surface p-1.5 ring-1 ring-line focus-within:ring-lav" onSubmit={submit} role="search">
            <span className="pl-3 text-muted"><SearchIcon /></span>
            <label htmlFor="intent" className="sr-only">Describe what you feel like playing</label>
            <input ref={input} id="intent" value={draft} onChange={(e) => setDraft(e.target.value)} placeholder="e.g. Something fun to play with friends..." autoComplete="off" className="min-h-11 min-w-0 flex-1 bg-transparent px-1 text-base text-warm placeholder:text-[#7c84a1] focus:outline-none focus-visible:!outline-none sm:text-lg" maxLength={120} />
            <button className="min-h-11 rounded-lg bg-violet px-5 font-semibold text-ground hover:brightness-110">Find games</button>
          </form>
          <div className="mt-3 flex flex-wrap gap-2" aria-label="Suggestions">
            {CHIPS.map((c) => <button key={c} type="button" onClick={() => { setDraft(c); actions.setIntent(c); }} className="rounded-full border border-line px-3.5 py-1.5 text-sm hover:bg-raised">{c}</button>)}
            <button type="button" onClick={() => { setDraft(""); actions.setSurprise(true); }} aria-pressed={p.surprise} className={`rounded-full border px-3.5 py-1.5 text-sm hover:bg-raised ${p.surprise ? "border-lav text-lav" : "border-line"}`}>Surprise me</button>
          </div>

          {showRow && (
            <div className="mt-4 flex flex-wrap items-center gap-2 text-sm" aria-label="Your preferences">
              <span className="text-muted">Your preferences:</span>
              {p.surprise && <span className="rounded-full bg-raised px-3 py-1">Wider variety</span>}
              {items.map((x) => (
                <span key={x.key} className={`inline-flex items-center gap-1.5 rounded-full py-1 pl-3 pr-1.5 ${x.hard ? "bg-[#2a2350] ring-1 ring-violet/60" : "bg-raised"}`} title={x.hard ? "Required: only games that list this are shown" : x.guess ? "A suggestion, so remove it if it doesn’t fit" : "Flexible preference"}>
                  {x.label}{x.hard && <span className="text-xs text-lav">required</span>}
                  <button type="button" onClick={x.remove} aria-label={`Remove ${x.label}`} className="grid h-5 w-5 place-items-center rounded-full text-muted hover:bg-black/30 hover:text-warm">×</button>
                </span>))}
              <button type="button" onClick={() => input.current?.focus()} className="text-lav underline underline-offset-2">Refine</button>
              {(intentActive || p.surprise) && <button type="button" onClick={() => { setDraft(""); actions.clearIntent(); }} className="text-muted underline underline-offset-2 hover:text-warm">Clear</button>}
            </div>)}
          {showRow && (() => { const n = [...intent.notes.filter((x) => !/isn't a tag/.test(x) || true)]; const aiNote = aiTags.length > 0; return (n.length > 0 || aiNote) && (
            <div className="mt-2 space-y-1 text-[13px] text-muted">
              {aiNote && <p>We didn’t recognise that phrase directly, so an AI model suggested these genres{ai?.why ? `: ${ai.why}` : "."} It’s a guess, so remove any that don’t fit.</p>}
              {n.filter((x) => !(aiNote && /couldn't map/.test(x))).map((x) => <p key={x}>{x}</p>)}
            </div>); })()}
        </section>

        {error && <p role="alert" className="mt-10 text-warn">We couldn’t load the games just now. Please refresh the page.</p>}

        <section className="mt-7" aria-labelledby="results-h" aria-busy={loading}>
          <h2 id="results-h" className="font-display text-2xl font-bold sm:text-3xl">{loading && p.intent ? "Finding games…" : h}</h2>
          <p className="mb-5 mt-1 text-muted">{loading && p.intent ? "Reading what you asked for." : sub}</p>
          {loading ? <Skeletons /> : empty ? (
            <div className="rounded-xl bg-surface p-6" role="status">
              <h3 className="font-display text-2xl font-bold">Let’s broaden your search</h3>
              <p className="mt-2 text-muted">We couldn’t find games matching all your preferences. Try adjusting your filters.</p>
              {items.length > 0 && <div className="mt-4 flex flex-wrap gap-2">{items.map((x) => <button key={x.key} type="button" onClick={x.remove} className="rounded-full border border-line px-3.5 py-1.5 text-sm hover:bg-raised">{x.hard ? `Drop “${x.label}” requirement` : `Remove ${x.label}`}</button>)}</div>}
              <p className="mt-4 text-sm text-muted">Required play styles stay in place unless you remove them.</p>
            </div>
          ) : (
            <Grid>{main.map((r, i) => <GameCard key={r.game_id} g={g(r.game_id)} rec={r} p={p} surface="home_for_you" tags={tags} eager={i < 5} />)}</Grid>
          )}
        </section>

        {rec && !loading && because.filter((b) => b.recs.length).map((b) => (
          <section key={b.id} className="mt-14" aria-label={`Because you liked ${g(b.id).title}`}><h2 className="font-display text-2xl font-bold">Because you liked {g(b.id).title}</h2>
            <div className="mt-5"><Grid>{b.recs.map((r) => <GameCard key={r.game_id} g={g(r.game_id)} rec={r} p={p} surface="home_because" />)}</Grid></div></section>))}

        {rec && night && night.r.confirmed.length > 0 && (
          <section className="mt-16 rounded-2xl bg-[#1b1326] p-6 sm:p-8" aria-label="Game Night">
            <div className="grid items-center gap-6 md:grid-cols-[1fr_auto]">
              <div><p className="text-xs font-semibold uppercase tracking-[.12em] text-[#f0b07a]">Game Night</p>
                <h2 className="mt-1 font-display text-2xl font-bold sm:text-3xl">Planning a night with friends?</h2>
                <p className="mt-2 max-w-xl text-[#cbbbd9]">Tell us who’s playing and where, and we’ll list games that support it.</p>
                <Link href="/game-night" className="mt-4 inline-flex min-h-11 items-center rounded bg-[#f0b07a] px-5 font-semibold text-[#1b1326]">Plan a Game Night →</Link></div>
              <ul className="flex gap-3">{night.r.confirmed.slice(0, 3).map((r) => { const gg = g(r.game_id); return (<li key={r.game_id} className="w-24 sm:w-28"><Link href={`/game/${gg.id}`} aria-label={gg.title}><GameVisual id={gg.id} genre={gg.genres[0]} title={gg.title} credit={false} className="aspect-[4/5] w-full rounded-lg" /><p className="mt-1.5 truncate text-sm">{gg.title}</p></Link></li>); })}</ul>
            </div>
          </section>)}
      </main>
      <footer className="border-t border-line px-6 py-6 text-[13px] text-muted"><div className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-3"><span>Game data: Wikidata (CC0). Images credited on each cover, from Wikimedia Commons.</span><span className="flex gap-5"><Link href="/behind" className="underline underline-offset-2 hover:text-warm">Data &amp; methodology</Link><Link href="/case-study" className="underline underline-offset-2 hover:text-warm">Case study</Link></span></div></footer>
    </>
  );
}
