"use client";

import { useEffect, useState } from "react";
import { QrCode } from "./site/QrCode";

const KEY = "meridian:phone-notice-dismissed";

/** Shown only in the desktop layout. The app is designed for phones; this says so and offers a code to open it on one. */
export function PhoneNotice() {
  const [hidden, setHidden] = useState(true); // hidden until storage has been read, so it never flashes for someone who dismissed it
  useEffect(() => { try { setHidden(sessionStorage.getItem(KEY) === "1"); } catch { setHidden(false); } }, []);
  if (hidden) return null;
  return (
    <aside aria-label="Best on a phone" className="mb-5 hidden items-center gap-4 rounded-md border border-line bg-white p-3 pr-4 lg:flex">
      <QrCode size={64} />
      <div className="min-w-0 flex-1">
        <p className="text-[14px] font-semibold leading-snug">Meridian is optimised for phones</p>
        <p className="mt-0.5 text-[13px] leading-snug text-muted">You are viewing the desktop layout. For the best experience, scan this code to open the app on your mobile.</p>
      </div>
      <button type="button" onClick={() => { try { sessionStorage.setItem(KEY, "1"); } catch { /* ignore */ } setHidden(true); }}
        className="shrink-0 self-start rounded-md px-2 py-1 text-[13px] font-medium text-muted hover:bg-paper hover:text-ink" aria-label="Dismiss this note">Dismiss</button>
    </aside>
  );
}
