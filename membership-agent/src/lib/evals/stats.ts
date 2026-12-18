import type { CaseResult, Summary } from "./types";

/** Nearest-rank percentile (p in 0..100). Returns null for an empty list. */
export function percentile(values: number[], p: number): number | null {
  if (values.length === 0) return null;
  const sorted = [...values].sort((a, b) => a - b);
  const rank = Math.max(1, Math.ceil((p / 100) * sorted.length));
  return sorted[Math.min(rank, sorted.length) - 1];
}

/** Category counts taken from what was actually run, in a stable order. Never hardcoded. */
export function suiteComposition(results: CaseResult[]): { category: string; count: number }[] {
  const counts = new Map<string, number>();
  for (const r of results) counts.set(r.category, (counts.get(r.category) ?? 0) + 1);
  return [...counts].map(([category, count]) => ({ category, count }));
}

export interface ObservedStats {
  p50Ms: number | null;
  p95Ms: number | null;
  /** Average tokens per passed case; null when nothing passed. */
  tokensInPerPassed: number | null;
  tokensOutPerPassed: number | null;
}

export function observedStats(results: CaseResult[], summary: Summary): ObservedStats {
  const lat = results.map((r) => r.latencyMs);
  const passed = results.filter((r) => r.passed).length;
  return {
    p50Ms: percentile(lat, 50),
    p95Ms: percentile(lat, 95),
    tokensInPerPassed: passed ? Math.round(summary.inputTokens / passed) : null,
    tokensOutPerPassed: passed ? Math.round(summary.outputTokens / passed) : null,
  };
}
