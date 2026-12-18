import Link from "next/link";
import type { ReactNode } from "react";

export const MEMBERS = [
  { id: "m_michael", slug: "michael", name: "Michael" },
  { id: "m_priya", slug: "priya", name: "Priya" },
  { id: "m_dana", slug: "dana", name: "Dana" },
] as const;

export type Tab = "home" | "assistant" | "activity";

export function resolveMember(slug?: string | string[]) {
  const s = Array.isArray(slug) ? slug[0] : slug;
  return MEMBERS.find((m) => m.slug === s) ?? MEMBERS[0];
}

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

export function Shell({ active, member, children }: { active: Tab; member: string; children: ReactNode }) {
  return (
    <div className="screen relative mx-auto min-h-dvh max-w-md shadow-xl">
      <div className="px-4 pb-32 pt-5">{children}</div>
      <nav aria-label="Primary" className="fixed bottom-4 left-1/2 z-10 w-[calc(100%-2rem)] max-w-[22.5rem] -translate-x-1/2 rounded-full bg-white p-1.5 shadow-[0_6px_24px_rgba(15,26,43,0.14)]">
        <ul className="flex">
          {TABS.map((t) => {
            const on = active === t.id;
            return (
              <li key={t.id} className="flex-1">
                <Link
                  href={{ pathname: t.href, query: { m: member } }}
                  aria-current={on ? "page" : undefined}
                  className={`flex flex-col items-center gap-0.5 rounded-full py-2 text-[11px] font-semibold ${on ? "bg-blue-soft text-blue" : "text-ink"}`}
                >
                  <svg width="24" height="24" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d={ICONS[t.id]} /></svg>
                  {t.label}
                </Link>
              </li>
            );
          })}
          <li className="flex-1">
            {/* Leaves the app for the project site. target=_top so it also works when the app is shown in the site's phone preview. */}
            <Link href="/" target="_top" className="flex flex-col items-center gap-0.5 rounded-full py-2 text-[11px] font-semibold text-ink">
              <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>
              About
            </Link>
          </li>
        </ul>
      </nav>
    </div>
  );
}

export function MemberSwitcher({ current, path }: { current: string; path: string }) {
  return (
    <div role="group" aria-label="Demo as" className="flex items-center gap-2">
      <span className="text-[11px] font-medium uppercase tracking-wide text-muted">Demo as</span>
      {MEMBERS.map((m) => (
        <Link
          key={m.id}
          href={{ pathname: path, query: { m: m.slug } }}
          aria-current={m.slug === current ? "true" : undefined}
          className={`rounded-full px-3 py-1 text-xs font-semibold ${m.slug === current ? "bg-navy text-white" : "bg-white text-muted"}`}
        >
          {m.name}
        </Link>
      ))}
    </div>
  );
}

export function Disclaimer() {
  return (
    <p className="mt-6 text-center text-[11px] leading-snug text-muted">
      Illustrative concept using synthetic members, transactions and benefits. Not affiliated with any card issuer.
    </p>
  );
}

export const PageTitle = ({ children }: { children: ReactNode }) => (
  <h1 className="mt-5 text-[28px] font-bold leading-tight tracking-tight">{children}</h1>
);
