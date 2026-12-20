"use client";
import { useMemo, useState } from "react";
import type { GameEvent } from "@/lib/types";
import { fmtStamp, periodLabel } from "@/lib/replay";

interface Props { events: GameEvent[]; home: string; away: string; idFilter: string[] | null; idFilterLabel: string; onClearIdFilter: () => void; scopeLabel: string; normVersion: string }
const PAGE = 150;

export default function Explorer({ events, home, away, idFilter, idFilterLabel, onClearIdFilter, scopeLabel, normVersion }: Props) {
  const [period, setPeriod] = useState(""); const [type, setType] = useState(""); const [team, setTeam] = useState(""); const [q, setQ] = useState("");
  const [scoringOnly, setScoringOnly] = useState(false); const [newest, setNewest] = useState(true); const [limit, setLimit] = useState(PAGE); const [open, setOpen] = useState<string | null>(null);
  const types = useMemo(() => Array.from(new Set(events.map((e) => e.event_type))).sort(), [events]);
  const periods = useMemo(() => Array.from(new Set(events.map((e) => e.period))).sort((a, b) => a - b), [events]);
  const ids = useMemo(() => (idFilter ? new Set(idFilter) : null), [idFilter]);
  const rows = useMemo(() => {
    const ql = q.trim().toLowerCase();
    const r = events.filter((e) => (!ids || ids.has(e.event_id)) && (!period || e.period === Number(period)) && (!type || e.event_type === type) && (!team || e.team_abbr === team)
      && (!scoringOnly || (e.points ?? 0) > 0) && (!ql || (e.player_name ?? "").toLowerCase().includes(ql) || e.event_id.includes(ql) || (e.event_subtype ?? "").toLowerCase().includes(ql)));
    return newest ? [...r].reverse() : r;
  }, [events, ids, period, type, team, q, scoringOnly, newest]);
  const sel = "bg-ink-800 border border-ink-600 rounded px-2 py-1 text-paper text-xs";
  return (
    <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-3">
      <p role="status" className="rounded border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-paper"><b>Showing:</b> {scopeLabel}. Normalized minimal records, not raw source text.</p>
      {idFilter && (
        <p className="flex flex-wrap items-center gap-2 rounded border border-signal/60 bg-signal/10 px-3 py-2 text-sm text-paper">
          Filtered to the evidence for: <b>{idFilterLabel}</b> ({idFilter.length} events)
          <button onClick={onClearIdFilter} className="rounded border border-ink-600 px-2 py-0.5 text-xs hover:bg-ink-700">Clear filter</button>
        </p>
      )}
      <div className="flex flex-wrap items-end gap-2 text-xs text-paper-dim">
        <label className="grid gap-1">Period<select className={sel} value={period} onChange={(e) => { setPeriod(e.target.value); setLimit(PAGE); }}><option value="">All</option>{periods.map((p) => <option key={p} value={p}>{periodLabel(p)}</option>)}</select></label>
        <label className="grid gap-1">Type<select className={sel} value={type} onChange={(e) => { setType(e.target.value); setLimit(PAGE); }}><option value="">All</option>{types.map((t) => <option key={t}>{t}</option>)}</select></label>
        <label className="grid gap-1">Team<select className={sel} value={team} onChange={(e) => { setTeam(e.target.value); setLimit(PAGE); }}><option value="">Both</option><option>{away}</option><option>{home}</option></select></label>
        <label className="grid gap-1">Search player / id<input className={sel} value={q} onChange={(e) => { setQ(e.target.value); setLimit(PAGE); }} placeholder="e.g. Durant" /></label>
        <label className="flex items-center gap-1 pb-1"><input type="checkbox" checked={scoringOnly} onChange={(e) => setScoringOnly(e.target.checked)} /> Scoring only</label>
        <label className="flex items-center gap-1 pb-1"><input type="checkbox" checked={newest} onChange={(e) => setNewest(e.target.checked)} /> Newest first</label>
        <span className="ml-auto pb-1 text-paper-faint" aria-live="polite">{rows.length} of {events.length} events</span>
      </div>
      <div className="relative overflow-x-auto">
        <table className="w-full text-sm">
          <caption className="sr-only">Event inspector</caption>
          <thead><tr className="text-left text-[11px] uppercase tracking-wider text-paper-faint"><th className="py-1 pr-2">#</th><th className="pr-2">When</th><th className="pr-2">Type</th><th className="pr-2">Team</th><th className="pr-2">Player</th><th className="pr-2 text-right">Pts</th><th className="pr-2 text-right">{away} – {home}</th><th>Source ref</th><th><span className="sr-only">Details</span></th></tr></thead>
          <tbody>
            {rows.slice(0, limit).map((e) => (
              <FragmentRow key={e.event_id} e={e} open={open === e.event_id} onToggle={() => setOpen(open === e.event_id ? null : e.event_id)} normVersion={normVersion} />
            ))}
          </tbody>
        </table>
      </div>
      {rows.length > limit && <button onClick={() => setLimit(limit + PAGE)} className="w-fit rounded border border-ink-600 px-3 py-1.5 text-xs text-paper hover:bg-ink-700">Show {Math.min(PAGE, rows.length - limit)} more</button>}
      {rows.length === 0 && <p className="text-sm text-paper-dim">No events match these filters.</p>}
    </div>
  );
}

