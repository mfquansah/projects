"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useMemo } from "react";
import { Header } from "@/components/Header";
import { GameCard, Modes } from "@/components/GameCard";
import { GameVisual } from "@/components/GameVisual";
import { ActionBar } from "@/components/Actions";
import { useRecommender } from "@/lib/useRecommender";
import { actions, useProfile } from "@/lib/store";
import { reasonLine, allReasonLines } from "@/lib/text";

export default function Detail() {
  const { id } = useParams<{ id: string }>(); const { rec } = useRecommender(); const p = useProfile();
  const gi = rec?.index(id); const g = rec && gi !== undefined ? rec.model.games[gi] : null;
  useEffect(() => { if (g) actions.log({ type: "game_detail_view", surface: "detail", game_id: g.id }); }, [g?.id]); // eslint-disable-line
  const why = useMemo(() => {
    if (!rec || !g) return null;
    const all = rec.recommend({ liked: p.liked.filter((x) => x !== g.id), hidden: p.hidden.filter((x) => x !== g.id), limit: 200, cold_slots: 0, candidate_pool: 400 });
    return all.find((r) => r.game_id === g.id) ?? null;
  }, [rec, g?.id, p.liked.join("|"), p.hidden.join("|")]); // eslint-disable-line
  const similar = useMemo(() => (rec && g ? rec.recommend({ liked: [g.id], hidden: p.hidden, limit: 4, cold_slots: 0 }) : []), [rec, g?.id, p.hidden.join("|")]); // eslint-disable-line
  if (rec && !g) return (<><Header rec={rec} /><main className="mx-auto max-w-[1120px] px-6 py-16"><p>That game isn’t in this catalog.</p><Link className="underline" href="/">Back to discovery</Link></main></>);
  return (
    <>
      <Header rec={rec} />
      <main className="mx-auto max-w-[1120px] px-6 pb-24">
        <Link href="/demo" className="text-muted underline-offset-2 hover:underline">← Back to discovery</Link>
        {g && (<>
          <section className="mt-6 grid overflow-hidden rounded-3xl border border-line bg-surface md:grid-cols-2">
            <GameVisual id={g.id} genre={g.genres[0]} title={g.title} eager className="h-72 w-full md:h-full md:min-h-[360px]" />
            <div className="flex flex-col gap-3 p-8">
              <p className="text-xs font-semibold uppercase tracking-[.12em] text-muted">{g.genres.slice(0, 3).join(" · ")}</p>
              <h1 className="font-display text-4xl font-bold leading-tight sm:text-5xl">{g.title}</h1>
              <p className="text-muted">{[g.developer, g.release && `Released ${g.release}`].filter(Boolean).join(" · ")}</p>
              <Modes g={g} />
              <ActionBar id={g.id} p={p} ctx={{ surface: "detail", model_version: rec!.model.model_version }} big />
              <p className="text-sm text-muted">This is a discovery prototype. It can’t launch or stream games, and it doesn’t know where or on what device this game is available.</p>
            </div>
          </section>
          <section className="mt-10 grid gap-8 md:grid-cols-2">
            <div><h2 className="font-display text-2xl font-bold">Tags in the source data</h2>
              <ul className="mt-3 flex flex-wrap gap-2">{g.tags.slice(0, 14).map((t) => <li key={t} className="rounded bg-raised px-3 py-1 text-[15px]">{t}</li>)}</ul>
              <h3 className="mt-6 text-xs font-semibold uppercase tracking-[.1em] text-muted">Source</h3>
              <p className="text-[15px] text-muted">{rec!.model.meta?.dataset === "wikidata" ? <>Wikidata record {g.id} (structured data, CC0; community-maintained). {g.url && <a className="underline" href={g.url} target="_blank" rel="noreferrer noopener">View the Wikidata record</a>}</> : <>UCSD Steam Video Game and Bundle Data, record {g.id}. {g.url && <a className="underline" href={g.url} target="_blank" rel="noreferrer noopener">Store page recorded in the dataset (may have changed)</a>}</>}</p>
              {g.platforms && g.platforms.length > 0 && <p className="mt-2 text-[15px] text-muted">Platforms recorded: {g.platforms.slice(0, 8).join(", ")}. This is platform compatibility, not cloud or service availability.</p>}</div>
            <div><h2 className="font-display text-2xl font-bold">Why recommended?</h2>
              {why ? (<div className="mt-3 rounded-2xl border border-line bg-surface p-5"><p className="text-lav">✦ {reasonLine(why.reasons)}</p>
                {allReasonLines(why.reasons).map((l) => <p key={l} className="mt-2 text-[15px] text-muted">{l}</p>)}
                <details className="mt-3 text-sm text-muted"><summary className="cursor-pointer">Technical detail</summary>
                  <p className="mt-2">Rank {why.rank} for your current profile · mode: {why.mode} · model {why.model_version}</p>
                  <p>Rank-based component scores (0 to 1, not probabilities): content {why.components.content?.toFixed(2) ?? "n/a"}, collaborative {why.components.cf?.toFixed(2) ?? "n/a"}, popularity {why.components.pop?.toFixed(2) ?? "n/a"}.</p></details></div>)
                : <p className="mt-3 text-muted">{p.liked.length ? "This game isn’t among the strongest matches for your current likes." : "Like a few games and this panel will explain how this one relates to your taste."}</p>}</div>
          </section>
          <section className="mt-14" aria-label="Similar games"><h2 className="font-display text-3xl font-bold">Similar games</h2>
            <p className="text-muted">Ranked by the same engine, starting from this game alone.</p>
            <div className="mt-5 grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 lg:grid-cols-4">{similar.map((r) => <GameCard key={r.game_id} g={rec!.model.games[rec!.index(r.game_id)!]} rec={r} p={p} surface="detail_similar" compact />)}</div></section>
        </>)}
      </main>
    </>
  );
}
