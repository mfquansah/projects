"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { actions, useProfile } from "@/lib/store";
import type { Recommender } from "@/lib/recommend/engine";
import { GENRES, MODES } from "@/lib/prefs";

const Chip = ({ on, onClick, children }: { on: boolean; onClick: () => void; children: string }) => (<button type="button" aria-pressed={on} onClick={onClick} className={`rounded-full border px-3 py-1.5 text-sm ${on ? "border-violet bg-violet text-ground" : "border-line hover:bg-raised"}`}>{children}</button>);
const List = ({ label, ids, act, verb, title }: { label: string; ids: string[]; act: (id: string) => void; verb: string; title: (id: string) => string }) => (
  <section className="mt-6"><h3 className="text-xs font-semibold uppercase tracking-[.1em] text-muted">{label}</h3>
    {ids.length ? <ul className="mt-2 space-y-2">{ids.map((id) => (<li key={id} className="flex items-center justify-between gap-3"><Link className="underline-offset-2 hover:underline" href={`/game/${id}`}>{title(id)}</Link><button type="button" onClick={() => act(id)} className="text-sm text-muted underline underline-offset-2 hover:text-warm">{verb}</button></li>))}</ul> : <p className="mt-1 text-sm text-muted">Nothing yet.</p>}</section>);

export function Header({ rec }: { rec: Recommender | null }) {
  const p = useProfile(); const [open, setOpen] = useState(false);
  const title = (id: string) => (rec ? rec.model.games[rec.index(id) ?? -1]?.title : undefined) ?? id;
  const n = p.liked.length + p.saved.length + p.hidden.length + p.genres.length + p.modes.length;
  const ctx = { surface: "preferences" };
  useEffect(() => { if (!open) return; const f = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false); document.addEventListener("keydown", f); return () => document.removeEventListener("keydown", f); }, [open]);
  return (
    <>
      <header className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-x-3 gap-y-2 px-6 py-4">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-bold sm:gap-3 sm:text-xl"><span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-violet text-ground">✦</span>GameCompass</Link>
        <nav aria-label="Primary" className="flex items-center gap-1 text-[15px]"><Link href="/" className="hidden rounded px-3 py-2 hover:bg-raised md:block">Overview</Link><Link href="/case-study" className="hidden rounded px-3 py-2 hover:bg-raised md:block">Product case study</Link><Link href="/demo" className="hidden rounded px-3 py-2 hover:bg-raised sm:block">Discover</Link><Link href="/game-night" className="rounded px-4 py-2 hover:bg-raised">Game Night</Link><Link href="/about" className="hidden rounded px-4 py-2 hover:bg-raised md:block">About me</Link></nav>
        <button type="button" onClick={() => setOpen(true)} className="whitespace-nowrap rounded border border-line px-4 py-2 text-[15px] hover:bg-raised" aria-haspopup="dialog">My preferences{n > 0 && <span className="ml-2 rounded-full bg-violet px-2 py-0.5 text-xs font-bold text-ground">{n}</span>}</button>
      </header>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="My preferences" className="fixed inset-0 z-50 flex justify-end bg-black/60" onClick={() => setOpen(false)} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
          <div className="h-full w-full max-w-md overflow-y-auto bg-surface p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between"><h2 className="font-display text-2xl font-bold">My preferences</h2><button autoFocus onClick={() => setOpen(false)} className="rounded border border-line px-3 py-1">Close</button></div>
            <p className="mt-2 text-sm text-muted">Kept only in this browser. No account needed. Liked games and “Not for me” change your recommendations; saving for later does not.</p>
            <section className="mt-6"><h3 className="text-xs font-semibold uppercase tracking-[.1em] text-muted">Favorite genres</h3>
              <div className="mt-2 flex flex-wrap gap-2">{GENRES.map((g) => <Chip key={g} on={p.genres.includes(g)} onClick={() => actions.toggleGenre(g)}>{g}</Chip>)}</div></section>
            <section className="mt-6"><h3 className="text-xs font-semibold uppercase tracking-[.1em] text-muted">How I like to play</h3>
              <div className="mt-2 flex flex-wrap gap-2">{MODES.map((m) => <Chip key={m} on={p.modes.includes(m)} onClick={() => actions.toggleMode(m)}>{m}</Chip>)}</div>
              <p className="mt-2 text-xs text-muted">Genres and play style shape your home view when you haven’t searched. A play style limits results to games that record it.</p></section>
            <List label="Liked games" ids={p.liked} act={(id) => actions.like(id, ctx)} verb="Remove" title={title} />
            <List label="Saved for later" ids={p.saved} act={(id) => actions.save(id, ctx)} verb="Remove" title={title} />
            <List label="Hidden (“Not for me”)" ids={p.hidden} act={(id) => actions.hide(id, ctx)} verb="Restore" title={title} />
            <button type="button" onClick={() => { actions.reset(); setOpen(false); }} className="mt-8 rounded border border-warn px-5 py-2 text-warn hover:bg-raised">Reset my preferences</button>
          </div>
        </div>
      )}
    </>
  );
}
