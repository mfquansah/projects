import Shell from "@/components/Shell";
import { loadEvidence } from "@/lib/data";
export default function Layout({ children }: { children: React.ReactNode }) { return <Shell ev={loadEvidence()}>{children}</Shell>; }
