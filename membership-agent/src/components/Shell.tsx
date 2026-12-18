import Link from "next/link";
import type { ReactNode } from "react";

export const MEMBERS = [
  { id: "m_michael", slug: "michael", name: "Michael" },
  { id: "m_priya", slug: "jamie", name: "Jamie" },
  { id: "m_dana", slug: "adjoa", name: "Adjoa" },
] as const;

export type Tab = "home" | "assistant" | "activity";

export function resolveMember(slug?: string | string[]) {
  const s = Array.isArray(slug) ? slug[0] : slug;
  // Old links used the first names priya and dana; they still open the same members.
  const want = s === "priya" ? "jamie" : s === "dana" ? "adjoa" : s;
  return MEMBERS.find((m) => m.slug === want) ?? MEMBERS[0];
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
          className={`rounded-md px-3 py-1 text-xs font-semibold ${m.slug === current ? "bg-navy text-white" : "bg-white text-muted"}`}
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
