import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { Recommender } from "../lib/recommend/engine";
import { existsSync } from "fs";
// public (committed, Wikidata) always; private Steam export only when present locally
const sets = [["public", "public/data-public"], ["steam-private", "public/data"]].filter(([, d]) => existsSync(`${d}/model.json`));
describe.each(sets)("TS engine matches Python engine (%s)", (_n, dir) => {
  const model = JSON.parse(readFileSync(`${dir}/model.json`, "utf8")); const golden = JSON.parse(readFileSync(`${dir}/golden.json`, "utf8"));
  const rec = new Recommender(model);
  it("model versions agree", () => expect(golden.model_version).toBe(model.model_version));
  golden.cases.forEach((c: any, k: number) => it(`case ${k}`, () => {
    const out = rec.recommend({ ...c.request, limit: 10 });
    expect(out.map((o) => o.game_id)).toEqual(c.expected.map((e: any) => e.id));
    expect(out.map((o) => o.mode)).toEqual(c.expected.map((e: any) => e.mode));
    expect(out.map((o) => o.reasons.map((r) => r.code))).toEqual(c.expected.map((e: any) => e.reasons));
  }));
});
