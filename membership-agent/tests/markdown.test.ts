import { describe, expect, it } from "vitest";
import { parseBlocks, splitBold } from "../src/lib/markdown";

describe("assistant markdown", () => {
  it("turns **bold** into bold runs and leaves other text alone", () => {
    expect(splitBold("**What happened:** it rose $10")).toEqual([{ bold: true, text: "What happened:" }, { bold: false, text: " it rose $10" }]);
    expect(splitBold("2 * 3 = 6 and ** alone")).toEqual([{ bold: false, text: "2 * 3 = 6 and ** alone" }]);
  });
  it("reads paragraphs and bullet lists, including a list right after a heading line", () => {
    const b = parseBlocks("**Options:**\n- **Cancel:** I can send a request.\n- **Keep it:** I can set a reminder.\n\nWhich would you like?");
    expect(b).toEqual([
      { type: "p", lines: ["**Options:**"] },
      { type: "ul", items: ["**Cancel:** I can send a request.", "**Keep it:** I can set a reminder."] },
      { type: "p", lines: ["Which would you like?"] },
    ]);
  });
  it("reads numbered lists and never treats text as HTML", () => {
    expect(parseBlocks("1. one\n2. two")).toEqual([{ type: "ol", items: ["one", "two"] }]);
    expect(parseBlocks("<script>alert(1)</script>")).toEqual([{ type: "p", lines: ["<script>alert(1)</script>"] }]);
  });
});
