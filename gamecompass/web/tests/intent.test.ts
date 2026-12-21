import { describe, it, expect } from "vitest";
import { parseIntent } from "../lib/intent";
const vocab = new Set(["t:relaxing", "t:casual", "t:puzzle", "g:casual"]);
describe("intent parser (deterministic, not an LLM)", () => {
  it("maps mood and multiplayer words to tags and verified-spec filters", () => {
    const i = parseIntent("something relaxing to play with friends", vocab);
    expect(i.tags).toEqual(["relaxing"]); expect(i.anySpecs).toContain("Co-op");
  });
  it("does not use time and says so", () => expect(parseIntent("a quick 20 minute puzzle game", vocab).notes.join(" ")).toMatch(/Session length/));
  it("refuses to infer child suitability", () => expect(parseIntent("a game for my kids", vocab).notes.join(" ")).toMatch(/can't confirm/));
  it("drops tags absent from the catalog and reports it", () => { const i = parseIntent("horror", vocab); expect(i.tags).toEqual([]); expect(i.notes.join(" ")).toMatch(/isn't a tag|couldn't map/); });
  it("reads \"role-playing\" as RPG", () => expect(parseIntent("a role-playing game", new Set(["g:role_playing_video_game"])).matched).toContain("RPG"));
  it("empty text yields nothing", () => expect(parseIntent("  ", vocab).tags).toEqual([]));
  it("uses labelled genre proxies only when the mood tag is absent from the catalog", () => {
    const v = new Set(["g:casual_game", "g:puzzle_video_game"]);
    const i = parseIntent("something relaxing", v);
    expect(i.tags).toEqual(["casual_game", "puzzle_video_game"]); expect(i.matched).toEqual(["relaxing"]); expect(i.notes.join(" ")).toMatch(/guess/);
    const real = parseIntent("something relaxing", new Set(["t:relaxing", "g:casual_game"])); expect(real.tags).toEqual(["relaxing"]); expect(real.notes.join(" ")).not.toMatch(/guess/);
  });
  it("still ignores a mood with no tag and no usable proxy", () => { const i = parseIntent("relaxing", new Set(["t:puzzle"])); expect(i.tags).toEqual([]); expect(i.notes.join(" ")).toMatch(/isn't a tag/); });
});
