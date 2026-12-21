export type GraphicSize = "square" | "landscape";
export const GRAPHIC_DIMS: Record<GraphicSize, [number, number]> = { square: [1080, 1080], landscape: [1200, 675] };

export interface GraphicInput {
  category: string; stamp: string; headline: string; summary: string; bigValue: string; bigLabel: string;
  home: string; away: string; homeScore: number; awayScore: number; synthetic: boolean; series: number[]; gameLabel: string;
}

const FONT = '"Outfit Variable", system-ui, sans-serif';
const C = { bg: "#0d1238", panel: "#121947", mint: "#6df2c9", text: "#f4f5ff", dim: "#c0c6ee", home: "#f0b429", away: "#4cc2d9", warn: "#ff8a5c" };

function wrap(ctx: CanvasRenderingContext2D, text: string, maxW: number, maxLines: number): string[] {
  const words = text.split(/\s+/); const out: string[] = []; let line = "";
  for (const w of words) {
    const t = line ? `${line} ${w}` : w;
    if (ctx.measureText(t).width > maxW && line) { out.push(line); line = w; } else line = t;
  }
  if (line) out.push(line);
  if (out.length > maxLines) { out.length = maxLines; out[maxLines - 1] = out[maxLines - 1].replace(/\s*\S*$/, "") + "…"; }
  return out;
}

/** Draws the story graphic. Everything shown comes from the verified story; nothing is generated here. */
export async function drawStoryGraphic(canvas: HTMLCanvasElement, g: GraphicInput, size: GraphicSize) {
  if (typeof document !== "undefined" && document.fonts) { try { await Promise.all([document.fonts.load(`300 40px ${FONT}`), document.fonts.load(`500 40px ${FONT}`), document.fonts.load(`600 40px ${FONT}`)]); } catch { /* fall back to system font */ } }
  const [W, H] = GRAPHIC_DIMS[size]; canvas.width = W; canvas.height = H;
  const ctx = canvas.getContext("2d")!; const sq = size === "square"; const pad = sq ? 72 : 64;
  ctx.fillStyle = C.bg; ctx.fillRect(0, 0, W, H);
  // Bar motif, restrained
  ctx.fillStyle = "rgba(109,242,201,0.10)"; for (let i = 0; i < 22; i++) { const bh = (0.25 + ((i * 37) % 10) / 14) * H * 0.5; ctx.fillRect(W - pad - i * 26, H - bh, 12, bh); }

  let top = pad;
  if (g.synthetic) {
    ctx.fillStyle = C.warn; ctx.fillRect(0, 0, W, sq ? 56 : 48);
    ctx.fillStyle = "#0d1238"; ctx.font = `600 ${sq ? 24 : 21}px ${FONT}`; ctx.textBaseline = "middle";
    const banner = "SYNTHETIC DEMO GAME · FICTIONAL TEAMS AND PLAYERS · NOT REAL BASKETBALL DATA";
    for (let fs = sq ? 24 : 21; fs > 12 && ctx.measureText(banner).width > W - pad * 2; fs--) ctx.font = `600 ${fs}px ${FONT}`;
    ctx.fillText(banner, pad, sq ? 28 : 24);
    top = (sq ? 56 : 48) + (sq ? 44 : 34);
  }
  ctx.textBaseline = "alphabetic"; ctx.fillStyle = C.mint; ctx.font = `500 ${sq ? 28 : 24}px ${FONT}`;
  ctx.fillText(`${g.category.toUpperCase()}  ·  ${g.stamp}`, pad, top + 24);

  // Big statistic
  const bigY = top + (sq ? 230 : 190);
  ctx.fillStyle = C.mint; ctx.font = `300 ${sq ? 220 : 170}px ${FONT}`; ctx.fillText(g.bigValue, pad - 6, bigY);
  ctx.fillStyle = C.dim; ctx.font = `400 ${sq ? 32 : 26}px ${FONT}`; ctx.fillText(g.bigLabel, pad, bigY + (sq ? 52 : 42));

  // Headline and summary
  let y = bigY + (sq ? 130 : 100);
  ctx.fillStyle = C.text; ctx.font = `500 ${sq ? 54 : 40}px ${FONT}`;
  for (const l of wrap(ctx, g.headline, W - pad * 2, 2)) { ctx.fillText(l, pad, y); y += sq ? 64 : 48; }
  ctx.fillStyle = C.dim; ctx.font = `400 ${sq ? 30 : 24}px ${FONT}`; y += 6;
  for (const l of wrap(ctx, g.summary, W - pad * 2 - (sq ? 0 : 280), sq ? 3 : 2)) { ctx.fillText(l, pad, y); y += sq ? 42 : 33; }

  // Score progression
  const cw = sq ? W - pad * 2 : 260, ch = sq ? 120 : 110, cx = sq ? pad : W - pad - cw, cy = sq ? H - pad - 130 - ch : H - pad - 70 - ch;
  if (g.series.length > 1) {
    const m = Math.max(10, ...g.series.map(Math.abs)); const px = (i: number) => cx + (i / (g.series.length - 1)) * cw; const py = (v: number) => cy + ch / 2 - (v / m) * (ch / 2);
    ctx.strokeStyle = "rgba(192,198,238,0.35)"; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(cx, cy + ch / 2); ctx.lineTo(cx + cw, cy + ch / 2); ctx.stroke();
    ctx.strokeStyle = C.text; ctx.lineWidth = 3; ctx.beginPath(); g.series.forEach((v, i) => (i ? ctx.lineTo(px(i), py(v)) : ctx.moveTo(px(i), py(v)))); ctx.stroke();
    ctx.fillStyle = C.mint; ctx.beginPath(); ctx.arc(px(g.series.length - 1), py(g.series[g.series.length - 1]), 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = C.dim; ctx.font = `400 ${sq ? 20 : 17}px ${FONT}`; ctx.fillText(`Score margin (${g.home} minus ${g.away}) through ${g.stamp}`, cx, cy - 10);
  }

  // Footer: teams, score at the moment, attribution
  const fy = H - pad + 6;
  ctx.font = `500 ${sq ? 34 : 28}px ${FONT}`; ctx.fillStyle = C.away; ctx.fillText(`${g.away} ${g.awayScore}`, pad, fy);
  const aw = ctx.measureText(`${g.away} ${g.awayScore}`).width; ctx.fillStyle = C.dim; ctx.fillText("  –  ", pad + aw, fy);
  const dw = ctx.measureText("  –  ").width; ctx.fillStyle = C.home; ctx.fillText(`${g.home} ${g.homeScore}`, pad + aw + dw, fy);
  ctx.fillStyle = C.mint; ctx.font = `600 ${sq ? 34 : 28}px ${FONT}`; ctx.textAlign = "right"; ctx.fillText("CourtIQ", W - pad, fy); ctx.textAlign = "left";
  ctx.fillStyle = C.dim; ctx.font = `400 ${sq ? 20 : 17}px ${FONT}`; ctx.fillText(`${g.gameLabel}${g.synthetic ? " · synthetic" : " · local evaluation, not for publication"}`, pad, fy - (sq ? 48 : 40));
}

export function downloadCanvas(canvas: HTMLCanvasElement, filename: string) {
  canvas.toBlob((b) => { if (!b) return; const a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = filename; document.body.appendChild(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); }, "image/png");
}
