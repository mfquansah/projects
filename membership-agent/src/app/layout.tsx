import type { Metadata, Viewport } from "next";
import { Suspense } from "react";
import "./globals.css";

export const metadata: Metadata = {
  title: "Meridian Membership Assistant (concept)",
  description: "Illustrative concept prototype of a proactive, agentic card-membership experience. Synthetic data only.",
};

export const viewport: Viewport = { width: "device-width", initialScale: 1 };

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full">
        <Suspense fallback={<div className="mx-auto min-h-dvh max-w-md bg-bg" aria-busy="true" />}>{children}</Suspense>
      </body>
    </html>
  );
}
