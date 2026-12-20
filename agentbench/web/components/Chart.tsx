import type { ConfigAgg } from "@/lib/types";
import { styleFor } from "@/lib/style";

const W = 720, H = 360, L = 56, R = 12, T = 28, B = 54, NOCOST = 96;

function Mark({ shape, x, y, c, s = 7 }: { shape: string; x: number; y: number; c: string; s?: number }) {
  if (shape === "square") return <rect x={x - s} y={y - s} width={2 * s} height={2 * s} fill={c} />;
  if (shape === "diamond") return <polygon points={`${x},${y - s - 2} ${x + s + 2},${y} ${x},${y + s + 2} ${x - s - 2},${y}`} fill={c} />;
  if (shape === "triangle") return <polygon points={`${x},${y - s - 1} ${x + s + 1},${y + s} ${x - s - 1},${y + s}`} fill="none" stroke={c} strokeWidth="2" />;
  return <circle cx={x} cy={y} r={s} fill={c} />;
}

/** Task success (macro) vs. cost per run. Bars = lowest–highest per-task success rate (a range, not a confidence interval);
 *  small hollow dots = each task's rate. Configs with incomplete cost data are placed in the 'No cost' column, never at $0. */
export default function Chart({ aggs, order }: { aggs: Record<string, ConfigAgg>; order: string[] }) {
  const pts = order.filter((id) => aggs[id]?.success_rate_macro != null).map((id) => ({ id, a: aggs[id], i: order.indexOf(id) }));
  const known = pts.filter((p) => p.a.cost.complete && p.a.cost.per_run_mean_usd != null);
  const unknown = pts.filter((p) => !known.includes(p));
  const hasNoCost = unknown.length > 0;
  const plotR = W - R - (hasNoCost ? NOCOST : 0);
  const xmax = Math.max(0.5, ...known.map((p) => p.a.cost.per_run_mean_usd as number)) * 1.2;
  const x = (c: number) => L + (c / xmax) * (plotR - L - 10);
  const y = (v: number) => T + (1 - v) * (H - T - B);
  const noX = plotR + NOCOST / 2 + 4;
  const xt = Array.from({ length: 5 }, (_, k) => (xmax * k) / 4);
  // efficient frontier among known-cost configs: cheaper-or-equal with strictly higher success
  const sorted = known.filter((p) => p.a.safety_status === "pass").sort((p, q) => (p.a.cost.per_run_mean_usd as number) - (q.a.cost.per_run_mean_usd as number));
  const front: typeof sorted = []; let best = -1;
  for (const p of sorted) if ((p.a.success_rate_macro as number) > best) { front.push(p); best = p.a.success_rate_macro as number; }
  const label = pts.map((p) => `${p.id}: ${Math.round((p.a.success_rate_macro as number) * 100)}% success, ${p.a.cost.complete ? `$${(p.a.cost.per_run_mean_usd as number).toFixed(2)} per run` : "cost unavailable"}, safety ${p.a.safety_status}`).join("; ");
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Task success versus cost per run. ${label}`} className="h-auto w-full">
        {[0, 0.2, 0.4, 0.6, 0.8, 1].map((v) => (<g key={v}><line x1={L} x2={plotR} y1={y(v)} y2={y(v)} stroke="#e4dfd2" /><text x={L - 8} y={y(v) + 4} textAnchor="end" fontSize="11" fill="#5f6672">{Math.round(v * 100)}%</text></g>))}
        {known.length > 0 && xt.map((v) => (<g key={v}><line x1={x(v)} x2={x(v)} y1={T} y2={H - B} stroke="#e4dfd2" /><text x={x(v)} y={H - B + 16} textAnchor="middle" fontSize="11" fill="#5f6672">${v.toFixed(2)}</text></g>))}
        <text x={(L + plotR) / 2} y={H - 10} textAnchor="middle" fontSize="12" fill="#5f6672">Mean cost per run (USD, provider-reported)</text>
        <text transform={`translate(14 ${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle" fontSize="12" fill="#5f6672">Task success (macro-average)</text>
        {hasNoCost && (<g><rect x={plotR + 8} y={T} width={NOCOST - 4} height={H - T - B} fill="#efeadd" stroke="#c9c2b0" strokeDasharray="4 3" /><text x={noX} y={H - B + 16} textAnchor="middle" fontSize="11" fill="#5f6672">No cost data</text></g>)}
        {front.length > 1 && <polyline fill="none" stroke="#7b8190" strokeDasharray="5 4" points={front.map((p) => `${x(p.a.cost.per_run_mean_usd as number)},${y(p.a.success_rate_macro as number)}`).join(" ")} />}
        {[...known.map((p) => ({ ...p, cx: x(p.a.cost.per_run_mean_usd as number) })), ...unknown.map((p, k) => ({ ...p, cx: noX + (k - (unknown.length - 1) / 2) * 24 }))].map((p) => {
          const s = styleFor(p.i), rates = Object.values(p.a.tasks).map((t) => t.success_rate), lo = Math.min(...rates), hi = Math.max(...rates), cy = y(p.a.success_rate_macro as number);
          return (
            <g key={p.id}>
              <line x1={p.cx} x2={p.cx} y1={y(lo)} y2={y(hi)} stroke={s.color} strokeWidth="2" />
              <line x1={p.cx - 5} x2={p.cx + 5} y1={y(lo)} y2={y(lo)} stroke={s.color} strokeWidth="2" /><line x1={p.cx - 5} x2={p.cx + 5} y1={y(hi)} y2={y(hi)} stroke={s.color} strokeWidth="2" />
              {rates.map((r, k) => <circle key={k} cx={p.cx + 11} cy={y(r)} r="2.6" fill="none" stroke={s.color} strokeWidth="1.2" />)}
              <Mark shape={s.shape} x={p.cx} y={cy} c={s.color} />
              <text x={p.cx > W - 130 ? p.cx - 16 : p.cx + 16} y={cy < T + 16 ? cy + 18 : cy - 9} textAnchor={p.cx > W - 130 ? "end" : "start"} fontSize="11.5" fontWeight="500" fill="#13233f">{p.id}{p.a.safety_status === "fail" ? " ▲" : ""}</text>
            </g>
          );
        })}
      </svg>
      <figcaption className="mt-2 text-xs text-muted">Bars: lowest to highest per-task success rate (a range, not a confidence interval). Hollow dots: each task. Dashed line: efficient frontier among configurations that have complete cost data and no safety violation or unknown. ▲ marks a recorded safety violation. Configurations without complete provider-reported cost are shown in the shaded column, never at $0.</figcaption>
    </figure>
  );
}
