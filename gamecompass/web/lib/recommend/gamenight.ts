// Game Night: group-context discovery on VERIFIED play-mode metadata. Missing data is unknown, never assumed.
// Evidence tiers: "listed" = publisher-declared store spec; "community" = user-generated tag (weaker, labelled as such).
import { Recommender, rankPct, slug } from "./engine";
import type { Game, SparseVec } from "./types";

export type Where = "local" | "online" | "either";
export type Style = "coop" | "competitive" | "either";
export interface GroupRequest {
  players: number; where: Where; style: Style; age?: "any" | "E" | "E10" | "T";
  participants?: { tags: string[] }[]; hidden?: string[]; limit?: number; mmr_lambda?: number;
  allowCommunity?: boolean;   // relaxation: include community-tag-only matches (default true)
}
type Ev = "listed" | "community" | "none";
export interface Evidence { label: string; tier: Ev; detail: string }
export interface GroupResult { game_id: string; title: string; rank: number; tier: "confirmed" | "partial"; evidence: Evidence[]; match: { person: number; tags: string[] }[]; min_fit: number | null; score: number }
const RANK: Record<string, number> = { E: 0, "E10+": 1, T: 2, M: 3, AO: 4 }, LIM = { E: 0, E10: 1, T: 2 } as const;
const AGE_LABEL = { E: "Everyone", E10: "Everyone 10+", T: "Teen" } as const;
type Rs = "ok" | "over" | "unknown" | "na";
function ratingState(g: Game, age: GroupRequest["age"], hasRatings: boolean): Rs {
  if (!age || age === "any") return "na"; if (!hasRatings || !g.esrb?.length) return "unknown";
  return g.esrb.every((c) => (RANK[c] ?? 99) <= LIM[age]) ? "ok" : "over";   // several recorded ratings: all must pass
}
export interface GroupResponse {
  confirmed: GroupResult[]; partial: GroupResult[]; funnel: { label: string; count: number }[];
  totals: { confirmed: number; partial: number }; excluded: Record<string, number>; notes: string[]; relaxations: { id: string; label: string; would_match: number }[];
}
const MULTI = ["Multi-player", "Co-op", "Online Co-op", "Online Multi-Player", "Local Co-op", "Local Multi-Player", "Shared/Split Screen", "Cross-Platform Multiplayer"];
const LOCAL = ["Local Co-op", "Local Multi-Player", "Shared/Split Screen"], ONLINE = ["Online Co-op", "Online Multi-Player"], COOP = ["Co-op", "Local Co-op", "Online Co-op"];
const T = { multi: ["multiplayer", "co-op", "local co-op", "online co-op", "local multiplayer", "split screen", "4 player local"], local: ["local co-op", "local multiplayer", "4 player local", "split screen"], online: ["online co-op"], coop: ["co-op", "local co-op", "online co-op", "co-op campaign"], comp: ["pvp", "competitive", "team-based"] };
const any = (have: Set<string>, want: string[]) => want.some((w) => have.has(w));

interface Facts { verifiedMulti: boolean; local: Ev; online: Ev; coop: Ev; comp: Ev; multi: Ev; cap4Local: boolean }
function facts(g: Game): Facts {
  const sp = new Set(g.specs), tg = new Set(g.tags.map((t) => t.toLowerCase()));
  const lv = (verified: boolean, community: boolean): Ev => (verified ? "listed" : community ? "community" : "none");
  return { verifiedMulti: any(sp, MULTI), multi: lv(any(sp, MULTI), any(tg, T.multi)), local: lv(any(sp, LOCAL), any(tg, T.local)), online: lv(any(sp, ONLINE), any(tg, T.online)),
    coop: lv(any(sp, COOP), any(tg, T.coop)), comp: any(tg, T.comp) ? "community" : "none", cap4Local: tg.has("4 player local") };
}
const ok = (e: Ev, allowCommunity: boolean) => e === "listed" || (allowCommunity && e === "community");

function classify(f: Facts, g: Game, r: GroupRequest, allowCommunity: boolean, hasRatings: boolean, relaxWhere = false, relaxStyle = false, relaxAge = false): { tier: "confirmed" | "partial" | null; reason?: string } {
  const where = relaxWhere ? "either" : r.where, style = relaxStyle ? "either" : r.style;
  const wEv = where === "local" ? f.local : where === "online" ? f.online : f.multi;
  const sEv: Ev = style === "either" ? "listed" : style === "coop" ? f.coop : f.comp;       // competitive can never be "listed"
  if (!ok(wEv, allowCommunity)) return { tier: null, reason: where === "local" ? "no same-room play listed" : where === "online" ? "no online play listed" : "no multiplayer listed" };
  if (!ok(sEv, allowCommunity)) return { tier: null, reason: style === "coop" ? "no co-op listed" : "not tagged competitive" };
  if (!ok(f.multi, allowCommunity)) return { tier: null, reason: "no multiplayer listed" };
  const rs = relaxAge ? "na" : ratingState(g, r.age, hasRatings);
  if (rs === "unknown") return { tier: null, reason: "no ESRB rating recorded" };
  if (rs === "over") return { tier: null, reason: "rated above your limit" };
  if (where === "local" && r.players > 4 && f.cap4Local) return { tier: null, reason: "tagged for 4 local players, fewer than your group" };
  return { tier: wEv === "listed" && sEv === "listed" && f.verifiedMulti ? "confirmed" : "partial" };
}

