"use client";
import type { GameEvent } from "@/lib/types";
import { DEFINITIONS, efg, leadSummary, pct, periodPoints, playerLines, reb, teamLines, zoneTable, type Line } from "@/lib/stats";
import { periodLabel, type FeedItem } from "@/lib/replay";
import ShotChart from "./ShotChart";

interface Props { events: GameEvent[]; home: string; away: string; scopeLabel: string; runs: FeedItem[] }
const ratio = (m: number, a: number) => `${m}/${a}`;

export default function Performance({ events, home, away, scopeLabel, runs }: Props) {
  const T = teamLines(events, home, away); const h = T[home], a = T[away];
  const rows: [string, (l: Line) => string][] = [
    ["Points", (l) => String(l.pts)], ["FG", (l) => ratio(l.fgm, l.fga)], ["FG%", (l) => pct(l.fgm, l.fga)], ["eFG%", efg],
    ["3P", (l) => ratio(l.tpm, l.tpa)], ["3P%", (l) => pct(l.tpm, l.tpa)], ["FT", (l) => ratio(l.ftm, l.fta)], ["FT%", (l) => pct(l.ftm, l.fta)],
    ["Rebounds (off / def)", (l) => `${reb(l)} (${l.oreb} / ${l.dreb})`], ["Turnovers", (l) => String(l.tov)],
  ];
  const qs = periodPoints(events, home, away); const lead = leadSummary(events);
  const players = playerLines(events);
  const shots = events.filter((e) => e.event_type === "2pt" || e.event_type === "3pt");
  const zones = zoneTable(shots.filter((e) => e.x != null));
  return (
    <div className="mt-5 grid grid-cols-[minmax(0,1fr)] gap-6">
      <p role="status" className="rounded border border-ink-600 bg-ink-900 px-3 py-2 text-sm text-paper"><b>Showing:</b> {scopeLabel}. Derived from game events, not the official box score.</p>
      <div className="grid gap-6 lg:grid-cols-2">
        <section aria-label="Team comparison">
          <h2 className="font-display text-xl">Team comparison</h2>
          <table className="mt-2 w-full text-sm">
            <thead><tr className="text-[11px] uppercase tracking-wider text-paper-faint"><th className="py-1 text-left">Stat</th><th className="text-right text-away">{away}</th><th className="text-right text-home">{home}</th></tr></thead>
            <tbody>{rows.map(([n, f]) => <tr key={n} className="border-t border-ink-700"><th scope="row" className="py-1 text-left font-normal text-paper-dim">{n}</th><td className="text-right font-mono">{f(a)}</td><td className="text-right font-mono">{f(h)}</td></tr>)}</tbody>
          </table>
        </section>
        <section aria-label="Scoring by period and lead changes" className="grid content-start gap-5">
          <div>
            <h2 className="font-display text-xl">Points by period</h2>
            <table className="mt-2 w-full text-sm">
              <thead><tr className="text-[11px] uppercase tracking-wider text-paper-faint"><th className="py-1 text-left">Period</th><th className="text-right text-away">{away}</th><th className="text-right text-home">{home}</th></tr></thead>
              <tbody>{qs.map(([p, r]) => <tr key={p} className="border-t border-ink-700"><th scope="row" className="py-1 text-left font-normal text-paper-dim">{periodLabel(p)}</th><td className="text-right font-mono">{r[away]}</td><td className="text-right font-mono">{r[home]}</td></tr>)}</tbody>
            </table>
          </div>
          <div>
            <h2 className="font-display text-xl">Lead changes and runs</h2>
            <p className="mt-1 text-sm text-paper-dim">{lead.changes} lead {lead.changes === 1 ? "change" : "changes"} · {lead.ties} {lead.ties === 1 ? "tie" : "ties"} · largest lead: {home} {lead.maxHome}, {away} {lead.maxAway}</p>
            {runs.length === 0 ? <p className="mt-1 text-sm text-paper-faint">No scoring runs of 8+ net points in this scope.</p> : (
              <ul className="mt-1 text-sm text-paper-dim list-disc pl-5">{runs.map((r) => <li key={r.story.story_id}>{r.snap.copy?.headline}</li>)}</ul>
            )}
          </div>
        </section>
      </div>
      <section aria-label="Shot chart">
        <h2 className="font-display text-xl">Shot chart and zones</h2>
        <div className="mt-2 grid gap-6 md:grid-cols-[minmax(0,520px)_1fr]">
          <ShotChart shots={shots} home={home} away={away} />
          <div>
            <table className="w-full text-sm">
              <caption className="mb-1 text-left text-xs text-paper-faint">Field goals by zone (both teams, this scope)</caption>
              <thead><tr className="text-[11px] uppercase tracking-wider text-paper-faint"><th className="py-1 text-left">Zone</th><th className="text-right">FG</th><th className="text-right">FG%</th></tr></thead>
              <tbody>{zones.map((z) => <tr key={z.zone} className="border-t border-ink-700"><th scope="row" className="py-1 text-left font-normal text-paper-dim">{z.zone}</th><td className="text-right font-mono">{ratio(z.fgm, z.fga)}</td><td className="text-right font-mono">{pct(z.fgm, z.fga)}</td></tr>)}</tbody>
            </table>
          </div>
        </div>
      </section>
      <section aria-label="Player table">
        <h2 className="font-display text-xl">Players (event-derived)</h2>
        <div className="relative mt-2 overflow-x-auto">
          <table className="w-full text-sm">
            <thead><tr className="text-[11px] uppercase tracking-wider text-paper-faint"><th className="py-1 text-left">Player</th><th className="text-left">Team</th><th className="text-right">PTS</th><th className="text-right">FG</th><th className="text-right">3P</th><th className="text-right">FT</th><th className="text-right">REB</th><th className="text-right">TOV</th></tr></thead>
            <tbody>{players.map((p) => (
              <tr key={p.id} className="border-t border-ink-700"><th scope="row" className="py-1 text-left font-normal text-paper">{p.name}</th><td className="text-paper-dim">{p.team}</td>
                <td className="text-right font-mono">{p.pts}</td><td className="text-right font-mono">{ratio(p.fgm, p.fga)}</td><td className="text-right font-mono">{ratio(p.tpm, p.tpa)}</td><td className="text-right font-mono">{ratio(p.ftm, p.fta)}</td><td className="text-right font-mono">{reb(p)}</td><td className="text-right font-mono">{p.tov}</td></tr>))}
            </tbody>
          </table>
        </div>
        <p className="mt-2 text-xs text-paper-faint">Not shown: minutes, assists, plus/minus, lineups. The source does not support them reliably.</p>
      </section>
      <details className="rounded border border-ink-700 bg-ink-900 p-3 text-sm">
        <summary className="cursor-pointer text-paper">Metric definitions</summary>
        <dl className="mt-2 grid gap-2">{DEFINITIONS.map(([k, v]) => <div key={k}><dt className="text-paper">{k}</dt><dd className="text-paper-dim">{v}</dd></div>)}</dl>
      </details>
    </div>
  );
}
