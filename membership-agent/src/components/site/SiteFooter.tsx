import Link from "next/link";
import { LaunchLink } from "./LaunchLink";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-10 gap-y-3 px-5 py-8 text-[12.5px] text-muted md:px-10">
        <p className="max-w-[72ch]">
          Meridian is an independent product exploration developed by{" "}
          <a href="https://michaelquansah.com" target="_blank" rel="noopener noreferrer" className="site-link">Michael Quansah</a>. It uses synthetic customer data, fictional membership benefits and simulated financial actions. It is not affiliated with American Express or any other financial institution.
        </p>
        <nav aria-label="Footer" className="flex gap-5">
          <Link href="/case-study" className="hover:text-ink">Case study</Link>
          <Link href="/lab" className="hover:text-ink">Evaluation Lab</Link>
          <LaunchLink className="hover:text-ink">Launch App</LaunchLink>
        </nav>
      </div>
    </footer>
  );
}
