// Search over transcript segments. Pure functions with no browser or Node specifics, so the page, the tests and the
// evaluation script all run exactly the same code.
//
// Two signals are combined:
//   keyword  - BM25 over the words in each transcript segment (always available, instant)
//   meaning  - cosine similarity between the query and each segment, using sentence embeddings
//              (available once the embedding model has loaded in the browser)
// Segments are ranked by reciprocal rank fusion, then grouped by recording so each recording appears once with its best
// excerpts. Nothing here is specific to the example queries: they go through the same path as any other query.

export const CONFIG = {
  k1: 1.2, b: 0.75,
  simWeight: 0.1,      // extra credit for a strong meaning match, so a close paraphrase outranks a one-word keyword hit
  rrfK: 20,            // reciprocal-rank-fusion constant (small, because there are only a few dozen segments)
  minCoverage: 0.5,    // a recording's keyword hits must cover at least this share of the query's (idf-weighted) words
  minSim: 0.30,        // a meaning hit needs at least this cosine similarity (chosen on the 'dev' evaluation queries)
  maxRecordings: 8,
  maxSegments: 3,
};

const STOP = new Set(("a an the and or but if so of to in on at by for with about from into over under up down out off as is are was were be been being am " +
  "do does did done have has had having i me my mine we us our you your he him his she her it its they them their this that these those there here " +
  "what which who whom whose when where why how can could would should will shall may might must not no yes just very really also than then too " +
  "say said says tell told talk talked talking mention mentioned find found show give gave get got let lets recording recordings record note notes " +
  "thing things something anything someone one some any all more most other such own same").split(/\s+/));

/** Light stemmer. It only has to be consistent: the same function is applied to the transcript and to the query. */
export function stem(w) {
  if (w.length > 4 && w.endsWith("ies")) return w.slice(0, -3) + "y";
  if (w.length > 4 && w.endsWith("sses")) return w.slice(0, -2);
  if (w.length > 5 && w.endsWith("ing")) { const s = w.slice(0, -3); return s.length > 2 && s[s.length - 1] === s[s.length - 2] && !"lsz".includes(s[s.length - 1]) ? s.slice(0, -1) : s; }
  if (w.length > 4 && w.endsWith("ed")) return w.slice(0, -2);
  if (w.length > 3 && w.endsWith("s") && !w.endsWith("ss") && !w.endsWith("us")) return w.slice(0, -1);
  return w;
}

/** Words of a text, lower-cased, with possessives folded in ("Ghana's" -> "ghana") and stop words removed. */
export function words(text) {
  const t = String(text).toLowerCase().replace(/[’']s\b/g, "").replace(/[’']/g, "");
  return t.split(/[^\p{L}\p{N}]+/u).filter(Boolean);
}
export function terms(text) {
  return words(text).filter((w) => !STOP.has(w) && w.length > 1).map(stem);
}

/** Build the search index from library.json (recordings with transcript segments). */
export function buildIndex(library) {
  const segs = [];
  for (const r of library.recordings) {
    r.segments.forEach((s, i) => segs.push({ rid: r.id, idx: i, start: s.start, end: s.end, text: s.text, terms: terms(s.text) }));
  }
  const df = new Map();
  let total = 0;
  for (const s of segs) {
    total += s.terms.length;
    for (const t of new Set(s.terms)) df.set(t, (df.get(t) || 0) + 1);
    s.tf = new Map();
    for (const t of s.terms) s.tf.set(t, (s.tf.get(t) || 0) + 1);
  }
  return { segs, df, N: segs.length, avgdl: total / Math.max(segs.length, 1), vecs: null, dim: 0, byId: new Map(library.recordings.map((r) => [r.id, r])) };
}

/** Attach one embedding per segment (same order as `library.recordings[].segments`, flattened). */
export function attachEmbeddings(index, flat, dim) {
  if (flat.length !== index.N * dim) throw new Error(`Embedding file has ${flat.length} numbers, expected ${index.N} x ${dim}.`);
  index.vecs = flat; index.dim = dim;
}

const idf = (index, t) => Math.log(1 + (index.N - (index.df.get(t) || 0) + 0.5) / ((index.df.get(t) || 0) + 0.5));

/** The query's keyword terms, with the original word each came from (for "matched on ..." messages). */
function queryTerms(query) {
  const out = new Map();
  for (const w of words(query)) {
    if (STOP.has(w) || w.length < 2) continue;
    const s = stem(w);
    if (!out.has(s)) out.set(s, w);
  }
  return out;
}

