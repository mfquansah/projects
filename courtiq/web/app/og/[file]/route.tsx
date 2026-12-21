import { ImageResponse } from "next/og";
import { loadDemo, shareables } from "@/lib/storyData";
import { CATEGORY_LABEL, fmtStamp } from "@/lib/replay";
import { bigStat, scoreAt } from "@/lib/stories";

// Static story cards for link previews. Served as /og/<story-id>.png so the file has a real image extension.
export const dynamic = "force-static";
export const dynamicParams = false;
export function generateStaticParams() { return shareables(loadDemo()).map((s) => ({ file: `${s.id}.png` })); }

export async function GET(_: Request, { params }: { params: Promise<{ file: string }> }) {
  const id = decodeURIComponent((await params).file).replace(/\.png$/, "");
  const g = loadDemo(); const hit = shareables(g).find((s) => s.id === id)!;
  const sn = hit.snap, big = bigStat(sn), sc = scoreAt({ home: g.game.home_abbr, away: g.game.away_abbr, synthetic: true, events: g.events, gameLabel: "" }, sn.as_of_sequence);
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", flexDirection: "column", justifyContent: "space-between", background: "#0d1238", color: "#f4f5ff", padding: 56 }}>
        <div style={{ display: "flex", justifyContent: "space-between", fontSize: 26, color: "#6df2c9" }}><span>COURTIQ · {CATEGORY_LABEL[sn.category].toUpperCase()}</span><span>{fmtStamp(sn.period, sn.clock_remaining_s)}</span></div>
        <div style={{ display: "flex", flexDirection: "column" }}>
          <div style={{ display: "flex", fontSize: 120, color: "#6df2c9" }}>{big.value}</div>
          <div style={{ display: "flex", fontSize: 28, color: "#c0c6ee" }}>{big.label}</div>
          <div style={{ display: "flex", fontSize: 54, marginTop: 24, lineHeight: 1.15 }}>{sn.copy!.headline}</div>
          <div style={{ display: "flex", fontSize: 28, marginTop: 16, color: "#c0c6ee" }}>{g.game.away_abbr} {sc.away}, {g.game.home_abbr} {sc.home}</div>
        </div>
        <div style={{ display: "flex", fontSize: 24, color: "#ff8a5c" }}>SYNTHETIC DEMO GAME · FICTIONAL TEAMS AND PLAYERS · NOT REAL BASKETBALL DATA</div>
      </div>
    ),
    { width: 1200, height: 630 },
  );
}
