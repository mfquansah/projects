// Original abstract tile art generated from the game id (no publisher artwork). Deterministic.
const PAL = [["#2a4a45", "#8bb2d9", "#c47a92", "#bfe3f0"], ["#3f2744", "#d98ac4", "#a8c86d", "#f1b8ec"], ["#2b4045", "#8b94de", "#c27a6e", "#c3d4f5"], ["#4a2a35", "#7bc08a", "#d9a06e", "#f2d0d6"],
  ["#4a3328", "#d9b87a", "#74b8b0", "#f2d9bd"], ["#2e2a4d", "#b98ad9", "#c9c27a", "#d9c8f5"], ["#264238", "#7ad9b0", "#b077c2", "#c8f5df"], ["#3d3a24", "#a8c86d", "#7a8bc2", "#eae7a8"]];
function hash(s: string) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function rng(seed: number) { return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
export function GameArt({ id, genre, className = "" }: { id: string; genre?: string; className?: string }) {
  const r = rng(hash(id)); const pal = PAL[(hash(genre ?? id) + (hash(id) % 3)) % PAL.length]; const [bg, a, b, c] = pal;
  return (
    <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice" className={className} role="img" aria-label="Abstract tile illustration" focusable="false">
      <rect width="400" height="300" fill={bg} />
      <circle cx={120 + r() * 220} cy={20 + r() * 80} r={70 + r() * 60} fill={a} />
      <circle cx={40 + r() * 120} cy={110 + r() * 70} r={22 + r() * 22} fill={c} />
      <rect x={20 + r() * 120} y={170 + r() * 60} width={90 + r() * 60} height={80 + r() * 40} rx="22" fill={b} transform={`rotate(${-20 + r() * 40} 100 220)`} />
      <path d={`M${250 + r() * 60} 300 A 90 90 0 0 1 400 ${190 + r() * 40} L400 300 Z`} fill={r() > 0.5 ? a : b} opacity=".85" />
    </svg>
  );
}
