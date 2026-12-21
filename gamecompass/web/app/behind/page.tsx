"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { Header } from "@/components/Header";
import { TradeoffChart } from "@/components/Trade";
import { Inspector } from "@/components/Inspector";
import { useRecommender } from "@/lib/useRecommender";
import { R, findings, rowsFor, f3, pct } from "@/lib/findings";
import W from "@/lib/wikidata_coverage.json";

const COHORTS: [string, string][] = [["returning", "Returning (5+ prior)"], ["sparse", "Sparse (1 to 4 prior)"], ["new", "New (no history)"], ["item_cold", "Cold items (≤5 train users)"]];
const Sec = ({ id, title, children }: { id: string; title: string; children: React.ReactNode }) => (<section id={id} className="mt-16"><h2 className="font-display text-3xl font-bold">{title}</h2><div className="mt-4 space-y-4 text-[17px] text-muted">{children}</div></section>);

export default function Behind() {
  const { rec } = useRecommender(); const [cohort, setCohort] = useState("returning"); const F = useMemo(findings, []);
  const rows = rowsFor(cohort); const c = R.test_cohorts; const d = R.data;
  const sample = useMemo(() => (rec ? JSON.stringify(rec.run({ liked: [rec.model.games.slice().sort((a, b) => b.train_users - a.train_users)[0].id], any_specs: ["Co-op"], limit: 2 }).results.map((r) => ({ game_id: r.game_id, rank: r.rank, mode: r.mode, components: r.components, reasons: r.reasons, model_version: r.model_version })), null, 1) : null), [rec]);
  return (
    <>
      <Header rec={rec} />
      <main className="mx-auto max-w-[1000px] px-6 pb-24">
        <Link href="/" className="text-muted hover:underline">← Back to GameCompass</Link>
        <p className="mt-6 text-xs font-semibold uppercase tracking-[.12em] text-lav">For product leaders, engineers and hiring managers</p>
        <h1 className="mt-2 font-display text-4xl font-bold leading-[1.05] sm:text-6xl">Behind the recommendations</h1>
        <p className="mt-5 max-w-3xl text-xl text-muted">I wanted to explore what game discovery could look like for people who don’t necessarily identify as gamers. GameCompass takes real game data and a player’s preferences, context and feedback to recommend relevant options. Behind the experience is a reusable personalization service that makes the ranking decisions measurable and explainable.</p>
        <p className="mt-4 rounded-2xl border border-line bg-surface p-4 text-[15px] text-muted"><b className="text-warm">Disclosure.</b> Independent prototype built with generative AI under my direction. Catalog and historical interaction sources are documented below. This is not an Amazon Luna product or a live cloud-gaming service. Offline recommendation results do not establish online customer or business impact.</p>
        <nav aria-label="On this page" className="mt-6 flex flex-wrap gap-2 text-sm">{[["pipeline", "Pipeline"], ["data", "Data"], ["public", "Public catalog"], ["results", "Results"], ["coldstart", "Cold start"], ["inspect", "Inspect a request"], ["service", "Shared service"], ["experiment", "Experiment plan"], ["limits", "Limits"]].map(([h, l]) => <a key={h} href={`#${h}`} className="rounded border border-line px-3 py-1 hover:bg-raised">{l}</a>)}</nav>

        <Sec id="pipeline" title="The pipeline in four steps">
          <div className="grid gap-4 sm:grid-cols-2">{[["01 · Retrieve", "Pull a few hundred plausible games from three sources: content similarity (TF-IDF over title, tags, genres and play modes), item-item collaborative similarity from historical play, and historical popularity. A gap in one source doesn’t empty the list."], ["02 · Rank", "Blend the sources with rank-based, bounded scores and validation-tuned weights. Hard constraints (hidden games, required play modes) are applied first and are never traded for a higher score."], ["03 · Diversify", "Maximal marginal relevance re-orders the shortlist so it isn’t five of the same thing."], ["04 · Explain", "Reasons come from the signal that actually contributed: shared tags with a liked game, co-play evidence with a count, a requested tag, or a listed play mode. No invented “92% match”."]].map(([t, b]) => (<div key={t} className="rounded-2xl border border-line bg-surface p-5"><h3 className="font-display text-xl font-bold text-warm">{t}</h3><p className="mt-2 text-[16px]">{b}</p></div>))}</div>
        </Sec>

        <Sec id="data" title="Data and protocol">
          <p>Source: UCSD Steam Video Game and Bundle Data (Kang and McAuley, 2018; Wan and McAuley, 2018; Pathak et al., 2017). It is historical research data, not a Luna catalog, and no availability, price or device claim is made. The release states no license, so raw data and trained artifacts stay private and only aggregates are published here.</p>
          <ul className="list-disc space-y-1 pl-6"><li>{d.reviews.toLocaleString()} reviews, {d.users.toLocaleString()} users, {d.items.toLocaleString()} reviewed games, {d.date_min} to {d.date_max}. {pct(d.join_rate, 0)} of reviews join to the {d.catalog_rows.toLocaleString()}-row metadata file.</li>
            <li><b className="text-warm">Positive signal:</b> a review with at least {R.protocol.min_hours} hours played, deduplicated per user and game ({d.positive_interactions.toLocaleString()} positives, {d.positive_users.toLocaleString()} users). This is an <i>engagement</i> signal, not a like: this release has no rating field.</li>
            <li><b className="text-warm">Split:</b> chronological. Train up to {R.protocol.train_end}; validation to {R.protocol.val_end}; test after. Fixed before results. Weights were tuned on validation only.</li>
            <li><b className="text-warm">Candidate universe:</b> {c.universe_size.toLocaleString()} of {c.catalog_size.toLocaleString()} games with a known release date on or before the window start; full-universe ranking, no sampled negatives. History already played is excluded from results.</li>
            <li>Checksums: games <code className="break-all text-xs">{d.sha_games.slice(0, 16)}…</code>, reviews <code className="break-all text-xs">{d.sha_reviews.slice(0, 16)}…</code> (SHA-256).</li></ul>
        </Sec>

        <Sec id="public" title="The public catalog: Wikidata, and what it cannot do">
          <p>The Steam research data has no stated redistribution license, so it can’t power a public site. The public build uses a separate catalog from <b className="text-warm">Wikidata</b> (structured facts are CC0), fetched on {W.retrieved} with documented, rate-limited queries: video games that have a Steam application ID, the {W.candidates.toLocaleString()} best documented, of which {W.kept_with_english_label.toLocaleString()} have an English label. No images, article text or third-party assets are used.</p>
          <div className="overflow-x-auto"><table className="w-full min-w-[480px] text-left text-[15px] text-warm"><caption className="mb-2 text-left text-sm text-muted">Field coverage across the {W.kept_with_english_label.toLocaleString()} public-catalog games. Missing means unknown, never “no”.</caption>
            <thead className="text-xs uppercase tracking-[.08em] text-muted"><tr><th className="py-2 pr-3">Field</th><th className="pr-3">Games</th><th>Share</th></tr></thead>
            <tbody>{([["Genre", W.coverage.genre], ["Release date", W.coverage.release_date], ["Single-player recorded", W.coverage.single_player], ["Multiplayer or co-op recorded", W.coverage.multiplayer_or_coop], ["Co-op recorded", W.coverage.co_op], ["Same-room play recorded", W.coverage.same_room_listed], ["Online play recorded", W.coverage.online_listed], ["ESRB rating recorded", W.coverage.esrb], ["PEGI rating recorded", W.coverage.pegi]] as [string, number][]).map(([l, v]) => (<tr key={l} className="border-t border-line"><td className="py-2 pr-3">{l}</td><td className="pr-3">{v.toLocaleString()}</td><td>{pct(v / W.kept_with_english_label, 0)}</td></tr>))}</tbody></table></div>
          <ul className="list-disc space-y-1 pl-6"><li>This is a <b className="text-warm">content-only</b> recommender. There are no play or review records for these games, so there is no collaborative signal and no popularity. For cold starts it shows games ordered by Wikipedia sitelink count, labelled as “widely documented”, which is not a measure of how many people play them.</li>
            <li>The hybrid weights are the brief’s untuned initial hypotheses. <b className="text-warm">The public model has not been evaluated offline</b>, because there is no behavioural data to evaluate it on. The results below are for the Steam research data and are not claims about this catalog.</li>
            <li>Game Night uses recorded ESRB ratings for the age filter and leaves out games with no recorded rating. Wikidata is community-maintained, so ratings are guidance: check them before you play. Same-room play is recorded for very few games, so expect short lists.</li>
            <li>Platforms are compatibility metadata, not cloud or service availability. Player counts and session lengths are not in Wikidata.</li></ul>
        </Sec>

        <Sec id="results" title="What the offline evaluation found (Steam research data, run locally)">
          <ul className="space-y-2 text-warm">{F.map((f) => <li key={f.id} className="rounded-xl border border-line bg-surface p-3 text-[16px]">{f.text}</li>)}</ul>
          <div role="tablist" aria-label="Cohort" className="flex flex-wrap gap-2 pt-2">{COHORTS.map(([k, l]) => (<button key={k} role="tab" aria-selected={cohort === k} onClick={() => setCohort(k)} className={`min-h-10 rounded border px-4 text-sm font-semibold ${cohort === k ? "border-violet bg-violet text-ground" : "border-line hover:bg-raised"}`}>{l}</button>))}</div>
          <div className="overflow-x-auto"><table className="w-full min-w-[640px] text-left text-[15px] text-warm"><caption className="mb-2 text-left text-sm text-muted">Test window, K=10. {rows[0].users.toLocaleString()} sampled users of {c.eligible_users[cohort as keyof typeof c.eligible_users].toLocaleString()} eligible (deterministic sample, seed {R.protocol.seed}). Intervals are 95% user-bootstrap.</caption>
            <thead className="text-xs uppercase tracking-[.08em] text-muted"><tr><th className="py-2 pr-3">Model</th><th className="pr-3">Recall@10</th><th className="pr-3">NDCG@10 [95% CI]</th><th className="pr-3">Hit@10</th><th className="pr-3">Coverage</th><th>Diversity</th></tr></thead>
            <tbody>{rows.map((r) => (<tr key={r.model} className="border-t border-line"><td className="py-2 pr-3 font-semibold">{r.label}</td><td className="pr-3">{f3(r.recall10)}</td><td className="pr-3">{f3(r.ndcg10)} <span className="text-muted">[{f3(r.ci_ndcg10[0])}, {f3(r.ci_ndcg10[1])}]</span></td><td className="pr-3">{f3(r.hit10)}</td><td className="pr-3">{pct(r.coverage10)}</td><td>{r.ild ? r.ild.toFixed(2) : "n/a"}</td></tr>))}</tbody></table></div>
          <p className="text-sm">These rows are the main evaluation, before the one-slot cold-item fix described under “Cold start”. Coverage is the share of the eligible catalog recommended to the evaluated users. Diversity is 1 minus the mean pairwise TF-IDF cosine inside a list. Hybrid weights frozen from validation: content {R.frozen_weights.content}, CF {R.frozen_weights.cf}, popularity {R.frozen_weights.pop}. The brief’s initial weights are the “initial” row.</p>
          <h3 className="pt-4 font-display text-xl font-bold text-warm">Relevance versus reach (returning users)</h3><TradeoffChart />
          <p>Hard-constraint check: {R.constraint_check.violations} violations in {R.constraint_check.results.toLocaleString()} results across {R.constraint_check.requests} requests (required spec “Local Co-op”). Latency: p50 {R.latency_ms.p50_warm.toFixed(1)} ms, p95 {R.latency_ms.p95_warm.toFixed(1)} ms ({R.latency_ms.note}; {R.env.cpus} CPUs, Python {R.env.python}).</p>
        </Sec>

        <Sec id="coldstart" title="Cold start, and what I tried">
          <p>Two cold starts matter. A <b className="text-warm">new user</b> has no history, so the product asks for a few liked games or a mood, and until then shows popular games labelled as not personalised. A <b className="text-warm">new game</b> has metadata but no plays, so only the content model can retrieve it.</p>
          <p>The tuned hybrid scored about zero on cold items because a low-support game’s popularity rank counted as a near-zero component. I compared seven predeclared fixes on validation only, with a written rule: maximise cold-item NDCG without losing more than 5% on returning and sparse users. Treating popularity as unavailable below five users found many cold items but roughly halved warm relevance, so it was rejected. The admissible fix reserves one slot for a labelled, content-matched new title: cold-item NDCG@10 went from {f3(R.cold_fix.test.item_cold.hybrid_before.ndcg10)} to {f3(R.cold_fix.test.item_cold.hybrid_after.ndcg10)} with returning users unchanged ({f3(R.cold_fix.test.returning.hybrid_before.ndcg10)} to {f3(R.cold_fix.test.returning.hybrid_after.ndcg10)}). It is still below the content-only model. This is a trade-off, not a solution, and since the weakness was first seen on test, that rerun is not a clean holdout.</p>
        </Sec>

        <Sec id="inspect" title="Inspect a request">
          <p>This runs the real engine in your browser on {rec ? `the ${rec.model.meta?.source_name} catalog (${rec.model.games.length.toLocaleString()} games)` : "the loaded catalog"}. Change the inputs and watch every stage change. {rec?.model.meta?.dataset === "wikidata" ? "The public catalog has no collaborative component, so that stage is empty here." : ""}</p>
          {rec ? <Inspector rec={rec} /> : <p className="rounded-2xl border border-line bg-surface p-4 text-[15px]">The interactive inspector needs the local model file (<code>web/public/data/model.json</code>), which is generated by <code>recommender/export_public.py</code>.</p>}
        </Sec>

        <Sec id="service" title="One service, several surfaces">
          <p>Every surface calls the same function: the home feed, game detail, Game Night and the HTTP route <code>POST /api/recommendations</code> (bounded request size and result limit; no profile identifiers accepted). The TypeScript engine is a port of the Python reference and is checked against 40 Python-generated golden cases for identical games, order and reason codes. A web, TV or mobile client would send the same request. Live sample from this build:</p>
          {sample ? <pre className="overflow-x-auto rounded-2xl border border-line bg-surface p-4 text-xs text-warm">{`request: { liked: [<most popular game>], any_specs: ["Co-op"], limit: 2 }\nresponse:\n${sample}`}</pre> : <p className="text-sm">Sample appears when the local model is present.</p>}
        </Sec>

        <Sec id="experiment" title="How I would test this for real (not performed)">
          <ul className="list-disc space-y-1 pl-6"><li><b className="text-warm">Hypothesis:</b> adaptive personalization shortens time to discover a wanted game and raises first play versus existing discovery.</li>
            <li><b className="text-warm">Design:</b> randomise by account across surfaces; control is existing popularity-led discovery, treatment is the eligible hybrid.</li>
            <li><b className="text-warm">Primary metric:</b> first-play rate within a defined discovery-exposure window. <b className="text-warm">Secondary:</b> time to first play, session starts, D7 return, discovery breadth.</li>
            <li><b className="text-warm">Guardrails:</b> load latency, no-result rate, eligibility violations, hide/dismiss rate, over-concentration on a few titles.</li>
            <li><b className="text-warm">Before launch:</b> define exposure and attribution, then compute power and minimum detectable effect from the <i>observed</i> baseline. I have no baseline and I invent none.</li>
            <li>Production events I would add (none are observed in this demo): <code>game_launch_requested</code>, <code>stream_started</code>, <code>meaningful_play</code>, <code>return_session</code>. “View details” is not first play.</li></ul>
        </Sec>

        <Sec id="limits" title="Limits and what comes next">
          <ul className="list-disc space-y-1 pl-6"><li>The behavior signal is reviews with playtime, skewed toward popular games and apparently each game’s most recent reviews. It favours popularity and makes the chronological split harsh for some titles.</li>
            <li>Tags, genres and play modes come from a roughly 2018 scrape, not point-in-time snapshots, so time-varying metadata leakage is possible. Only release date is used for the as-of universe.</li>
            <li>Samples are 2,000 users per cohort (1,500 for cold items) and the cohorts are users who reviewed in the window.</li>
            <li>No labeled data exists for typed intent or Game Night, so those were checked with unit tests and by hand, not scored offline. Intent parsing is a keyword dictionary, with a small language model used only as a fallback when no keyword matches; the fallback was not evaluated offline.</li>
            <li>The source has no player counts, age ratings or session lengths, so Game Night can verify play mode only and says so.</li>
            <li><b className="text-warm">Next trade-off:</b> the evidence says popularity is a strong baseline here, so the highest-value next step is better signals (explicit likes, recency, session context) and a real online test, not a heavier model.</li></ul>
          <p className="text-sm">Attribution: UCSD Steam Video Game and Bundle Data. Kang and McAuley, “Self-attentive sequential recommendation”, ICDM 2018; Wan and McAuley, “Item recommendation on monotonic behavior chains”, RecSys 2018; Pathak, Gupta and McAuley, “Generating and personalizing bundle recommendations on Steam”, SIGIR 2017. Artwork is original generated abstract tiles. Not affiliated with Amazon, Luna or Valve.</p>
        </Sec>
      </main>
    </>
  );
}
