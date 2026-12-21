// TypeScript port of recommender/engine.py (same algorithm, same tie-breaks). Verified against Python golden cases.
import type { Model, RecRequest, Recommendation, Reason, SparseVec, Trace } from "./types";

export const slug = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}_]+/gu, "_");

function dotSparse(a: SparseVec, b: SparseVec): number {
  let i = 0, j = 0, s = 0;
  while (i < a.length && j < b.length) {
    if (a[i][0] === b[j][0]) { s += a[i][1] * b[j][1]; i++; j++; } else if (a[i][0] < b[j][0]) i++; else j++;
  }
  return s;
}

/** rank-percentile in (0,1] over masked entries; ties share the best rank; deterministic. */
export function rankPct(x: ArrayLike<number>, mask: boolean[]): Float64Array {
  const out = new Float64Array(mask.length);
  const idx: number[] = []; for (let i = 0; i < mask.length; i++) if (mask[i]) idx.push(i);
  if (!idx.length) return out;
  const order = idx.slice().sort((a, b) => x[b] - x[a] || a - b);
  let start = 0;
  for (let p = 0; p < order.length; p++) {
    if (p === 0 || x[order[p]] !== x[order[p - 1]]) start = p;
    out[order[p]] = 1 - start / order.length;
  }
  return out;
}

