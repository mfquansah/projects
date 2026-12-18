/** A deliberately small markdown reader for assistant replies: paragraphs, bullet and numbered lists, **bold**. Nothing is ever treated as HTML. */
export type MdBlock = { type: "p"; lines: string[] } | { type: "ul" | "ol"; items: string[] };

const BULLET = /^\s*[-*•]\s+(.*)$/;
const NUMBER = /^\s*\d+[.)]\s+(.*)$/;

export function parseBlocks(text: string): MdBlock[] {
  const blocks: MdBlock[] = [];
  for (const raw of text.replace(/\r\n/g, "\n").split("\n")) {
    const line = raw.trimEnd();
    if (!line.trim()) { blocks.push({ type: "p", lines: [] }); continue; } // blank line ends the current block
    const b = line.match(BULLET), n = line.match(NUMBER);
    const kind = b ? "ul" : n ? "ol" : "p";
    const last = blocks[blocks.length - 1];
    if (kind === "p") {
      if (last?.type === "p" && last.lines.length) last.lines.push(line);
      else if (last?.type === "p") last.lines.push(line);
      else blocks.push({ type: "p", lines: [line] });
    } else {
      const item = (b ?? n)![1];
      if (last?.type === kind) last.items.push(item);
      else blocks.push({ type: kind, items: [item] });
    }
  }
  return blocks.filter((b) => (b.type === "p" ? b.lines.length > 0 : true));
}

export function splitBold(text: string): { bold: boolean; text: string }[] {
  return text.split(/(\*\*[^*]+\*\*)/g).filter(Boolean).map((t) => (t.startsWith("**") && t.endsWith("**") && t.length > 4 ? { bold: true, text: t.slice(2, -2) } : { bold: false, text: t }));
}
