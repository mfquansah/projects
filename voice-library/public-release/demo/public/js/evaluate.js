// Retrieval evaluation. Used by tools/eval.mjs (Node) and by the Evaluation page (live, in the visitor's browser),
// so both report the same measurements.
//
// For a query that has relevant recordings:   Recall@3, Precision@3, reciprocal rank, and "primary in top 3".
// For a query with no evidence in the library: correct = the search returned nothing (it abstained).

export function scoreQuery(q, results) {
  const ids = results.map((r) => r.id);
  const top3 = ids.slice(0, 3);
  if (!q.relevant.length) return { id: q.id, kind: q.kind, split: q.split, q: q.q, abstain: true, ok: ids.length === 0, returned: top3 };
  const rel = new Set(q.relevant);
  const got = top3.filter((id) => rel.has(id)).length;
  const firstRel = ids.findIndex((id) => rel.has(id));
  return {
    id: q.id, kind: q.kind, split: q.split, q: q.q, abstain: false,
    recall3: got / Math.min(rel.size, 3),
    hit3: got > 0,
    precision3: top3.length ? got / top3.length : 0,
    rr: firstRel < 0 ? 0 : 1 / (firstRel + 1),
    primaryTop3: q.primary ? top3.includes(q.primary) : null,
    primaryFirst: q.primary ? ids[0] === q.primary : null,
    ok: got > 0,
    returned: top3, relevant: q.relevant,
  };
}

const mean = (xs) => (xs.length ? xs.reduce((a, b) => a + b, 0) / xs.length : null);
export function percentile(xs, p) {
  if (!xs.length) return null;
  const s = [...xs].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil(p / 100 * s.length) - 1))];
}

export function summarise(rows) {
  const withEvidence = rows.filter((r) => !r.abstain), none = rows.filter((r) => r.abstain);
  const prim = withEvidence.filter((r) => r.primaryTop3 !== null);
  return {
    queries: rows.length, withEvidence: withEvidence.length, noEvidence: none.length,
    recallAt3: mean(withEvidence.map((r) => r.recall3)),
    hitAt3: mean(withEvidence.map((r) => (r.hit3 ? 1 : 0))),
    precisionAt3: mean(withEvidence.map((r) => r.precision3)),
    mrr: mean(withEvidence.map((r) => r.rr)),
    primaryInTop3: prim.length ? mean(prim.map((r) => (r.primaryTop3 ? 1 : 0))) : null,
    primaryFirst: prim.length ? mean(prim.map((r) => (r.primaryFirst ? 1 : 0))) : null,
    abstainCorrect: none.length ? mean(none.map((r) => (r.ok ? 1 : 0))) : null,
    latencyMs: rows.some((r) => r.ms !== undefined) ? { median: percentile(rows.map((r) => r.ms), 50), p95: percentile(rows.map((r) => r.ms), 95) } : null,
  };
}

export function breakdown(rows) {
  const group = (key) => Object.fromEntries([...new Set(rows.map((r) => r[key]))].map((k) => [k, summarise(rows.filter((r) => r[key] === k))]));
  return { overall: summarise(rows), byKind: group("kind"), bySplit: group("split") };
}

/** Run every labeled query through `run(q) -> { results, ms }` and score it. */
export async function runEval(queries, run) {
  const rows = [];
  for (const q of queries) {
    const { results, ms } = await run(q.q);
    rows.push({ ...scoreQuery(q, results), ms });
  }
  return { rows, ...breakdown(rows) };
}
