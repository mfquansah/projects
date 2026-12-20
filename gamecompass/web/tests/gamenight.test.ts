import { describe, it, expect } from "vitest";
import { Recommender } from "../lib/recommend/engine";
import { gameNight } from "../lib/recommend/gamenight";
import type { Game, Model } from "../lib/recommend/types";
// CLEARLY SYNTHETIC fixture: 9 invented games with known play-mode facts.
const g = (id: string, specs: string[], tags: string[], oneHot: number): Game & { v: number } => ({ id, title: "G" + id, release: null, genres: [], tags, specs, url: null, developer: null, train_users: 10 + Number(id), v: oneHot } as any);
const G = [
  g("0", ["Local Co-op", "Co-op", "Multi-player"], ["puzzle"], 0),               // confirmed local coop
  g("1", ["Local Multi-Player", "Multi-player"], ["PvP", "funny"], 1),            // local, competitive by community tag only
  g("2", ["Online Co-op", "Co-op", "Multi-player"], ["puzzle"], 0),               // online coop
  g("3", [], ["Local Co-Op", "4 Player Local"], 2),                               // community-only local coop, cap 4
  g("4", ["Single-player"], ["Singleplayer"], 2),                                 // single player
  g("5", [], [], 1),                                                              // unknown everything
  g("6", ["Local Co-op", "Co-op", "Multi-player"], ["shooter"], 2),               // local coop, different taste
  g("7", ["Multi-player"], ["Competitive"], 1),                                   // multiplayer, competitive community tag
  g("8", ["Local Co-op", "Co-op"], ["puzzle", "funny"], 0),                       // local coop
];
const vocab = ["t:puzzle", "t:funny", "t:shooter"];
const model: Model = { model_version: "test", config: { weights: { content: .3, cf: .5, pop: .2 }, mmr_lambda: .8, cold_slots: 0, cold_threshold: 5, candidate_pool: 50, limit: 10 }, vocab,
  games: G.map(({ v, ...x }) => x as Game), vecs: G.map((x) => [[x.v, 1]]), pop: G.map((_, i) => Math.log1p(10 + i)), cf: { nbr: G.map(() => [-1]), sim: G.map(() => [0]), support: G.map(() => [0]) } };
const rec = new Recommender(model);
const ids = (xs: { game_id: string }[]) => xs.map((x) => x.game_id).sort();

