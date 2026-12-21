"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";

export const LINKS = [
  { href: "/workbench/", label: "Compare" }, { href: "/lab/", label: "Evaluation Lab" }, { href: "/requests/", label: "Requests" },
  { href: "/backlog/", label: "Backlog" }, { href: "/decision/", label: "Decision guide" },
];
export default function Nav() {
  const path = usePathname();
  const item = (href: string, label: string) => {
    const on = path === href || path === href.replace(/\/$/, "");
    return (
      <Link key={href} href={href} aria-current={on ? "page" : undefined}
        className={`block rounded px-3 py-2 text-[15px] ${on ? "border-l-[3px] border-ink bg-surface font-medium text-ink" : "border-l-[3px] border-transparent text-text hover:bg-sunken"}`}>
        {label}
      </Link>
    );
  };
  return (
    <nav aria-label="Explore AgentBench" className="space-y-1">
      <div className="label px-3 pb-1">Explore AgentBench</div>
      {LINKS.map((l) => item(l.href, l.label))}
      <div className="label mt-5 px-3 pb-1">About the project</div>
      {item("/", "Overview")}{item("/case-study/", "Product Case Study")}{item("/methodology/", "Methodology")}{item("/about/", "About Me")}
    </nav>
  );
}
