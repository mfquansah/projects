"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const LINKS = [
  { href: "/workbench/", label: "Overview" }, { href: "/lab/", label: "Evaluation Lab" }, { href: "/requests/", label: "Requests" },
  { href: "/backlog/", label: "Backlog" }, { href: "/decision/", label: "Decision guide" },
];
export default function Nav() {
  const path = usePathname();
  const item = (href: string, label: string, ext = false) => {
    const on = path === href || path === href.replace(/\/$/, "");
    return (
      <Link key={href} href={href} aria-current={on ? "page" : undefined}
        className={`block rounded px-3 py-2 text-[15px] ${on ? "border-l-[3px] border-ink bg-surface font-medium text-ink" : "border-l-[3px] border-transparent text-text hover:bg-sunken"}`}>
        {label}{ext ? <span aria-hidden> ↗</span> : null}
      </Link>
    );
  };
  return (
    <nav aria-label="Workbench" className="space-y-1">
      <div className="label px-3 pb-1">Workbench</div>
      {LINKS.map((l) => item(l.href, l.label))}
      <div className="label mt-5 px-3 pb-1">Public case study</div>
      {item("/methodology/", "Methodology")}
    </nav>
  );
}