function FragmentRow({ e, open, onToggle, normVersion }: { e: GameEvent; open: boolean; onToggle: () => void; normVersion: string }) {
  return (
    <>
      <tr className="border-t border-ink-700 align-top">
        <td className="py-1 pr-2 font-mono text-paper-faint">{e.sequence}</td>
        <td className="pr-2 font-mono text-paper-dim whitespace-nowrap">{fmtStamp(e.period, e.clock_remaining_s)}</td>
        <td className="pr-2 text-paper">{e.event_type}{e.event_subtype ? <span className="text-paper-faint"> · {e.event_subtype}</span> : null}</td>
        <td className="pr-2 text-paper-dim">{e.team_abbr ?? "—"}</td>
        <td className="pr-2 text-paper">{e.player_name ?? "—"}</td>
        <td className="pr-2 text-right font-mono">{e.points ?? ""}</td>
        <td className="pr-2 text-right font-mono">{e.away_score_after} – {e.home_score_after}</td>
        <td className="font-mono text-xs text-paper-faint">{e.event_id}</td>
        <td><button onClick={onToggle} aria-expanded={open} aria-label={`${open ? "Hide" : "Show"} normalization details for event ${e.sequence}`} className="rounded border border-ink-600 px-1.5 text-xs text-paper-dim hover:bg-ink-700">{open ? "−" : "+"}</button></td>
      </tr>
      {open && (
        <tr className="bg-ink-900"><td colSpan={9} className="px-3 py-2 text-xs text-paper-dim">
          <dl className="grid grid-cols-2 gap-x-6 gap-y-1 sm:grid-cols-4">
            <Kv k="elapsed (s)" v={e.elapsed_s} /><Kv k="clock remaining (s)" v={e.clock_remaining_s} /><Kv k="shot result" v={e.shot_result} /><Kv k="shot value" v={e.shot_value} />
            <Kv k="x (tenths ft)" v={e.x} /><Kv k="y (tenths ft)" v={e.y} /><Kv k="player id" v={e.player_id} /><Kv k="normalization" v={`v${normVersion}`} />
          </dl>
          <p className="mt-1 text-paper-faint">Empty = null in the source; nothing is imputed. Coordinates exist only on field goals.</p>
        </td></tr>
      )}
    </>
  );
}
const Kv = ({ k, v }: { k: string; v: unknown }) => <div><dt className="text-paper-faint">{k}</dt><dd className="font-mono text-paper">{v == null ? "null" : String(v)}</dd></div>;
