"use client";
import Link from "next/link";
import { useState } from "react";
import { actions, useProfile } from "@/lib/store";
import type { Recommender } from "@/lib/recommend/engine";

export function Header({ rec }: { rec: Recommender | null }) {
  const p = useProfile(); const [open, setOpen] = useState(false);
  const title = (id: string) => (rec ? rec.model.games[rec.index(id) ?? -1]?.title : undefined) ?? id;
  const List = ({ label, ids }: { label: string; ids: string[] }) => (
    <section className="mt-5"><h3 className="text-xs font-semibold uppercase tracking-[.1em] text-muted">{label}</h3>
      {ids.length ? <ul className="mt-2 space-y-1">{ids.map((id) => <li key={id}><Link className="underline-offset-2 hover:underline" href={`/game/${id}`}>{title(id)}</Link></li>)}</ul> : <p className="mt-1 text-muted">Nothing yet.</p>}</section>);
  return (
    <>
      <div className="bg-[#1a2040] px-6 py-2 text-center text-xs text-muted">{rec?.model.meta?.banner ?? "Independent prototype. Not an Amazon Luna product; availability and prices are not modeled."}</div>
      <header className="mx-auto flex max-w-[1120px] flex-wrap items-center justify-between gap-x-3 gap-y-2 px-6 py-4">
        <Link href="/" className="flex items-center gap-2 font-display text-lg font-bold sm:gap-3 sm:text-xl"><span aria-hidden className="grid h-9 w-9 place-items-center rounded-full bg-violet text-ground">✦</span>GameCompass</Link>
        <nav aria-label="Primary" className="flex items-center gap-1 text-[15px]"><Link href="/" className="hidden rounded px-3 py-2 hover:bg-raised md:block">Overview</Link><Link href="/case-study" className="hidden rounded px-3 py-2 hover:bg-raised md:block">Product case study</Link><Link href="/demo" className="hidden rounded px-3 py-2 hover:bg-raised sm:block">Discover</Link><Link href="/game-night" className="rounded px-4 py-2 hover:bg-raised">Game Night</Link><Link href="/about" className="hidden rounded px-4 py-2 hover:bg-raised md:block">About me</Link></nav>
        <button type="button" onClick={() => setOpen(true)} className="whitespace-nowrap rounded border border-line px-4 py-2 text-[15px] hover:bg-raised" aria-haspopup="dialog"><span className="hidden sm:inline">Your taste</span><span className="sm:hidden">Taste</span> ({p.liked.length + p.saved.length + p.hidden.length})</button>
      </header>
      {open && (
        <div role="dialog" aria-modal="true" aria-label="Your taste" className="fixed inset-0 z-50 flex justify-end bg-black/60" onClick={() => setOpen(false)} onKeyDown={(e) => e.key === "Escape" && setOpen(false)}>
          <div className="h-full w-full max-w-md overflow-y-auto bg-surface p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between"><h2 className="font-display text-2xl font-bold">Your taste, so far</h2><button autoFocus onClick={() => setOpen(false)} className="rounded border border-line px-3 py-1">Close</button></div>
            <p className="mt-2 text-sm text-muted">Stored only in this browser. Likes and “Not for me” change your recommendations; saves do not.</p>
            <List label="Liked" ids={p.liked} /><List label="Saved for later" ids={p.saved} /><List label="Hidden" ids={p.hidden} />
            <p className="mt-5 text-sm text-muted">{p.events.length} local events recorded (never sent anywhere).</p>
            <button type="button" onClick={() => { actions.reset(); setOpen(false); }} className="mt-4 rounded border border-warn px-5 py-2 text-warn hover:bg-raised">Reset personalization</button>
          </div>
        </div>
      )}
    </>
  );
}
