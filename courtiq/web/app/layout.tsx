import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "CourtIQ | See the story inside the game",
  description: "Independent portfolio prototype: basketball events turned into evidence-backed stories. Historical replay, not a live service.",
};
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en"><body>
      {children}
      <footer className="mx-auto max-w-[1280px] px-4 py-8 text-xs text-paper-faint border-t border-ink-800 mt-10">
        <p>I used generative AI throughout this project, from exploring ideas to implementation and testing. I directed the product vision, made the key decisions and reviewed what was produced.</p>
        <p className="mt-2">Independent portfolio project. Not affiliated with Genius Sports, the NBA or its teams. The public demo uses synthetic game data; historical-data testing and its limitations are documented separately. The replay is not a live service.</p>
      </footer>
    </body></html>
  );
}