function evidence(f: Facts, g: Game, r: GroupRequest, phrase: string, hasRatings: boolean): Evidence[] {
  const out: Evidence[] = [];
  const label = (name: string, e: Ev, tagHint: string) => out.push({ label: name, tier: e, detail: e === "listed" ? phrase : e === "community" ? `community tag: ${tagHint}` : "not listed" });
  if (r.where === "local") label("Same-room play", f.local, g.tags.find((t) => T.local.includes(t.toLowerCase())) ?? "local");
  else if (r.where === "online") label("Online play", f.online, "Online Co-Op");
  else label("Multiplayer", f.multi, g.tags.find((t) => T.multi.includes(t.toLowerCase())) ?? "multiplayer");
  if (r.style === "coop") label("Co-op", f.coop, g.tags.find((t) => T.coop.includes(t.toLowerCase())) ?? "Co-op");
  if (r.style === "competitive") label("Competitive", f.comp, g.tags.find((t) => T.comp.includes(t.toLowerCase())) ?? "PvP");
  if (hasRatings) out.push(g.esrb?.length ? { label: "Content rating", tier: "listed", detail: `${g.esrb.join(" / ")} (ESRB), ${phrase}` } : { label: "Content rating", tier: "none", detail: "not recorded" });
  out.push(f.cap4Local ? { label: "Player cap", tier: "community", detail: "community tag: 4 Player Local" } : { label: "Player cap", tier: "none", detail: "not in the source data" });
  return out;
}

function tagVec(rec: Recommender, tags: string[]): SparseVec {
  const ix = new Map(rec.model.vocab.map((v, i) => [v, i] as const)); const idx = new Set<number>();
  for (const t of tags) for (const p of ["t", "g"]) { const j = ix.get(`${p}:${slug(t)}`); if (j !== undefined) idx.add(j); }
  const w = idx.size ? 1 / Math.sqrt(idx.size) : 0; return [...idx].sort((a, b) => a - b).map((j) => [j, w] as [number, number]);
}
const dot = (a: SparseVec, b: SparseVec) => { let i = 0, j = 0, s = 0; while (i < a.length && j < b.length) { if (a[i][0] === b[j][0]) { s += a[i][1] * b[j][1]; i++; j++; } else if (a[i][0] < b[j][0]) i++; else j++; } return s; };

