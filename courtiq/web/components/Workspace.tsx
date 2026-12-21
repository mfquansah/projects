"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { GameFile, IndexEntry } from "@/lib/types";
import { dateLabel, loadCatalog, loadGame } from "@/lib/catalog";
import { CATEGORY_LABEL, cursorAt, feedAt, fmtClock, fmtStamp, marginSeries, periodLabel, periodStart, visibleTotal, type FeedItem } from "@/lib/replay";
import StoryFeed, { type Ctx } from "./StoryFeed";
import ContextPanel from "./ContextPanel";
import SavedPanel from "./SavedPanel";
import GraphicDialog from "./GraphicDialog";
import Tour, { type TourStep } from "./Tour";
import { SHAREABLE_PUBLIC, arrange, bigStat, buildFormats, scoreAt, sharePath, statLine, type AudienceKey, type SavedStory, type SortKey } from "@/lib/stories";
import type { GraphicInput } from "@/lib/graphic";
import Performance from "./Performance";
import Explorer from "./Explorer";
import Quality from "./Quality";

const SPEEDS = [1, 5, 15]; const BASE_GAME_SECONDS_PER_SECOND = 8;

const TOUR: TourStep[] = [
  { title: "Start a replay", body: "We will play this game from the start at 15× until the first story appears, then pause. You can stop at any time.", action: "Play to the first story" },
  { title: "A story surfaced", body: "The replay paused as soon as the engine found something. Nothing after this moment has been shown or used.", action: "Expand the story" },
  { title: "What happened, and why it matters", body: "Facts, context and interpretation are kept apart. The rule that surfaced the story is stated.", action: "Inspect the evidence" },
  { title: "Evidence", body: "Every number traces to the events below it, and the chart highlights the interval.", action: "Change the format" },
  { title: "Same facts, different packaging", body: "The editorial version is editable. If you add a new figure, CourtIQ flags it as unverified.", action: "Preview a graphic" },
  { title: "Ready to share", body: "The graphic is built from the verified story and marked synthetic. Download it, or use Share for a link.", action: "Finish" },
];