export class Recommender {
  private ix = new Map<string, number>();
  private tagsets: Set<string>[];
  private specs: Set<string>[];
  private vocabIx = new Map<string, number>();
  private simCache = new Map<number, number>();
  constructor(public model: Model) {
    for (const v of model.vecs) v.sort((a, b) => a[0] - b[0]);
    model.games.forEach((g, i) => this.ix.set(g.id, i));
    this.tagsets = model.games.map((g) => new Set([...g.tags, ...g.genres].map((v) => v.toLowerCase())));
    this.specs = model.games.map((g) => new Set(g.specs));
    model.vocab.forEach((v, i) => this.vocabIx.set(v, i));
  }
  get n() { return this.model.games.length; }
  similarity(i: number, j: number) { return this.cos(i, j); }
  index(id: string) { return this.ix.get(id); }
  private cos(i: number, j: number): number {
    const k = i < j ? i * this.n + j : j * this.n + i;
    let v = this.simCache.get(k);
    if (v === undefined) { v = dotSparse(this.model.vecs[i], this.model.vecs[j]); this.simCache.set(k, v); }
    return v;
  }
  private eligible(r: RecRequest): boolean[] {
    const ok = new Array<boolean>(this.n).fill(true);
    for (const g of [...(r.hidden ?? []), ...(r.seen ?? []), ...(r.liked ?? []), ...(r.disliked ?? [])]) {
      const i = this.ix.get(g); if (i !== undefined) ok[i] = false;
    }
    if (r.intent_strict && r.intent_tags?.length) {
      const want = new Set(r.intent_tags.map((t) => slug(t)));
      for (let i = 0; i < this.n; i++) if (ok[i] && ![...this.tagsets[i]].some((t) => want.has(slug(t)))) ok[i] = false;
    }
    const rs = r.required_specs ?? [], as = r.any_specs ?? [];
    if (rs.length || as.length) {
      for (let i = 0; i < this.n; i++) {
        if (!ok[i]) continue; const sp = this.specs[i];
        if (rs.length && !rs.every((s) => sp.has(s))) ok[i] = false;
        else if (!rs.length && as.length && !as.some((s) => sp.has(s))) ok[i] = false;
      }
    }
    return ok;
  }
  private profile(r: RecRequest): Float64Array | null {
    const V = this.model.vocab.length; const v = new Float64Array(V); let parts = 0;
    for (const g of r.liked ?? []) { const i = this.ix.get(g); if (i === undefined) continue; parts++; for (const [j, w] of this.model.vecs[i]) v[j] += w; }
    if (r.intent_tags?.length) {
      const t = new Float64Array(V); let any = false;
      for (const tag of r.intent_tags) for (const p of ["t", "g"]) { const j = this.vocabIx.get(`${p}:${slug(tag)}`); if (j !== undefined) { t[j] = 1; any = true; } }
      if (any) { let nrm = 0; for (let j = 0; j < V; j++) nrm += t[j] * t[j]; nrm = Math.sqrt(nrm); for (let j = 0; j < V; j++) v[j] += t[j] / nrm; parts++; }
    }
    if (!parts) return null;
    for (const g of r.disliked ?? []) { const i = this.ix.get(g); if (i === undefined) continue; for (const [j, w] of this.model.vecs[i]) v[j] -= (0.5 * w) / Math.max(parts, 1); }
    let nrm = 0; for (let j = 0; j < V; j++) { if (v[j] < 0) v[j] = 0; nrm += v[j] * v[j]; }
    if (nrm === 0) return null; nrm = Math.sqrt(nrm); for (let j = 0; j < V; j++) v[j] /= nrm; return v;
  }
  recommend(r: RecRequest): Recommendation[] { return this.run(r).results; }
  /** Same computation as recommend(), plus counts at each pipeline stage (for the methodology page). */
  run(r: RecRequest): { results: Recommendation[]; trace: Trace } {
    const m = this.model, c = m.config, n = this.n;
    const W = { ...c.weights, ...(r.weights ?? {}) }; const limit = r.limit ?? c.limit, lam = r.mmr_lambda ?? c.mmr_lambda;
    const coldSlots = r.cold_slots ?? c.cold_slots, N = r.candidate_pool ?? c.candidate_pool;
    const ok = this.eligible(r), pv = this.profile(r);
    const content = new Float64Array(n);
    if (pv) for (let i = 0; i < n; i++) { let s = 0; for (const [j, w] of m.vecs[i]) s += w * pv[j]; content[i] = s; }
    const likedIx = (r.liked ?? []).map((g) => this.ix.get(g)).filter((i): i is number => i !== undefined);
    const cf = new Float64Array(n); const cfAv = new Array<boolean>(n).fill(false);
    for (const g of likedIx) for (let k = 0; k < m.cf.nbr[g].length; k++) { const nb = m.cf.nbr[g][k]; if (nb >= 0) { cf[nb] += m.cf.sim[g][k]; cfAv[nb] = true; } }
    const topn = (x: ArrayLike<number>, mask: boolean[]) => { const idx: number[] = []; for (let i = 0; i < n; i++) if (mask[i]) idx.push(i); return idx.sort((a, b) => x[b] - x[a] || a - b).slice(0, N); };
    const pool = new Array<boolean>(n).fill(false);
    const eligibleCount = ok.filter(Boolean).length;
    const cMask = ok.map((o, i) => o && content[i] > 0), fMask = ok.map((o, i) => o && cfAv[i]);
    const hasC = cMask.some(Boolean), hasF = fMask.some(Boolean);
    if (hasC) for (const i of topn(content, cMask)) pool[i] = true;
    if (hasF) for (const i of topn(cf, fMask)) pool[i] = true;
    const mode: Recommendation["mode"] = hasC || hasF ? "personalized" : "popularity_fallback";
    for (const i of topn(m.pop, ok)) pool[i] = true;
    const cc = pool.map((p) => p && hasC), cfc = pool.map((p, i) => p && cfAv[i]);
    const sC = rankPct(content, cc), sF = rankPct(cf, cfc), sP = rankPct(m.pop, pool);
    const score = new Float64Array(n);
    for (let i = 0; i < n; i++) {
      if (!pool[i]) { score[i] = -1; continue; }
      let tot = 0, ws = 0;
      if (mode === "personalized") { if (cc[i]) { tot += W.content * sC[i]; ws += W.content; } if (cfc[i]) { tot += W.cf * sF[i]; ws += W.cf; } }
      tot += W.pop * sP[i]; ws += W.pop; score[i] = ws > 0 ? tot / ws : 0;
    }
    const top = Array.from({ length: n }, (_, i) => i).sort((a, b) => score[b] - score[a] || a - b).slice(0, N).filter((i) => score[i] >= 0);
    const nCold = mode === "personalized" && hasC ? coldSlots : 0;
    let chosen = this.mmr(top, score, lam, limit - nCold); const coldIds = new Set<number>();
    if (nCold) {
      const cm = ok.map((o, i) => o && content[i] > 0 && m.games[i].train_users <= c.cold_threshold && !chosen.includes(i));
      let extra = topn(content, cm).slice(0, nCold);
      if (extra.length < nCold) { chosen = this.mmr(top, score, lam, limit - extra.length); extra = extra.filter((i) => !chosen.includes(i)); }
      for (const i of extra) { chosen.push(i); coldIds.add(i); }
    }
    const results = chosen.map((i, k) => ({
      game_id: m.games[i].id, title: m.games[i].title, rank: k + 1, score: score[i], mode, model_version: m.model_version,
      components: { content: cc[i] ? sC[i] : null, cf: cfc[i] ? sF[i] : null, pop: pool[i] ? sP[i] : null },
      reasons: [...this.reasons(i, r, likedIx, cfAv, mode), ...(coldIds.has(i) ? [{ code: "new_title_content_match", train_users: m.games[i].train_users } as Reason] : [])],
    }));
    const profileEx = new Set([...(r.hidden ?? []), ...(r.seen ?? []), ...(r.liked ?? []), ...(r.disliked ?? [])].filter((g) => this.ix.has(g))).size;
    const trace: Trace = { mode, catalog: n, eligible: eligibleCount, excluded_by_profile: profileEx, excluded_by_filters: n - eligibleCount - profileEx,
      content_candidates: hasC ? Math.min(N, cMask.filter(Boolean).length) : 0, cf_candidates: hasF ? Math.min(N, fMask.filter(Boolean).length) : 0,
      popularity_candidates: Math.min(N, eligibleCount), pool: pool.filter(Boolean).length, weights: W, mmr_lambda: lam, cold_slots: nCold, model_version: m.model_version };
    return { results, trace };
  }
  private mmr(cand: number[], score: Float64Array, lam: number, k: number): number[] {
    const chosen: number[] = []; const rest = cand.slice();
    while (rest.length && chosen.length < k) {
      let best: number;
      if (!chosen.length) best = rest.reduce((a, b) => (score[b] > score[a] || (score[b] === score[a] && b < a) ? b : a));
      else {
        let bv = -Infinity; best = rest[0];
        for (const i of rest) { let mx = -Infinity; for (const j of chosen) mx = Math.max(mx, this.cos(i, j)); const v = lam * score[i] - (1 - lam) * mx; if (v > bv || (v === bv && i < best)) { bv = v; best = i; } }
      }
      chosen.push(best); rest.splice(rest.indexOf(best), 1);
    }
    return chosen;
  }
  private reasons(i: number, r: RecRequest, likedIx: number[], cfAv: boolean[], mode: string): Reason[] {
    const m = this.model, out: Reason[] = [];
    if (mode === "popularity_fallback") return [{ code: m.meta?.popularity === "notability" ? "documented_notability" : "popular_in_training_window", users: m.games[i].train_users }];
    if (likedIx.length) {
      let j = 0, best = -1; likedIx.forEach((l, k) => { const s = this.cos(i, l); if (s > best) { best = s; j = k; } });
      if (best > 0) { const lj = likedIx[j]; out.push({ code: "similar_to_liked", liked: m.games[lj].title, shared_tags: [...this.tagsets[i]].filter((t) => this.tagsets[lj].has(t)).sort().slice(0, 3) }); }
    }
    if (cfAv[i]) for (const g of likedIx) { const k = m.cf.nbr[g].indexOf(i); if (k >= 0) { out.push({ code: "liked_by_overlapping_players", via: m.games[g].title, co_count: m.cf.support[g][k] }); break; } }
    const want = new Set((r.intent_tags ?? []).map((t) => slug(t))); const hit = [...this.tagsets[i]].filter((t) => want.has(slug(t))).sort();
    if (hit.length) out.push({ code: "matches_requested_tags", tags: hit });
    for (const s of [...(r.required_specs ?? []), ...(r.any_specs ?? [])]) if (this.specs[i].has(s)) out.push({ code: "verified_spec", spec: s });
    return out;
  }
}