export function gameNight(rec: Recommender, r: GroupRequest): GroupResponse {
  const m = rec.model, n = m.games.length, limit = r.limit ?? 12, lam = r.mmr_lambda ?? 0.8, allow = r.allowCommunity !== false;
  const hidden = new Set(r.hidden ?? []); const F = m.games.map(facts); const hasRatings = !!m.meta?.has_ratings, phrase = m.meta?.evidence_phrase ?? "listed on the store page";
  const notes: string[] = []; const excluded: Record<string, number> = {};
  const empty = (): GroupResponse => ({ confirmed: [], partial: [], funnel: [], totals: { confirmed: 0, partial: 0 }, excluded, notes, relaxations: [] });
  // funnel (live narrowing): each step is cumulative on verified-or-community evidence
  const alive = (i: number) => !hidden.has(m.games[i].id);
  const f0 = m.games.filter((_, i) => alive(i)).length;
  const funnel = [{ label: "Games in this catalog", count: f0 }];
  const s1 = F.map((f, i) => alive(i) && ok(f.multi, allow)); funnel.push({ label: "List or are tagged for multiplayer", count: s1.filter(Boolean).length });
  const s2 = F.map((f, i) => s1[i] && ok(r.where === "local" ? f.local : r.where === "online" ? f.online : f.multi, allow)); if (r.where !== "either") funnel.push({ label: r.where === "local" ? "Same-room play" : "Online play", count: s2.filter(Boolean).length });
  const s3 = F.map((f, i) => s2[i] && (r.style === "either" || ok(r.style === "coop" ? f.coop : f.comp, allow))); if (r.style !== "either") funnel.push({ label: r.style === "coop" ? "Cooperative" : "Competitive (community-tagged)", count: s3.filter(Boolean).length });
  if (r.players > 4 && r.where === "local") funnel.push({ label: `Room for ${r.players} (excludes games tagged 4 Player Local)`, count: F.filter((f, i) => s3[i] && !f.cap4Local).length });
  if (r.age && r.age !== "any" && hasRatings) {
    const s4 = F.map((_, i) => s3[i] && ratingState(m.games[i], r.age, true) === "ok");
    funnel.push({ label: `Rated ${AGE_LABEL[r.age]} or lower (ESRB, recorded)`, count: s4.filter(Boolean).length });
    notes.push("Ratings are ESRB statements recorded in Wikidata (community-maintained). They are guidance only, and games with no recorded rating are left out. Check the rating before you play.");
  }
  if (r.age && r.age !== "any" && !hasRatings) {
    notes.push("Age and content ratings aren't in the source data, so no game can be confirmed for that requirement. Nothing is guessed from genre or artwork.");
    funnel.push({ label: `Rated ${r.age === "E" ? "Everyone" : r.age === "E10" ? "10+" : "Teen"} (verified)`, count: 0 });
    return { ...empty(), funnel, relaxations: [{ id: "age", label: "Ignore age (I'll check ratings myself)", would_match: s3.filter(Boolean).length }] };
  }
  if (r.players > 4 && r.where === "local") notes.push("For more than 4 people in one room, games tagged '4 Player Local' are excluded. Player limits are otherwise not in the source.");
  if (r.style === "competitive") notes.push("Competitive isn't a listed field. Matches rely on community tags (PvP, Competitive, Team-Based) and are never shown as confirmed.");
  const cands: { i: number; tier: "confirmed" | "partial"; f: Facts }[] = [];
  F.forEach((f, i) => { if (!alive(i)) return; const c = classify(f, m.games[i], r, allow, hasRatings); if (c.tier) cands.push({ i, tier: c.tier, f }); else if (c.reason) excluded[c.reason] = (excluded[c.reason] ?? 0) + 1; });
  // relaxations are only offered when they would actually produce matches
  const relax: GroupResponse["relaxations"] = []; const count = (rw: boolean, rs: boolean, ac: boolean, ra = false) => F.filter((f, i) => alive(i) && classify(f, m.games[i], r, ac, hasRatings, rw, rs, ra).tier).length;
  if (r.where !== "either") { const c = count(true, false, allow); if (c > cands.length) relax.push({ id: "where", label: "Allow same-room or online", would_match: c }); }
  if (r.style !== "either") { const c = count(false, true, allow); if (c > cands.length) relax.push({ id: "style", label: "Allow co-op or competitive", would_match: c }); }
  if (hasRatings && r.age && r.age !== "any") { const c = count(false, false, allow, true); if (c > cands.length) relax.push({ id: "age", label: "Ignore age (I'll check ratings myself)", would_match: c }); }
  if (!allow) { const c = count(false, false, true); if (c > cands.length) relax.push({ id: "community", label: "Include community-tagged games", would_match: c }); }
  // group ranking: per-person content fit, blended mean + min (one badly-fitting person is not sacrificed)
  const people = (r.participants ?? []).map((p) => ({ tags: p.tags, v: tagVec(rec, p.tags) })).filter((p) => p.v.length);
  const ids = cands.map((c) => c.i); const mask = new Array<boolean>(n).fill(false); ids.forEach((i) => (mask[i] = true));
  const agg = new Float64Array(n), minFit = new Float64Array(n);
  if (people.length) for (const i of ids) { const fits = people.map((p) => dot(m.vecs[i], p.v)); agg[i] = 0.5 * (fits.reduce((a, b) => a + b, 0) / fits.length) + 0.5 * Math.min(...fits); minFit[i] = Math.min(...fits); }
  const sA = people.length ? rankPct(agg, mask) : null, sP = rankPct(m.pop, mask);
  const score = new Float64Array(n); ids.forEach((i) => (score[i] = sA ? 0.8 * sA[i] + 0.2 * sP[i] : sP[i]));
  const build = (tier: "confirmed" | "partial") => {
    const pool = cands.filter((c) => c.tier === tier).map((c) => c.i).sort((a, b) => score[b] - score[a] || a - b); const chosen: number[] = [];
    while (pool.length && chosen.length < limit) {
      let best = pool[0], bv = -Infinity;
      for (const i of pool) { const mx = chosen.length ? Math.max(...chosen.map((j) => rec.similarity(i, j))) : 0; const v = chosen.length ? lam * score[i] - (1 - lam) * mx : score[i]; if (v > bv + 1e-12) { bv = v; best = i; } }
      chosen.push(best); pool.splice(pool.indexOf(best), 1);
    }
    return chosen.map((i, k): GroupResult => ({ game_id: m.games[i].id, title: m.games[i].title, rank: k + 1, tier, score: score[i], evidence: evidence(F[i], m.games[i], r, phrase, hasRatings), min_fit: people.length ? minFit[i] : null,
      match: people.map((p, pi) => ({ person: pi + 1, tags: p.tags.filter((t) => m.games[i].tags.concat(m.games[i].genres).some((x) => x.toLowerCase() === t.toLowerCase())) })) }));
  };
  return { confirmed: build("confirmed"), partial: build("partial"), funnel, totals: { confirmed: cands.filter((c) => c.tier === "confirmed").length, partial: cands.filter((c) => c.tier === "partial").length }, excluded, notes, relaxations: relax };
}
