import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { Recommender } from "../lib/recommend/engine";

const model = JSON.parse(readFileSync("public/data-public/model.json", "utf8"));
const rec = new Recommender(model);
const has = (id: string, tag: string) => { const g = model.games[rec.index(id)!]; return [...g.tags, ...g.genres].some((t: string) => t.toLowerCase().replace(/[^\p{L}\p{N}_]+/gu, "_") === tag); };

describe("intent_strict", () => {
  it("returns only games that carry a requested tag", () => {
    const out = rec.recommend({ intent_tags: ["racing_video_game"], intent_strict: true, limit: 10 });
    expect(out.length).toBeGreaterThan(0);
    expect(out.every((o) => has(o.game_id, "racing_video_game"))).toBe(true);
  });
  it("is off by default, so existing behaviour and the Python parity are unchanged", () => {
    const out = rec.recommend({ intent_tags: ["racing_video_game"], limit: 10 });
    expect(out.every((o) => has(o.game_id, "racing_video_game"))).toBe(false);
  });
});
