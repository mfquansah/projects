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
  it("empty text yields nothing", () => expect(parseIntent("  ", vocab).tags).toEqual([]));
});
