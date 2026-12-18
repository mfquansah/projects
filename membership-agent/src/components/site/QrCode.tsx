"use client";

import QRCode from "qrcode";
import { useMemo, useSyncExternalStore } from "react";

const noop = () => () => {};

/** Scan to open the app on a phone. Drawn locally as SVG from this page's own address, so nothing is sent to a third-party service. */
export function QrCode({ path = "/app", size = 112 }: { path?: string; size?: number }) {
  const origin = useSyncExternalStore(noop, () => window.location.origin, () => "");
  const cells = useMemo(() => {
    if (!origin) return null;
    const q = QRCode.create(origin + path, { errorCorrectionLevel: "M" });
    return { n: q.modules.size, d: q.modules.data as Uint8Array };
  }, [origin, path]);

  const quiet = 2;
  return (
    <div className="shrink-0 rounded-md border border-line bg-white p-2.5" style={{ width: size + 20, height: size + 20 }}>
      {cells && (
        <svg viewBox={`${-quiet} ${-quiet} ${cells.n + quiet * 2} ${cells.n + quiet * 2}`} width={size} height={size} role="img" aria-label="QR code that opens Meridian on your phone" shapeRendering="crispEdges">
          <path
            fill="#0e1726"
            d={Array.from(cells.d).map((v, i) => (v ? `M${i % cells.n} ${Math.floor(i / cells.n)}h1v1h-1z` : "")).join("")}
          />
        </svg>
      )}
    </div>
  );
}
