import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "CourtIQ · See the story inside the game",
  description: "Independent portfolio prototype: basketball events turned into evidence-backed stories. Historical replay, not a live service.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en"><body>
      {children}
      <footer className="mx-auto max-w-[1280px] px-4 py-8 text-xs text-paper-faint border-t border-ink-800 mt-10">
        An independent portfolio prototype, built with generative AI under my direction. Historical replay is not a live service. Data sources and permitted use are documented.
        This project is not affiliated with Genius Sports or the NBA.
      </footer>
    </body></html>
  );
}