export default function Workspace({ gameId, initialStory, initialAt }: { gameId: string | null; initialStory: string | null; initialAt?: string | null }) {
  const [index, setIndex] = useState<IndexEntry[] | null>(null);
  const [game, setGame] = useState<GameFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(5);
  const [audience, setAudience] = useState<AudienceKey>("All"); const [category, setCategory] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>("relevance");
  const [evidenceId, setEvidenceId] = useState<string | null>(initialStory);
  const [saved, setSaved] = useState<SavedStory[]>([]); const [savedOpen, setSavedOpen] = useState(false);
  const [graphic, setGraphic] = useState<{ input: GraphicInput; filename: string } | null>(null);
  const [tour, setTour] = useState<number | null>(null); const [tourWaiting, setTourWaiting] = useState(false);
  const [played, setPlayed] = useState(false);
  const [isDesktop, setIsDesktop] = useState(true); const [ctxOpen, setCtxOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(initialStory);
  const [recap, setRecap] = useState(false);
  const [tab, setTab] = useState<"stories" | "performance" | "explorer">("stories");
  const [scope, setScope] = useState<"now" | "window" | "full">("now");
  const [explorerIds, setExplorerIds] = useState<{ ids: string[]; label: string } | null>(null);
  const [qualityOpen, setQualityOpen] = useState(false);
  const tRef = useRef(0);

  useEffect(() => { loadCatalog().then(setIndex).catch(() => setIndex([])); }, []);
  useEffect(() => {
    setGame(null); setError(null); setCursor(0); tRef.current = 0; setPlaying(false); setRecap(false); setScope("now"); setExplorerIds(null);
    if (!gameId) return;
    loadGame(gameId).then((g) => {
      setGame(g);
      if (initialAt) { const i = g.events.findIndex((e) => String(e.sequence) === initialAt); if (i >= 0) { setCursor(i); tRef.current = g.events[i].elapsed_s; } }
    }).catch((e) => setError(String(e.message ?? e)));
    try { setSaved(JSON.parse(localStorage.getItem(`courtiq:saved:${gameId}`) ?? "[]")); } catch { setSaved([]); }
  }, [gameId]); // eslint-disable-line
  useEffect(() => { if (playing) setPlayed(true); }, [playing]);
  useEffect(() => { if (gameId) try { localStorage.setItem(`courtiq:saved:${gameId}`, JSON.stringify(saved)); } catch { /* storage unavailable */ } }, [saved, gameId]);
  useEffect(() => { const mq = window.matchMedia("(min-width: 1024px)"); const f = () => setIsDesktop(mq.matches); f(); mq.addEventListener("change", f); return () => mq.removeEventListener("change", f); }, []);

  const events = game?.events ?? [];
  const last = events.length - 1;
  const cur = events[cursor];

  // Playback: advance a fractional game clock; the cursor only ever moves forward during play.
  useEffect(() => {
    if (!playing || !game) return;
    let raf = 0, prev = performance.now();
    const tick = (now: number) => {
      const dt = (now - prev) / 1000; prev = now;
      tRef.current += dt * speed * BASE_GAME_SECONDS_PER_SECOND;
      const next = Math.max(cursor, cursorAt(game.events, tRef.current));
      if (next !== cursor) setCursor(next);
      if (next >= last) { setPlaying(false); return; }
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, speed, game, cursor, last]);

  const seekCursor = useCallback((i: number) => { const c = Math.max(0, Math.min(last, i)); setCursor(c); tRef.current = game?.events[c]?.elapsed_s ?? 0; }, [game, last]);
  const seekTime = useCallback((t: number) => { if (game) seekCursor(cursorAt(game.events, t)); }, [game, seekCursor]);
  const jumpPeriod = (p: number) => seekCursor(Math.max(0, cursorAt(events, periodStart(p) + 0.001) - 0)); // first event at/after the period start

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const tag = (e.target as HTMLElement)?.tagName; if (tag === "TEXTAREA" || tag === "INPUT" || tag === "SELECT") return;
      if (e.key === " " && tag !== "BUTTON") { e.preventDefault(); setPlaying((p) => !p); }
      if (e.key === "ArrowRight") { setPlaying(false); seekCursor(cursor + 1); }
      if (e.key === "ArrowLeft") { setPlaying(false); seekCursor(cursor - 1); }
    };
    window.addEventListener("keydown", onKey); return () => window.removeEventListener("keydown", onKey);
  }, [cursor, seekCursor]);

  const seqNow = cur?.sequence ?? -1;
  const allFeed = useMemo(() => (game ? feedAt(game.stories, seqNow) : []), [game, seqNow]);
  const audienceFeed = useMemo(() => arrange(allFeed, audience, sort), [allFeed, audience, sort]);
  const items = useMemo(() => (category ? audienceFeed.filter((f) => f.story.category === category) : audienceFeed), [audienceFeed, category]);
  const categories = useMemo(() => Array.from(new Set(audienceFeed.map((f) => f.story.category))), [audienceFeed]);
  useEffect(() => {
    if (tour === 0 && tourWaiting && allFeed.length > 0) { setPlaying(false); setTourWaiting(false); setSelectedId(allFeed[0].story.story_id); setTour(1); }
  }, [tour, tourWaiting, allFeed]);
  const selected = allFeed.find((f) => f.story.story_id === selectedId) ?? null;
  const total = game ? visibleTotal(game.events, cursor) : 2880;
  const highlight = selected ? { start: events[selected.snap.start_sequence]?.elapsed_s ?? 0, end: selected.snap.elapsed_s } : null;
  // Analytics scope. "Full game" exists only in the completed-game recap; in replay every view is clipped to the cursor.
  const scopeKind = scope === "full" && !recap ? "now" : scope === "window" && !selected ? "now" : scope;
  const scoped = !game ? [] : scopeKind === "full" ? events : scopeKind === "window" && selected ? events.slice(selected.snap.start_sequence, selected.snap.as_of_sequence + 1) : events.slice(0, cursor + 1);
  const scopeLabel = scopeKind === "full" ? "full-game recap" : scopeKind === "window" && selected ? `selected story window (${fmtStamp(events[selected.snap.start_sequence].period, events[selected.snap.start_sequence].clock_remaining_s)} to ${fmtStamp(selected.snap.period, selected.snap.clock_remaining_s)})` : cur ? `current replay state, through ${fmtStamp(cur.period, cur.clock_remaining_s)}` : "";
  const runs = allFeed.filter((f) => f.story.category === "scoring_run" && (scopeKind === "window" && selected ? f.snap.start_sequence >= selected.snap.start_sequence && f.snap.as_of_sequence <= selected.snap.as_of_sequence : true));
  const periodsReached = cur ? Array.from({ length: cur.period }, (_, i) => i + 1) : [1];

  if (!gameId) return <Empty title="Choose a game" body={index === null ? "Loading…" : index.length ? "" : "No game data is included in this build."} index={index} />;
  if (error) return <Empty title="Could not load this game" body={`The game file was not found (${error}). Real game data is local-only until data rights are cleared; public builds include only the synthetic demo.`} index={index} />;
  if (!game || !cur) return <p className="p-8 text-paper-dim">Loading game…</p>;

  const home = game.game.home_abbr, away = game.game.away_abbr;
  const final = events[last];
  const margin = cur.home_score_after - cur.away_score_after;
  const entry = index?.find((g) => g.game_id === game.game.game_id);
  const synthetic = !!game.game.synthetic;
  const gameLabel = entry?.home_name && entry?.away_name ? `${entry.away_name} at ${entry.home_name}` : `${away} at ${home}`;
  const ctx: Ctx = { home, away, synthetic, events, gameLabel, gameId: game.game.game_id };
  const savedKeys = new Set(saved.map((x) => x.key));
  const keyOf = (i: FeedItem) => `${i.story.story_id}:${i.snap.as_of_sequence}`;
  const toggleSave = (i: FeedItem) => {
    const k = keyOf(i);
    if (savedKeys.has(k)) { setSaved(saved.filter((x) => x.key !== k)); return; }
    const sn = i.snap; if (!sn.copy) return;
    setSaved([...saved, { key: k, storyId: i.story.story_id, seq: sn.as_of_sequence, elapsed: sn.elapsed_s, stamp: fmtStamp(sn.period, sn.clock_remaining_s), category: i.story.category, headline: sn.copy.headline, statLine: statLine(sn), formats: buildFormats(sn, ctx), synthetic, savedOrder: saved.length }]);
  };
  const graphicFor = (i: FeedItem) => {
    const sn = i.snap; const sc = scoreAt(ctx, sn.as_of_sequence); const bs = bigStat(sn);
    setGraphic({ filename: `courtiq-${i.story.story_id}-${sn.as_of_sequence}`, input: { category: CATEGORY_LABEL[i.story.category], stamp: fmtStamp(sn.period, sn.clock_remaining_s), headline: sn.copy?.headline ?? "", summary: sn.copy?.studio_note ?? "", bigValue: bs.value, bigLabel: bs.label, home, away, homeScore: sc.home, awayScore: sc.away, synthetic, series: marginSeries(events, sn.as_of_sequence).map((x) => x.margin), gameLabel } });
  };
  const shareLink = (i: FeedItem) => (SHAREABLE_PUBLIC(synthetic) && typeof window !== "undefined" ? window.location.origin + sharePath(i.story.story_id, i.snap.as_of_sequence) : null);
  const linkNote = "Real-data games are local-only, so they have no public link. Copy the text or download the graphic instead.";
  const openExplorer = (i: FeedItem) => { setExplorerIds({ ids: i.snap.evidence_event_ids.filter((id) => (events.find((e) => e.event_id === id)?.sequence ?? Infinity) <= cursor), label: i.snap.copy?.headline ?? "story" }); setScope("now"); setTab("explorer"); };
  const tourNext = () => {
    if (tour === null) return;
    if (tour === 0) { setSpeed(15); seekCursor(0); setTourWaiting(true); setPlaying(true); return; }
    if (tour === 1 && selected) { setSelectedId(selected.story.story_id); setTour(2); return; }
    if (tour === 2 && selected) { setEvidenceId(selected.story.story_id); setTour(3); return; }
    if (tour === 3) { setTour(4); return; }
    if (tour === 4 && selected) { graphicFor(selected); setTour(5); return; }
    setTour(null); setGraphic(null);
  };
  
  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-16">
      {synthetic ? (
        <p role="note" data-testid="synthetic-banner" className="mt-3 border border-signal/60 bg-signal/10 px-3 py-1.5 text-xs text-paper"><b>SYNTHETIC DEMO</b> · fictional teams, players and events generated by a script · not real basketball data. Historical replay, not live. Public display rights for real NBA data are not cleared, so the real-data replay runs only in a local build.</p>
      ) : !game.game.public_export_permitted ? (
        <p role="note" data-testid="local-banner" className="mt-3 border border-signal/60 bg-signal/10 px-3 py-1.5 text-xs text-paper">Local evaluation build. This game&apos;s source data is not cleared for public display and must not be deployed. Historical replay, not live.</p>
      ) : null}
      <header className="lg:sticky top-0 z-20 -mx-4 border-b border-ink-700 bg-ink-950/95 px-4 py-2 backdrop-blur" data-testid="scoreboard">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/" className="font-display text-lg text-paper">CourtIQ</Link>
          <label className="flex items-center gap-1 text-xs text-paper-dim"><span className="sr-only">Game</span>
            <select value={String(game.game.game_id)} onChange={(e) => { window.location.href = `/game/?id=${e.target.value}`; }} className="border border-ink-600 bg-ink-800 px-2 py-1 text-paper">
              {index?.map((g) => <option key={g.game_id} value={g.game_id}>{g.away} @ {g.home} · {g.synthetic ? "SYNTHETIC" : dateLabel(g)}</option>)}
            </select>
          </label>
          {recap && <span className="bg-signal px-2 py-0.5 text-[11px] uppercase tracking-wider text-ink-950">Completed-game recap</span>}
          <nav className="ml-auto flex items-center gap-3 text-xs text-paper-dim"><button onClick={() => setTour(0)} className="border border-mint/60 px-2 py-1 text-mint hover:bg-ink-700">Guided replay</button><button onClick={() => setQualityOpen(true)} className="border border-ink-600 px-2 py-1 hover:text-paper">Source health</button><Link href="/" className="hover:text-paper">Overview</Link><Link href="/case-study/" className="hover:text-paper">Case study</Link></nav>
        </div>
        <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-center gap-3" aria-label="Scoreboard">
          <Team abbr={away} label={entry?.away_name ?? "Away"} score={cur.away_score_after} color="text-away" />
          <div className="text-center">
            <div className="font-mono text-xl text-paper sm:text-2xl">{periodLabel(cur.period)} {fmtClock(cur.clock_remaining_s)}</div>
            <div className="text-xs text-paper-dim">{margin === 0 ? "Tied" : margin > 0 ? `${home} +${margin}` : `${away} +${-margin}`}</div>
          </div>
          <Team abbr={home} label={entry?.home_name ?? "Home"} score={cur.home_score_after} color="text-home" align="right" />
        </div>
        {synthetic && !played && cursor === 0 && (
          <div data-testid="play-hint" className="mt-2 flex items-center gap-3 border-l-[3px] border-mint bg-mint/10 px-3.5 py-2.5"><span aria-hidden className="text-mint">▶</span><p className="text-sm text-paper-dim"><b className="font-medium text-paper">Press Play to see CourtIQ in action.</b> Watch as the Story Engine identifies, ranks and updates meaningful storylines as the simulated game unfolds.</p></div>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-2" role="group" aria-label="Replay controls">
          <Btn onClick={() => { setPlaying(false); seekCursor(0); }} label="Reset to start">⏮</Btn>
          <Btn onClick={() => { setPlaying(false); seekCursor(cursor - 1); }} label="Step back one event">◀</Btn>
          <button onClick={() => { if (cursor >= last) { seekCursor(0); } setPlaying((p) => !p); }} aria-pressed={playing} className="bg-paper px-4 py-1.5 text-sm font-semibold text-ink-950">{playing ? "Pause" : "Play"}</button>
          <Btn onClick={() => { setPlaying(false); seekCursor(cursor + 1); }} label="Step forward one event">▶</Btn>
          <div role="group" aria-label="Playback speed" className="inline-flex border border-ink-600">
            {SPEEDS.map((sp) => <button key={sp} aria-pressed={speed === sp} onClick={() => setSpeed(sp)} className={`px-2.5 py-1.5 text-xs ${speed === sp ? "bg-ink-600 text-paper" : "text-paper-dim hover:bg-ink-700"}`}>{sp}×</button>)}
          </div>
          <div role="group" aria-label="Jump to period" className="inline-flex gap-1">
            {periodsReached.concat(cur.period < 4 ? [cur.period + 1] : []).filter((pp) => pp <= Math.max(4, cur.period)).map((pp) => (
              <Btn key={pp} onClick={() => { setPlaying(false); jumpPeriod(pp); }} label={`Jump to ${periodLabel(pp)}`}>{periodLabel(pp)}</Btn>
            ))}
          </div>
          <input aria-label="Scrub game time" type="range" min={0} max={total} step={1} value={cur.elapsed_s} onChange={(e) => { setPlaying(false); seekTime(Number(e.target.value)); }} className="min-w-[8rem] flex-1 accent-signal" />
        </div>
      </header>

      <div role="tablist" aria-label="Views" className="mt-4 flex gap-1 border-b border-ink-700">
        {([["stories", "Story Engine"], ["performance", "Performance Studio"], ["explorer", "Data Explorer"]] as const).map(([k, l]) => (
          <button key={k} role="tab" id={`tab-${k}`} aria-selected={tab === k} aria-controls={`panel-${k}`} onClick={() => setTab(k)} className={`-mb-px border-b-2 px-3 py-2 text-sm ${tab === k ? "border-signal text-paper" : "border-transparent text-paper-dim hover:text-paper"}`}>{l}</button>
        ))}
      </div>
      {tab !== "stories" && (
        <div role="group" aria-label="Analytics scope" className="mt-4 flex flex-wrap items-center gap-2 text-xs text-paper-dim">
          <span>Scope</span>
          <button aria-pressed={scopeKind === "now"} onClick={() => setScope("now")} className={`rounded border border-ink-600 px-2.5 py-1 ${scopeKind === "now" ? "bg-paper text-ink-950" : "hover:bg-ink-700"}`}>Replay so far</button>
          <button aria-pressed={scopeKind === "window"} disabled={!selected} onClick={() => setScope("window")} className={`rounded border border-ink-600 px-2.5 py-1 disabled:opacity-40 ${scopeKind === "window" ? "bg-paper text-ink-950" : "hover:bg-ink-700"}`} title={selected ? "" : "Select a story in the Story Engine first"}>Selected story window</button>
          {recap && <button aria-pressed={scopeKind === "full"} onClick={() => setScope("full")} className={`rounded border border-ink-600 px-2.5 py-1 ${scopeKind === "full" ? "bg-paper text-ink-950" : "hover:bg-ink-700"}`}>Full game</button>}
          {!recap && <span className="text-paper-faint">Full-game figures unlock in the completed-game recap.</span>}
        </div>
      )}
      {tab === "performance" && <div role="tabpanel" id="panel-performance" aria-labelledby="tab-performance"><Performance events={scoped} home={home} away={away} scopeLabel={scopeLabel} runs={runs} /></div>}
      {tab === "explorer" && <div role="tabpanel" id="panel-explorer" aria-labelledby="tab-explorer"><Explorer events={scoped} home={home} away={away} idFilter={explorerIds?.ids ?? null} idFilterLabel={explorerIds?.label ?? ""} onClearIdFilter={() => setExplorerIds(null)} scopeLabel={scopeLabel} normVersion="0.1.0" /></div>}
      <main hidden={tab !== "stories"} id="panel-stories" role="tabpanel" aria-labelledby="tab-stories" className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
        <StoryFeed items={items} detected={allFeed.length} audience={audience} onAudience={setAudience} category={category} categories={categories} onCategory={setCategory}
          sort={sort} onSort={setSort} savedCount={saved.length} onOpenSaved={() => setSavedOpen(true)} selectedId={selected?.story.story_id ?? null} onSelect={setSelectedId}
          evidenceId={evidenceId} onEvidence={setEvidenceId} ctx={ctx} cursorElapsed={cur.elapsed_s} cursorSeq={seqNow} saved={savedKeys} onToggleSave={toggleSave}
          onExplorer={openExplorer} onGraphic={graphicFor} shareLink={shareLink} linkNote={linkNote} />
        <aside aria-label="Game context" className="min-w-0 lg:sticky lg:top-44 lg:self-start">
          {isDesktop ? (
            <ContextPanel events={events} cursor={cursor} fullTotal={total} home={home} away={away} allFeed={allFeed} selected={selected} highlight={highlight} onSeek={(t) => { setPlaying(false); seekTime(t); }} onSelect={setSelectedId} />
          ) : (
            <details open={ctxOpen} onToggle={(e) => setCtxOpen((e.target as HTMLDetailsElement).open)} className="border border-ink-700 bg-ink-900/60 p-3" data-testid="context-details">
              <summary className="cursor-pointer text-sm text-paper">Game flow and context</summary>
              <div className="mt-3">{ctxOpen && <ContextPanel events={events} cursor={cursor} fullTotal={total} home={home} away={away} allFeed={allFeed} selected={selected} highlight={highlight} onSeek={(t) => { setPlaying(false); seekTime(t); }} onSelect={setSelectedId} />}</div>
            </details>
          )}
        </aside>
      </main>

      <section className="mt-8 rounded border border-ink-700 bg-ink-900 p-4 text-sm">
        {!recap ? (
          <div className="flex flex-wrap items-center gap-3">
            <p className="text-paper-dim">The replay shows only what has happened so far. The result is hidden until you open the recap.</p>
            <button onClick={() => { setPlaying(false); seekCursor(last); setRecap(true); }} className="rounded border border-ink-600 px-3 py-1.5 text-xs text-paper hover:bg-ink-700">Open completed-game recap</button>
          </div>
        ) : (
          <div className="grid gap-2">
            <p className="text-paper"><b>{game.game.synthetic ? "Final in the generated game:" : "Final in source data:"}</b> {away} {final.away_score_after}, {home} {final.home_score_after}. {game.game.synthetic ? "This game is fictional; the score is not a real result." : "Cross-checked against two other feeds from the same provider; not checked against an official game summary."}</p>
            {entry?.selection_recap_only && <p className="text-paper-dim"><b className="text-paper">Why this game:</b> {entry.selection_recap_only}</p>}
            <p className="text-paper-dim">{game.stories.length} stories detected; {game.verification.checked} story updates checked, {game.verification.failed} failed.</p>
            <button onClick={() => { setRecap(false); setScope("now"); seekCursor(0); }} className="w-fit rounded border border-ink-600 px-3 py-1.5 text-xs text-paper hover:bg-ink-700">Return to replay</button>
          </div>
        )}
      </section>
    {savedOpen && <SavedPanel items={saved} onChange={setSaved} onClose={() => setSavedOpen(false)} gameLabel={gameLabel} synthetic={synthetic} recapOpen={recap} />}
    {graphic && <GraphicDialog input={graphic.input} filename={graphic.filename} onClose={() => setGraphic(null)} />}
    {tour !== null && <Tour step={tour} steps={TOUR} onNext={tourNext} onSkip={() => { setTour(null); setTourWaiting(false); setPlaying(false); setGraphic(null); }} />}
    {qualityOpen && <Quality game={game} recap={recap} onClose={() => setQualityOpen(false)} />}
    </div>
  );
}

