import { get, pct, f3 } from "@/lib/findings";
const M = [["popularity", "Popularity", "●"], ["content", "Content", "◆"], ["collaborative", "Item-item CF", "■"], ["hybrid_tuned_mmr0.8", "Hybrid + MMR", "▲"]] as const;
/** Accessible scatter: relevance (NDCG@10) vs catalog coverage, returning users. Marker shape + text label, not colour alone. */
export function TradeoffChart() {
  const OFF: Record<string, [number, number, string]> = { "Hybrid + MMR": [-14, 26, "end"], "Item-item CF": [14, -10, "start"] };
  const pts = M.map(([k, l, s]) => ({ l, s, o: OFF[l] ?? [14, -8, "start"], x: get("returning", k).coverage10, y: get("returning", k).ndcg10, lo: get("returning", k).ci_ndcg10[0], hi: get("returning", k).ci_ndcg10[1] }));
  const W = 640, H = 320, L = 70, B = 50, T = 20, Rr = 30; const xmax = Math.max(...pts.map((p) => p.x)) * 1.2, ymax = Math.max(...pts.map((p) => p.hi)) * 1.15;
  const X = (v: number) => L + (v / xmax) * (W - L - Rr), Y = (v: number) => H - B - (v / ymax) * (H - B - T);
  return (
    <figure>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="Scatter chart of NDCG@10 against catalog coverage for four models, returning users" className="w-full max-w-2xl">
        <line x1={L} y1={H - B} x2={W - Rr} y2={H - B} stroke="#2a3052" /><line x1={L} y1={T} x2={L} y2={H - B} stroke="#2a3052" />
        {[0, 0.5, 1].map((t) => (<g key={t}><text x={L - 8} y={Y(t * ymax) + 4} textAnchor="end" fontSize="11" fill="#b4b1c6">{f3(t * ymax)}</text><line x1={L} x2={W - Rr} y1={Y(t * ymax)} y2={Y(t * ymax)} stroke="#2a3052" strokeDasharray="2 4" /></g>))}
        {[0, 0.5, 1].map((t) => (<text key={t} x={X(t * xmax)} y={H - B + 18} textAnchor="middle" fontSize="11" fill="#b4b1c6">{pct(t * xmax, 0)}</text>))}
        <text x={(L + W - Rr) / 2} y={H - 8} textAnchor="middle" fontSize="12" fill="#f1ece2">Catalog coverage@10 (share of eligible games recommended)</text>
        <text transform={`translate(16 ${(T + H - B) / 2}) rotate(-90)`} textAnchor="middle" fontSize="12" fill="#f1ece2">NDCG@10 (higher is better)</text>
        {pts.map((p) => (<g key={p.l}><line x1={X(p.x)} x2={X(p.x)} y1={Y(p.lo)} y2={Y(p.hi)} stroke="#c4baff" strokeWidth="2" />
          <text x={X(p.x)} y={Y(p.y) + 6} textAnchor="middle" fontSize="18" fill="#8b7cf6">{p.s}</text>
          <text x={X(p.x) + p.o[0]} y={Y(p.y) + p.o[1]} textAnchor={p.o[2] as "start" | "end"} fontSize="12" fill="#f1ece2">{p.l}</text></g>))}
      </svg>
      <figcaption className="mt-2 text-sm text-muted">Vertical bars are 95% user-bootstrap intervals for NDCG@10. Up and to the right is better on both axes; no model is best on both.</figcaption>
    </figure>);
}
