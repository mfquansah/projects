import Link from "next/link";

export function SiteFooter() {
  return (
    <footer className="mt-16 border-t border-line">
      <div className="mx-auto flex max-w-6xl flex-wrap justify-between gap-x-10 gap-y-3 px-5 py-8 text-[12.5px] text-muted md:px-10">
        <p>
          Created by{" "}
          <a href="https://michaelquansah.com" target="_blank" rel="noopener noreferrer" className="site-link">Michael Quansah</a>
        </p>
        <p className="max-w-[64ch]">
          An independent exploration using synthetic data. Meridian is a fictional brand and is not affiliated with any card issuer. All actions in the app are simulated.
        </p>
        <nav aria-label="Footer" className="flex gap-5">
          <Link href="/case-study" className="hover:text-ink">Case study</Link>
          <Link href="/lab" className="hover:text-ink">Evaluation Lab</Link>
          <Link href="/app" className="hover:text-ink">Launch App</Link>
        </nav>
      </div>
    </footer>
  );
}
