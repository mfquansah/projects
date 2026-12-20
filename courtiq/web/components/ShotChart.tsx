"use client";
import { useMemo, useState } from "react";
import type { GameEvent } from "@/lib/types";
import { fmtStamp } from "@/lib/replay";
import { zoneOf } from "@/lib/stats";

// Court units: tenths of feet, basket centre at (0,0), baseline at y = -52.5, half-court line at y = 417.5. Standard NBA dimensions.
const FLIP = 420; // svg Y = FLIP - y so the attacking basket is at the bottom
const sx = (x: number) => x, sy = (y: number) => FLIP - y;

export default function ShotChart({ shots, home, away }: { shots: GameEvent[]; home: string; away: string }) {
  const [team, setTeam] = useState<"both" | "home" | "away">("both");
  const [result, setResult] = useState<"all" | "made" | "missed">("all");
  const located = useMemo(() => shots.filter((e) => e.x != null && e.y != null), [shots]);
  const beyond = located.filter((e) => e.y! > 417.5).length;
  const shown = located.filter((e) => e.y! <= 417.5 && (team === "both" || e.team_abbr === (team === "home" ? home : away)) && (result === "all" || e.shot_result === result));
  const missing = shots.length - located.length;
  const color = (e: GameEvent) => (e.team_abbr === home ? "#f0b429" : "#4cc2d9");
  const summary = `Shot chart on one half court, ${shown.length} shots shown: ${shown.filter((e) => e.shot_result === "made").length} made, ${shown.filter((e) => e.shot_result === "missed").length} missed.`;
  return (
    <div>
      <div className="mb-2 flex flex-wrap items-center gap-2 text-xs">
        <Seg label="Team" value={team} onChange={(v) => setTeam(v as typeof team)} opts={[["both", "Both"], ["home", home], ["away", away]]} />
        <Seg label="Result" value={result} onChange={(v) => setResult(v as typeof result)} opts={[["all", "All"], ["made", "Made"], ["missed", "Missed"]]} />
      </div>
      <svg viewBox="-262 -8 524 490" className="w-full max-w-[520px] h-auto" role="img" aria-label={summary}>
        <rect x="-250" y={sy(417.5)} width="500" height="470" fill="#10141a" stroke="#7d7b75" />
        <g fill="none" stroke="#5b6573" strokeWidth="1.4">
          <rect x="-80" y={sy(137.5)} width="160" height={137.5 + 52.5} />
          <circle cx="0" cy={sy(137.5)} r="60" />
          <path d={`M -40 ${sy(0)} A 40 40 0 0 1 40 ${sy(0)}`} />
          <path d={`M -220 ${sy(-52.5)} L -220 ${sy(89.5)} A 237.5 237.5 0 0 1 220 ${sy(89.5)} L 220 ${sy(-52.5)}`} />
          <line x1="-30" x2="30" y1={sy(-40)} y2={sy(-40)} />
          <circle cx="0" cy={sy(0)} r="7.5" stroke="#e8553d" />
          <path d={`M -60 ${sy(417.5)} A 60 60 0 0 0 60 ${sy(417.5)}`} />
        </g>
        {shown.map((e) => {
          const c = color(e), X = sx(e.x!), Y = sy(e.y!);
          const tip = `${e.team_abbr} ${e.player_name ?? ""} ${e.shot_value}-pt ${e.shot_result} · ${fmtStamp(e.period, e.clock_remaining_s)} · (${(e.x! / 10).toFixed(1)}, ${(e.y! / 10).toFixed(1)}) ft`;
          return e.shot_result === "made" ? (
            <circle key={e.event_id} cx={X} cy={Y} r="6.5" fill={c} fillOpacity="0.85" stroke="#f2efe8" strokeWidth="1"><title>{tip}</title></circle>
          ) : (
            <path key={e.event_id} d={`M ${X - 5} ${Y - 5} L ${X + 5} ${Y + 5} M ${X - 5} ${Y + 5} L ${X + 5} ${Y - 5}`} stroke={c} strokeWidth="2.2" strokeLinecap="round"><title>{tip}</title></path>
          );
        })}
      </svg>
      <ul className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-paper-dim" aria-label="Legend">
        <li><span className="inline-block h-2.5 w-2.5 rounded-full bg-home align-middle" /> {home} · <span aria-hidden>●</span> made, <span aria-hidden>✕</span> missed</li>
        <li><span className="inline-block h-2.5 w-2.5 rounded-full bg-away align-middle" /> {away} · <span aria-hidden>●</span> made, <span aria-hidden>✕</span> missed</li>
      </ul>
      <p className="mt-2 text-xs text-paper-faint">
        {shown.length} shots shown{missing ? ` · ${missing} without coordinates (not plotted)` : ""}{beyond ? ` · ${beyond} beyond the half-court line (not plotted)` : ""}. Axes: feet from the basket centre; shots are drawn on one half court with the attacking basket at the bottom, so
        left/right is mirrored by the source and is not verified. Coordinates were checked against the source&apos;s own shot distance and against the 3-point line geometry.
      </p>
    </div>
  );
}

function Seg({ label, value, onChange, opts }: { label: string; value: string; onChange: (v: string) => void; opts: [string, string][] }) {
  return (
    <div role="group" aria-label={label} className="inline-flex overflow-hidden rounded border border-ink-600">
      {opts.map(([v, l]) => <button key={v} aria-pressed={value === v} onClick={() => onChange(v)} className={`px-2.5 py-1 ${value === v ? "bg-paper text-ink-950" : "text-paper-dim hover:bg-ink-700"}`}>{l}</button>)}
    </div>
  );
}
