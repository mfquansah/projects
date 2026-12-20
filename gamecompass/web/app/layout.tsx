import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "GameCompass: find your next favorite game", description: "Independent portfolio prototype exploring explainable game discovery. Not affiliated with Amazon or Luna." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body>{children}</body></html>);
}
