export const UNAVAILABLE = "Unavailable";
export const pct = (x: number | null | undefined, d = 0) => (x == null ? "—" : `${(x * 100).toFixed(d)}%`);
export const usd = (x: number | null | undefined) => (x == null ? UNAVAILABLE : `$${x.toFixed(x < 0.1 ? 3 : 2)}`);
export function dur(s: number | null | undefined) {
  if (s == null) return UNAVAILABLE;
  if (s < 60) return `${s.toFixed(0)} s`;
  return `${Math.floor(s / 60)}m ${String(Math.round(s % 60)).padStart(2, "0")}s`;
}
export const day = (iso: string | null | undefined) => (iso ? new Date(iso).toISOString().slice(0, 10) : "—");
export const short = (h: string | undefined | null) => (h ? h.slice(0, 12) : "—");
