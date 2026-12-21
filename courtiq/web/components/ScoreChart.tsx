"use client";
import type { GameEvent } from "@/lib/types";
import { CATEGORY_GLYPH, CATEGORY_LABEL, fmtStamp, marginSeries, periodStart, type FeedItem } from "@/lib/replay";

const W = 820, H = 300, L = 48, R = 14, T = 16, B = 30;

interface Props {
  events: GameEvent[]; cursor: number; total: number; home: string; away: string; feed: FeedItem[];
  selectedId: string | null; highlight: { start: number; end: number } | null; nowLabel?: string;
  onSeek: (t: number) => void; onSelect: (storyId: string) => void;
}

export default function ScoreChart({ events, cursor, total, home, away, feed, selectedId, highlight, nowLabel, onSeek, onSelect }: Props) {
  const series = marginSeries(events, cursor);
  const maxSeen = Math.max(10, ...series.map((p) => Math.abs(p.margin)));
  const ymax = Math.ceil(maxSeen / 5) * 5 + 0; // scale from the prefix only
  const x = (t: number) => L + (t / total) * (W - L - R);
  const y = (m: number) => T + ((ymax - m) / (2 * ymax)) * (H - T - B);
  const curT = cursor >= 0 ? events[cursor].elapsed_s : 0;
  const last = series[series.length - 1];
  // Step path: hold the previous margin until the next change; extend to the cursor.
  let d = `M ${x(0)} ${y(0)}`;
  for (let i = 1; i < series.length; i++) d += ` H ${x(series[i].t)} V ${y(series[i].margin)}`;
  d += ` H ${x(curT)}`;
  const area = `${d} V ${y(0)} H ${x(0)} Z`;
  const periods = Array.from({ length: Math.round((total - 2880) / 300) + 4 }, (_, i) => i + 1).filter((p) => periodStart(p) < total);
  const step = ymax > 15 ? 10 : 5; const ticks: number[] = []; for (let m = -Math.floor(ymax / step) * step; m <= ymax; m += step) ticks.push(m);
  const nowMargin = cursor >= 0 ? events[cursor].home_score_after - events[cursor].away_score_after : 0;
  const summary = `Score margin chart, ${home} minus ${away}, through ${cursor >= 0 ? fmtStamp(events[cursor].period, events[cursor].clock_remaining_s) : "start"}. Current margin ${nowMargin === 0 ? "tied" : nowMargin > 0 ? `${home} by ${nowMargin}` : `${away} by ${-nowMargin}`}. ${feed.length} stories marked.`;

  function click(e: React.MouseEvent<SVGSVGElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    onSeek(Math.min(total, Math.max(0, ((px - L) / (W - L - R)) * total)));
  }

  return (
    <figure className="m-0">
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full h-auto select-none cursor-crosshair" role="img" aria-label={summary} onClick={click}>
        <defs>
          <clipPath id="up"><rect x={L} y={T} width={W - L - R} height={y(0) - T} /></clipPath>
          <clipPath id="down"><rect x={L} y={y(0)} width={W - L - R} height={H - B - y(0)} /></clipPath>
        </defs>
        {ticks.map((m) => (
          <g key={m}>
            <line x1={L} x2={W - R} y1={y(m)} y2={y(m)} stroke={m === 0 ? "#7d7b75" : "#222a35"} strokeWidth={m === 0 ? 1.2 : 1} />
            <text x={L - 8} y={y(m) + 4} textAnchor="end" className="fill-paper-faint" fontSize="11">{m > 0 ? `+${m}` : m}</text>
          </g>
        ))}
        {periods.map((p) => (
          <g key={p}>
            <line x1={x(periodStart(p))} x2={x(periodStart(p))} y1={T} y2={H - B} stroke="#222a35" strokeDasharray={p === 1 ? "" : "3 4"} />
            <text x={x(periodStart(p)) + 6} y={H - 10} className="fill-paper-faint" fontSize="11">{p <= 4 ? `Q${p}` : `OT${p - 4}`}</text>
          </g>
        ))}
        <path d={area} fill="#f0b429" fillOpacity="0.28" clipPath="url(#up)" />
        <path d={area} fill="#4cc2d9" fillOpacity="0.28" clipPath="url(#down)" />
        <path d={d} fill="none" stroke="#f2efe8" strokeWidth="2" strokeLinejoin="round" />
        {highlight && (
          <rect x={x(highlight.start)} y={T} width={Math.max(3, x(highlight.end) - x(highlight.start))} height={H - T - B} fill="#e8553d" fillOpacity="0.16" stroke="#e8553d" strokeOpacity="0.7" strokeDasharray="4 3" />
        )}
        <line x1={x(curT)} x2={x(curT)} y1={T} y2={H - B} stroke="#e8553d" strokeWidth="1.6" />
        <circle cx={x(curT)} cy={y(last.margin)} r="4.5" fill="#e8553d" />
        {nowLabel && <text x={x(curT) + (x(curT) > W - 120 ? -6 : 6)} y={T + 12} textAnchor={x(curT) > W - 120 ? "end" : "start"} fontSize="11" className="fill-paper" data-testid="chart-now">{nowLabel}</text>}
        {feed.map(({ story, snap }) => {
          const sel = story.story_id === selectedId;
          return (
            <g key={story.story_id} tabIndex={0} role="button" aria-label={`${CATEGORY_LABEL[story.category]} at ${fmtStamp(snap.period, snap.clock_remaining_s)}: ${snap.copy?.headline}`}
              className="cursor-pointer outline-none focus-visible:[&>circle]:stroke-signal" transform={`translate(${x(snap.elapsed_s)} ${y(snap.margin_home) + (snap.margin_home >= 0 ? -13 : 15)})`}
              onClick={(e) => { e.stopPropagation(); onSelect(story.story_id); }} onKeyDown={(e) => { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); onSelect(story.story_id); } }}>
              <circle r="9" fill={sel ? "#e8553d" : "#10141a"} stroke={sel ? "#f2efe8" : "#b9b6ad"} strokeWidth="1.3" />
              <text textAnchor="middle" y="4" fontSize="11" className={sel ? "fill-paper" : "fill-paper-dim"}>{CATEGORY_GLYPH[story.category]}</text>
            </g>
          );
        })}
        <text x={L} y={11} className="fill-paper-dim" fontSize="11">{home} ahead ↑</text>
        <text x={W - R} y={11} textAnchor="end" className="fill-paper-dim" fontSize="11">↓ {away} ahead</text>
      </svg>
      <figcaption className="mt-1 text-xs text-paper-faint">Margin = {home} − {away}, in points, by game time. Markers show stories surfaced so far; shape and label identify the category.</figcaption>
    </figure>
  );
}
