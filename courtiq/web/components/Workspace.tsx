"use client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import type { GameFile, IndexEntry } from "@/lib/types";
import { dateLabel, loadCatalog, loadGame } from "@/lib/catalog";
import { CATEGORY_LABEL, cursorAt, feedAt, fmtClock, fmtStamp, periodLabel, periodStart, visibleTotal } from "@/lib/replay";
import ScoreChart from "./ScoreChart";
import Feed from "./Feed";
import Evidence from "./Evidence";
import Performance from "./Performance";
import Explorer from "./Explorer";
import Quality from "./Quality";

const SPEEDS = [1, 5, 15]; const BASE_GAME_SECONDS_PER_SECOND = 8;

export default function Workspace({ gameId, initialStory }: { gameId: string | null; initialStory: string | null }) {
  const [index, setIndex] = useState<IndexEntry[] | null>(null);
  const [game, setGame] = useState<GameFile | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cursor, setCursor] = useState(0);
  const [playing, setPlaying] = useState(false);
  const [speed, setSpeed] = useState(5);
  const [audience, setAudience] = useState("All"); const [category, setCategory] = useState<string | null>(null);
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
    loadGame(gameId).then(setGame).catch((e) => setError(String(e.message ?? e)));
  }, [gameId]);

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

  const feed = useMemo(() => (game ? feedAt(game.stories, cur?.sequence ?? -1, audience, category) : []), [game, cur, audience, category]);
  const allFeed = useMemo(() => (game ? feedAt(game.stories, cur?.sequence ?? -1) : []), [game, cur]);
  const categories = useMemo(() => Array.from(new Set(allFeed.map((f) => f.story.category))), [allFeed]);
  const selected = feed.find((f) => f.story.story_id === selectedId) ?? null;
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

  return (
    <div className="mx-auto max-w-[1280px] px-4 pb-16">
      {game.game.synthetic && (
        <p role="note" data-testid="synthetic-banner" className="mt-3 rounded border border-signal/60 bg-signal/10 px-3 py-2 text-xs text-paper"><b>SYNTHETIC DEMO.</b> Fictional teams, players and events generated by a script. This is not real basketball data and not a real game. The real-data replay runs only in a local build.</p>
      )}
      {!game.game.public_export_permitted && (
        <p role="note" className="mt-3 rounded border border-signal/60 bg-signal/10 px-3 py-2 text-xs text-paper">Local evaluation build. This game&apos;s source data is not cleared for public display and must not be deployed.</p>
      )}
      <header className="lg:sticky top-0 z-20 -mx-4 border-b border-ink-700 bg-ink-950/95 px-4 py-3 backdrop-blur">
        <div className="flex flex-wrap items-center gap-3">
          <Link href="/" className="font-display text-lg text-paper">CourtIQ</Link>
          <label className="text-xs text-paper-dim flex items-center gap-1">Game
            <select value={String(game.game.game_id)} onChange={(e) => { window.location.href = `/game/?id=${e.target.value}`; }} className="bg-ink-800 border border-ink-600 rounded px-2 py-1 text-paper">
              {index?.map((g) => <option key={g.game_id} value={g.game_id}>{g.away} @ {g.home} · {g.synthetic ? "SYNTHETIC" : dateLabel(g)}</option>)}
            </select>
          </label>
          <span className={`rounded px-2 py-0.5 text-[11px] uppercase tracking-wider ${recap ? "bg-signal text-ink-950" : "border border-ink-600 text-paper-dim"}`}>{recap ? "Completed-game recap" : "Historical replay · not live"}</span>
          <nav className="ml-auto flex gap-3 text-xs text-paper-dim"><button onClick={() => setQualityOpen(true)} className="rounded border border-ink-600 px-2 py-1 hover:text-paper">Source health</button><Link href="/" className="self-center hover:text-paper">Overview</Link><Link href="/case-study/" className="self-center hover:text-paper">Case study</Link></nav>
        </div>

        <div className="mt-3 grid grid-cols-[1fr_auto_1fr] items-center gap-3" aria-label="Scoreboard">
          <Team abbr={away} label="Away" score={cur.away_score_after} color="text-away" />
          <div className="text-center">
            <div className="font-mono text-2xl text-paper" aria-live="off">{periodLabel(cur.period)} {fmtClock(cur.clock_remaining_s)}</div>
            <div className="text-xs text-paper-dim">{margin === 0 ? "Tied" : margin > 0 ? `${home} +${margin}` : `${away} +${-margin}`}</div>
          </div>
          <Team abbr={home} label="Home" score={cur.home_score_after} color="text-home" align="right" />
        </div>

        <div className="mt-3 flex flex-wrap items-center gap-2" role="group" aria-label="Replay controls">
          <Btn onClick={() => { setPlaying(false); seekCursor(0); }} label="Reset to start">⏮ Reset</Btn>
          <Btn onClick={() => { setPlaying(false); seekCursor(cursor - 1); }} label="Step back one event">◀ Step</Btn>
          <button onClick={() => { if (cursor >= last) { seekCursor(0); } setPlaying((p) => !p); }} aria-pressed={playing} className="rounded bg-paper px-4 py-1.5 text-sm font-semibold text-ink-950">{playing ? "Pause" : "Play"}</button>
          <Btn onClick={() => { setPlaying(false); seekCursor(cursor + 1); }} label="Step forward one event">Step ▶</Btn>
          <div role="group" aria-label="Playback speed" className="inline-flex rounded border border-ink-600 overflow-hidden">
            {SPEEDS.map((s) => <button key={s} aria-pressed={speed === s} onClick={() => setSpeed(s)} className={`px-2.5 py-1.5 text-xs ${speed === s ? "bg-ink-600 text-paper" : "text-paper-dim hover:bg-ink-700"}`}>{s}×</button>)}
          </div>
          <div role="group" aria-label="Jump to period" className="inline-flex gap-1">
            {periodsReached.concat(cur.period < 4 ? [cur.period + 1] : []).filter((p) => p <= Math.max(4, cur.period)).map((p) => (
              <Btn key={p} onClick={() => { setPlaying(false); jumpPeriod(p); }} label={`Jump to ${periodLabel(p)}`}>{periodLabel(p)}</Btn>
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
      <main hidden={tab !== "stories"} id="panel-stories" role="tabpanel" aria-labelledby="tab-stories" className="mt-5 grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)]">
        <div className="order-2 lg:order-1 flex flex-col gap-5">
          <ScoreChart events={events} cursor={cursor} total={total} home={home} away={away} feed={allFeed} selectedId={selected?.story.story_id ?? null} highlight={highlight}
            onSeek={(t) => { setPlaying(false); seekTime(t); }} onSelect={setSelectedId} />
          <Evidence item={selected} events={events} cursor={cursor} home={home} away={away} onExplore={() => { if (selected) { setExplorerIds({ ids: selected.snap.evidence_event_ids.filter((id) => (events.find((e) => e.event_id === id)?.sequence ?? Infinity) <= cursor), label: selected.snap.copy?.headline ?? "story" }); setScope("now"); setTab("explorer"); } }} />
        </div>
        <div className="order-1 lg:order-2">
          <Feed feed={feed} selectedId={selected?.story.story_id ?? null} audience={audience} category={category} categories={categories}
            onAudience={setAudience} onCategory={setCategory} onSelect={setSelectedId} />
        </div>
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