describe("Game Night", () => {
  it("same-room co-op: only listed local+co-op games are confirmed; community-only is partial", () => {
    const r = gameNight(rec, { players: 4, where: "local", style: "coop" });
    expect(ids(r.confirmed)).toEqual(["0", "6", "8"]); expect(ids(r.partial)).toEqual(["3"]); expect(r.totals).toEqual({ confirmed: 3, partial: 1 });
    expect(gameNight(rec, { players: 4, where: "local", style: "coop", limit: 2 }).totals.confirmed).toBe(3);   // totals are not capped by the display limit
  });
  it("unknown metadata is never a match", () => { const r = gameNight(rec, { players: 2, where: "either", style: "either" }); expect([...r.confirmed, ...r.partial].map((x) => x.game_id)).not.toContain("5"); expect(ids([...r.confirmed, ...r.partial])).not.toContain("4"); });
  it("competitive is never 'confirmed' (no listed field)", () => { const r = gameNight(rec, { players: 2, where: "either", style: "competitive" }); expect(r.confirmed).toEqual([]); expect(ids(r.partial)).toEqual(["1", "7"]); });
  it("more than 4 locals excludes games tagged 4 Player Local", () => { const r = gameNight(rec, { players: 6, where: "local", style: "coop" }); expect(ids([...r.confirmed, ...r.partial])).not.toContain("3"); });
  it("age requirement abstains instead of guessing, and offers a relaxation", () => { const r = gameNight(rec, { players: 4, where: "local", style: "coop", age: "E" }); expect([...r.confirmed, ...r.partial]).toEqual([]); expect(r.notes.join(" ")).toMatch(/aren't in the source/); expect(r.relaxations[0].would_match).toBeGreaterThan(0); });
  it("hard constraints are not traded for taste", () => { const r = gameNight(rec, { players: 4, where: "online", style: "coop", participants: [{ tags: ["shooter"] }] }); expect(ids(r.confirmed)).toEqual(["2"]); });
  it("blends mean and minimum so one incompatible person lowers a game", () => {
    const r = gameNight(rec, { players: 4, where: "local", style: "coop", participants: [{ tags: ["puzzle"] }, { tags: ["shooter"] }] });
    expect(r.confirmed.every((x) => x.min_fit === 0 || x.min_fit === null)).toBe(true);      // no game satisfies both people: min is 0 for all
    const one = gameNight(rec, { players: 4, where: "local", style: "coop", participants: [{ tags: ["puzzle"] }] });
    expect(one.confirmed[0].game_id).toBe("8");                                             // puzzle co-op games rank above shooter
  });
  it("no-result path reports why and only offers relaxations that produce matches", () => {
    const r = gameNight(rec, { players: 4, where: "online", style: "competitive", allowCommunity: false });
    expect([...r.confirmed, ...r.partial]).toEqual([]); expect(r.relaxations.every((x) => x.would_match > 0)).toBe(true); expect(r.relaxations.map((x) => x.id)).toEqual(["style"]);        // community tags would add nothing here, so it is not offered
    const l = gameNight(rec, { players: 4, where: "local", style: "coop", allowCommunity: false });
    expect(ids(l.partial)).toEqual([]); expect(l.relaxations.map((x) => x.id)).toContain("community");
  });
  it("hidden games are excluded and funnel counts narrow monotonically", () => {
    const r = gameNight(rec, { players: 4, where: "local", style: "coop", hidden: ["0"] }); expect(ids(r.confirmed)).toEqual(["6", "8"]);
    const c = r.funnel.map((f) => f.count); for (let k = 1; k < c.length; k++) expect(c[k]).toBeLessThanOrEqual(c[k - 1]);
  });
});

describe("Game Night with recorded ESRB ratings (synthetic)", () => {
  const rated = (id: string, esrb?: string[]) => ({ ...(G.find((x) => x.id === id) as any), esrb });
  const m2: Model = { ...model, meta: { dataset: "wikidata", source_name: "x", popularity: "notability", has_collaborative: false, has_ratings: true, listing_noun: "Wikidata record", evidence_phrase: "recorded in Wikidata", banner: "", record_label: "" },
    games: [rated("0", ["E"]), rated("1"), rated("2", ["E10+"]), rated("3", ["T", "M"]), rated("4"), rated("5"), rated("6", ["M"]), rated("7"), rated("8", ["E"])].map(({ v, ...x }: any) => x as Game) };
  const rec2 = new Recommender(m2);
  it("age limit keeps only games whose recorded ratings all pass; unrated games are left out", () => {
    const r = gameNight(rec2, { players: 4, where: "either", style: "coop", age: "E10" });
    expect(ids([...r.confirmed, ...r.partial])).toEqual(["0", "2", "8"]);       // 6 is M, 3 has a conflicting T/M, 1/7 have no rating
  });
  it("conflicting recorded ratings are judged by the strictest", () => { const r = gameNight(rec2, { players: 4, where: "local", style: "coop", age: "T", allowCommunity: true }); expect(ids([...r.confirmed, ...r.partial])).not.toContain("3"); });
  it("rating requirement produces a rating funnel step and an 'ignore age' relaxation only when it helps", () => {
    const r = gameNight(rec2, { players: 4, where: "local", style: "coop", age: "E" });
    expect(r.funnel.some((f) => /Rated Everyone/.test(f.label))).toBe(true);
    expect(r.relaxations.map((x) => x.id)).toContain("age"); expect(r.relaxations.find((x) => x.id === "age")!.would_match).toBeGreaterThan([...r.confirmed, ...r.partial].length);
  });
  it("shows the recorded rating on cards, or says it is not recorded", () => {
    const r = gameNight(rec2, { players: 4, where: "either", style: "either" }); const all = [...r.confirmed, ...r.partial];
    expect(all.find((x) => x.game_id === "0")!.evidence.find((e) => e.label === "Content rating")!.detail).toMatch(/E \(ESRB\), recorded in Wikidata/);
    expect(all.find((x) => x.game_id === "7")!.evidence.find((e) => e.label === "Content rating")!.tier).toBe("none");
  });
});