function keywordScores(index, qTerms, config, allowed) {
  if (!qTerms.size) return [];
  const idfs = new Map([...qTerms.keys()].map((t) => [t, idf(index, t)]));
  const idfAll = [...idfs.values()].reduce((a, b) => a + b, 0);
  const hits = [], seen = new Map();   // seen: recording id -> set of query terms found anywhere in that recording
  index.segs.forEach((s, i) => {
    if (allowed && !allowed.has(s.rid)) return;
    let score = 0; const matched = [], stems = [];
    for (const [t, w] of qTerms) {
      const f = s.tf.get(t);
      if (!f) continue;
      score += idfs.get(t) * (f * (config.k1 + 1)) / (f + config.k1 * (1 - config.b + config.b * s.terms.length / index.avgdl));
      matched.push(w); stems.push(t);
    }
    if (!matched.length) return;
    const set = seen.get(s.rid) || seen.set(s.rid, new Set()).get(s.rid);
    stems.forEach((t) => set.add(t));
    hits.push({ i, score, matched, rid: s.rid });
  });
  // A recording qualifies when, across all its segments, it covers enough of what was asked (idf-weighted, so rare words count more).
  // This keeps "chess openings for the finance team" from matching a recording that merely mentions "finance".
  const coverage = new Map([...seen].map(([rid, set]) => [rid, [...set].reduce((a, t) => a + idfs.get(t), 0) / idfAll]));
  return hits.filter((h) => coverage.get(h.rid) >= config.minCoverage || qTerms.size === 1).map((h) => ({ ...h, coverage: coverage.get(h.rid) })).sort((a, b) => b.score - a.score);
}

function meaningScores(index, queryVec, config, allowed) {
  if (!index.vecs || !queryVec) return [];
  const d = index.dim, hits = [];
  for (let i = 0; i < index.N; i++) {
    if (allowed && !allowed.has(index.segs[i].rid)) continue;
    let dot = 0, off = i * d;
    for (let k = 0; k < d; k++) dot += index.vecs[off + k] * queryVec[k];
    if (dot >= config.minSim) hits.push({ i, sim: dot });
  }
  return hits.sort((a, b) => b.sim - a.sim);
}

/**
 * Search. `queryVec` (normalised Float32Array) is optional; without it only keyword search runs.
 * Returns { mode, results: [{ id, recording, score, segments: [{ idx, start, end, text, matched, sim }], why }] }.
 * An empty `results` array means nothing in the library supports the query (the page says so instead of guessing).
 */
export function search(index, query, { queryVec = null, config = CONFIG, allowed = null } = {}) {
  const qTerms = queryTerms(query);
  const kw = keywordScores(index, qTerms, config, allowed);
  const mn = meaningScores(index, queryVec, config, allowed);
  const mode = queryVec && index.vecs ? "keyword + meaning" : "keyword only";

  const seg = new Map();   // segment index -> { score, matched, sim, coverage }
  const add = (i, gain, patch) => { const cur = seg.get(i) || { score: 0, matched: [], sim: null, coverage: 0 }; Object.assign(cur, patch); cur.score += gain; seg.set(i, cur); };
  kw.forEach((hit, r) => add(hit.i, 1 / (config.rrfK + r + 1), { matched: hit.matched, coverage: hit.coverage }));
  mn.forEach((hit, r) => add(hit.i, 1 / (config.rrfK + r + 1) + config.simWeight * hit.sim, { sim: hit.sim }));

  const byRec = new Map();
  for (const [i, info] of seg) {
    const s = index.segs[i];
    (byRec.get(s.rid) || byRec.set(s.rid, []).get(s.rid)).push({ idx: s.idx, start: s.start, end: s.end, text: s.text, matched: info.matched, sim: info.sim, score: info.score });
  }
  const results = [];
  for (const [rid, list] of byRec) {
    list.sort((a, b) => b.score - a.score);
    const score = list[0].score + 0.25 * (list[1]?.score || 0);
    results.push({ id: rid, recording: index.byId.get(rid), score, segments: list.slice(0, config.maxSegments), why: why(list[0]) });
  }
  results.sort((a, b) => b.score - a.score);
  return { mode, results: results.slice(0, config.maxRecordings) };
}

function why(seg) {
  const parts = [];
  if (seg.matched.length) parts.push(`mentions ${seg.matched.map((w) => `“${w}”`).join(", ")}`);
  if (seg.sim !== null) parts.push(seg.matched.length ? `also close in meaning (${seg.sim.toFixed(2)})` : `close in meaning to your question (${seg.sim.toFixed(2)}), though it uses different words`);
  return parts.join("; ").replace(/^./, (c) => c.toUpperCase());
}

/** Related recordings: the library's own nearest neighbours by average segment embedding (or shared tags without embeddings). */
export function related(index, id, n = 3) {
  const rec = index.byId.get(id);
  const centroid = (rid) => {
    const d = index.dim, out = new Float32Array(d); let c = 0;
    index.segs.forEach((s, i) => { if (s.rid !== rid) return; c++; for (let k = 0; k < d; k++) out[k] += index.vecs[i * d + k]; });
    let norm = 0; for (let k = 0; k < d; k++) norm += out[k] * out[k];
    norm = Math.sqrt(norm) || 1; for (let k = 0; k < d; k++) out[k] /= norm;
    return out;
  };
  const scored = [];
  if (index.vecs) {
    const me = centroid(id);
    for (const other of index.byId.values()) {
      if (other.id === id) continue;
      const c = centroid(other.id); let dot = 0; for (let k = 0; k < me.length; k++) dot += me[k] * c[k];
      scored.push({ id: other.id, score: dot });
    }
  } else {
    for (const other of index.byId.values()) {
      if (other.id === id) continue;
      scored.push({ id: other.id, score: other.tags.filter((t) => rec.tags.includes(t)).length });
    }
  }
  return scored.filter((x) => x.score > 0).sort((a, b) => b.score - a.score).slice(0, n).map((x) => x.id);
}
