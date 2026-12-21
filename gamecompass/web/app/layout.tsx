import { Toaster } from "@/components/Actions";
import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "GameCompass: find your next favorite game", description: "Independent portfolio prototype exploring explainable game discovery. Not affiliated with Amazon or Luna." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (<html lang="en"><body>{children}<Toaster /><p className="border-t border-line px-6 py-5 text-center text-xs text-muted" data-testid="disclosure"><b>Disclosure.</b> Independent prototype built with generative AI under my direction. This is not an Amazon Luna product or a live cloud-gaming service. Offline recommendation results do not establish online customer or business impact.</p></body></html>);
}
