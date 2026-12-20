"use client";
import { useMemo, useState } from "react";
import type { Recommender } from "@/lib/recommend/engine";
import { reasonLine } from "@/lib/text";
const TAGS = ["", "relaxing", "puzzle", "strategy", "funny", "horror", "co-op"];
/** Runs the real engine and shows what happens at each stage. Nothing here is scripted. */
export function Inspector({ rec }: { rec: Recommender }) {
  const popular = useMemo(() => rec.model.games.map((g, i) => ({ g, i })).sort((a, b) => b.g.train_users - a.g.train_users).slice(0, 60), [rec]);
  const [liked, setLiked] = useState<string[]>([popular[0].g.id]); const [tag, setTag] = useState("");
  const req = { liked, intent_tags: tag && tag !== "co-op" ? [tag] : [], any_specs: tag === "co-op" ? ["Co-op", "Online Co-op", "Local Co-op"] : [], limit: 8 };
  const { results, trace } = useMemo(() => rec.run(req), [rec, liked.join("|"), tag]); // eslint-disable-line
  const plain = useMemo(() => rec.run({ ...req, mmr_lambda: 1, cold_slots: 0 }).results.map((r) => r.game_id), [rec, liked.join("|"), tag]); // eslint-disable-line
  const toggle = (id: string) => setLiked((l) => (l.includes(id) ? l.filter((x) => x !== id) : l.length < 3 ? [...l, id] : l));
  const W = trace.weights; const f = (x: number | null) => (x === null ? "n/a" : x.toFixed(2));
  return (
    <div className="rounded-3xl border border-line bg-surface p-6">
      <div className="grid gap-6 md:grid-cols-2">
        <fieldset><legend className="text-xs font-semibold uppercase tracking-[.1em] text-muted">1 · Input: pick up to 3 liked games (or none)</legend>
          <div className="mt-2 flex max-h-40 flex-wrap gap-1.5 overflow-y-auto pr-1">{popular.map(({ g }) => (<button key={g.id} type="button" aria-pressed={liked.includes(g.id)} onClick={() => toggle(g.id)} className={`min-h-9 rounded-full border px-3 text-sm ${liked.includes(g.id) ? "border-violet bg-violet text-ground" : "border-line hover:bg-raised"}`}>{g.title}</button>))}</div></fieldset>
        <fieldset><legend className="text-xs font-semibold uppercase tracking-[.1em] text-muted">Optional intent</legend>
          <div className="mt-2 flex flex-wrap gap-1.5">{TAGS.map((t) => (<button key={t || "none"} type="button" aria-pressed={tag === t} onClick={() => setTag(t)} className={`min-h-9 rounded-full border px-3 text-sm ${tag === t ? "border-violet bg-violet text-ground" : "border-line hover:bg-raised"}`}>{t || "none"}</button>))}</div>
          <p className="mt-2 text-sm text-muted">“co-op” becomes a hard filter on listed specs; the others become content tags.</p></fieldset>
      </div>
      <ol className="mt-6 space-y-4 text-[15px]">
        <li><b className="text-lav">2 · Eligibility.</b> {trace.catalog} games in the catalog. {trace.excluded_by_profile} excluded because you liked or hid them, {trace.excluded_by_filters} by hard filters. <b>{trace.eligible} eligible.</b></li>
        <li><b className="text-lav">3 · Retrieval.</b> Mode: <b>{trace.mode === "personalized" ? "personalised" : "popularity fallback (no signal yet)"}</b>. Top candidates per source: content {trace.content_candidates}, collaborative {trace.cf_candidates}, popularity {trace.popularity_candidates}; union <b>{trace.pool}</b> distinct games.</li>
        <li><b className="text-lav">4 · Ranking.</b> Each source is turned into a rank percentile inside the pool, then blended with weights content {W.content}, CF {W.cf}, popularity {W.pop} (tuned on validation). A missing component is left out and the weights are renormalised for that game; it is never treated as zero.</li>
        <li><b className="text-lav">5 · Diversity.</b> MMR with λ={trace.mmr_lambda} reorders the shortlist so it is not eight near-duplicates.</li>
      </ol>
      <div className="mt-4 overflow-x-auto"><table className="w-full min-w-[560px] text-left text-[15px]"><caption className="sr-only">Ranked output with component scores</caption>
        <thead className="text-xs uppercase tracking-[.08em] text-muted"><tr><th className="py-2 pr-3">#</th><th className="pr-3">Game</th><th className="pr-3">Content</th><th className="pr-3">CF</th><th className="pr-3">Pop.</th><th className="pr-3">Blend</th><th className="pr-3">vs no diversity</th></tr></thead>
        <tbody>{results.map((r) => { const was = plain.indexOf(r.game_id); return (<tr key={r.game_id} className="border-t border-line align-top"><td className="py-2 pr-3">{r.rank}</td><td className="pr-3"><span className="font-semibold">{r.title}</span><span className="block text-sm text-lav">{reasonLine(r.reasons)}</span></td>
          <td className="pr-3">{f(r.components.content)}</td><td className="pr-3">{f(r.components.cf)}</td><td className="pr-3">{f(r.components.pop)}</td><td className="pr-3">{r.score >= 0 ? r.score.toFixed(2) : "n/a"}</td><td className="pr-3 text-muted">{was < 0 ? "added by diversity" : was + 1 === r.rank ? "same" : `was #${was + 1}`}</td></tr>); })}</tbody></table></div>
      <p className="mt-3 text-sm text-muted">Component values are rank percentiles within this request’s pool (0 to 1). They are not probabilities and not a “match percentage”. Model: {trace.model_version}.</p>
    </div>);
}
