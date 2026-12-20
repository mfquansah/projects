import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = { title: "AgentBench — choose an AI coding agent with evidence", description: "An independent prototype for evaluating enterprise coding agents with reproducible, independently graded evidence." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body><a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:p-2">Skip to content</a>{children}</body></html>);
}