function Team({ abbr, label, score, color, align = "left" }: { abbr: string; label: string; score: number; color: string; align?: "left" | "right" }) {
  return (
    <div className={align === "right" ? "text-right" : ""}>
      <div className="text-[11px] uppercase tracking-wider text-paper-dim">{label}</div>
      <div className={`flex items-baseline gap-3 ${align === "right" ? "justify-end" : ""}`}>
        {align === "left" && <span className={`font-display text-3xl ${color}`}>{abbr}</span>}
        <span className="font-mono text-4xl tabular-nums text-paper">{score}</span>
        {align === "right" && <span className={`font-display text-3xl ${color}`}>{abbr}</span>}
      </div>
    </div>
  );
}
function Btn({ onClick, label, children }: { onClick: () => void; label: string; children: React.ReactNode }) {
  return <button onClick={onClick} aria-label={label} className="rounded border border-ink-600 px-2.5 py-1.5 text-xs text-paper hover:bg-ink-700">{children}</button>;
}
function Empty({ title, body, index }: { title: string; body: string; index: IndexEntry[] | null }) {
  return (
    <div className="mx-auto max-w-xl px-4 py-16">
      <h1 className="font-display text-3xl text-paper">{title}</h1>
      {body && <p className="mt-3 text-paper-dim">{body}</p>}
      {!!index?.length && <ul className="mt-4 flex flex-col gap-2">{index.map((g) => <li key={g.game_id}><Link className="text-away underline" href={`/game/?id=${g.game_id}`}>{g.away} @ {g.home}</Link></li>)}</ul>}
      <p className="mt-6"><Link href="/" className="text-paper-dim underline">Back to start</Link></p>
    </div>
  );
}
