"use client";

import Link from "next/link";
import { usePathname, useSearchParams } from "next/navigation";
import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { Chat } from "./Chat";
import { resolveMember, type Tab } from "./Shell";
import { useIsDesktop } from "./useDesktop";
import { PhoneNotice } from "./PhoneNotice";

// Filled glyphs, 24x24.
const ICONS: Record<Tab, string> = {
  home: "M12 2.5 2.5 11h2.7V21h5.6v-6h2.4v6h5.6V11h2.7z",
  assistant: "M12 2c.6 4.9 2.1 7.4 4.3 8.7 1.4.8 3.2 1.1 5.7 1.3-4.9.6-7.4 2.1-8.7 4.3-.8 1.4-1.1 3.2-1.3 5.7-.6-4.9-2.1-7.4-4.3-8.7C5.3 12.5 3.5 12.2 2 12c4.9-.6 7.4-2.1 8.7-4.3C11.5 6.3 11.8 4.5 12 2z",
  activity: "M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20zm-1.6 14.4-3.8-3.8 1.4-1.4 2.4 2.4 5.2-5.2 1.4 1.4z",
};

const TABS: { id: Tab; label: string; href: string }[] = [
  { id: "home", label: "Home", href: "/app" },
  { id: "assistant", label: "Assistant", href: "/app/assistant" },
  { id: "activity", label: "Activity", href: "/app/activity" },
];

const AboutIcon = () => (
  <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>
);

/**
 * The frame around every /app screen. Phones: one screen at a time with a floating bottom bar (the original design).
 * Desktop (1024px and up): a slim left rail, the screen in the middle, and the assistant docked on the right.
 * The assistant lives here, not in each page, so its conversation survives moving between Home and Activity.
 */
export function AppShell({ children }: { children: ReactNode }) {
  const sp = useSearchParams();
  const path = usePathname();
  const member = resolveMember(sp.get("m") ?? undefined).slug;
  const q = sp.get("q")?.slice(0, 300) || undefined;
  const active: Tab = path.startsWith("/app/assistant") ? "assistant" : path.startsWith("/app/activity") ? "activity" : "home";
  const desktop = useIsDesktop();

  // Remember the member so the site's "Launch App" returns here as the same member.
  useEffect(() => { try { sessionStorage.setItem("meridian:member", member); } catch { /* storage may be blocked */ } }, [member]);

  return (
    <div className="screen min-h-dvh lg:grid lg:grid-cols-[176px_minmax(0,1fr)_minmax(400px,0.85fr)]">
      {/* Desktop rail */}
      <aside className="hidden flex-col gap-1 border-r border-ink/[0.07] px-4 py-6 lg:sticky lg:top-0 lg:flex lg:h-dvh">
        <Link href={{ pathname: "/app", query: { m: member } }} className="mb-6 px-3 font-display text-[13px] font-bold tracking-[0.2em]">MERIDIAN</Link>
        {TABS.filter((t) => t.id !== "assistant").map((t) => (
          <Link key={t.id} href={{ pathname: t.href, query: { m: member } }} aria-current={active === t.id ? "page" : undefined}
            className={`flex items-center gap-2.5 rounded-md px-3 py-2.5 text-[14px] font-semibold ${active === t.id ? "bg-blue-soft text-blue" : "text-ink hover:bg-white/70"}`}>
            <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d={ICONS[t.id]} /></svg>{t.label}
          </Link>
        ))}
        <Link href="/" target="_top" className="mt-auto flex items-center gap-2.5 rounded-md px-3 py-2.5 text-[13px] font-medium text-muted hover:text-ink">
          <span className="scale-75"><AboutIcon /></span>About this project
        </Link>
      </aside>

      {/* The current screen */}
      <div className="relative mx-auto min-h-dvh w-full max-w-md shadow-xl lg:max-w-none lg:shadow-none">
        <div className="px-4 pb-32 pt-5 lg:mx-auto lg:max-w-[680px] lg:px-8 lg:pb-12 lg:pt-6"><PhoneNotice />{children}</div>
      </div>

      {/* Desktop assistant dock. Chat mounts only where it is visible, so the starting question is never sent twice. */}
      <aside className="hidden border-l border-ink/[0.07] bg-white/60 lg:sticky lg:top-0 lg:flex lg:h-dvh lg:flex-col" aria-label="Assistant">
        <div className="flex min-h-0 flex-1 flex-col px-6 py-6">
          <p className="eyebrow mb-3">Assistant</p>
          {desktop && <Chat key={member} member={member} initialQuestion={q} dock />}
        </div>
      </aside>

      {/* Phone bottom bar */}
      <nav aria-label="Primary" className="fixed bottom-4 left-1/2 z-10 w-[calc(100%-2rem)] max-w-[22.5rem] -translate-x-1/2 rounded-xl bg-white p-1.5 shadow-[0_6px_24px_rgba(15,26,43,0.14)] lg:hidden">
        <ul className="flex">
          {TABS.map((t) => {
            const on = active === t.id;
            return (
              <li key={t.id} className="flex-1">
                <Link href={{ pathname: t.href, query: { m: member } }} aria-current={on ? "page" : undefined}
                  className={`flex flex-col items-center gap-0.5 rounded-md py-2 text-[11px] font-semibold ${on ? "bg-blue-soft text-blue" : "text-ink"}`}>
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d={ICONS[t.id]} /></svg>
                  {t.label}
                </Link>
              </li>
            );
          })}
          <li className="flex-1">
            {/* Leaves the app for the project site. target=_top so it also works inside the site's phone preview. */}
            <Link href="/" target="_top" className="flex flex-col items-center gap-0.5 rounded-md py-2 text-[11px] font-semibold text-ink"><AboutIcon />About</Link>
          </li>
        </ul>
      </nav>
    </div>
  );
}

/** The /app/assistant screen. Phones only: on desktop the assistant is the right-hand dock, so go back to /app. */
export function AssistantScreen({ member, q }: { member: string; q?: string }) {
  const desktop = useIsDesktop();
  const router = useRouter();
  useEffect(() => {
    if (desktop) router.replace(`/app?m=${member}${q ? `&q=${encodeURIComponent(q)}` : ""}`);
  }, [desktop, member, q, router]);
  if (desktop !== false) return null;
  // key resets the conversation when the demo member or starting question changes
  return <Chat key={`${member}:${q ?? ""}`} member={member} initialQuestion={q} />;
}

/** Sends the member to the assistant: its own screen on phones, the docked panel on desktop. */
export function InvestigateLink({ member, q, className, children }: { member: string; q: string; className?: string; children: ReactNode }) {
  const desktop = useIsDesktop();
  return <Link href={{ pathname: desktop ? "/app" : "/app/assistant", query: { m: member, q } }} className={className}>{children}</Link>;
}
