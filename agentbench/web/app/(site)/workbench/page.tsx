import Link from "next/link";
import { Wrap } from "@/components/Chrome";
export const metadata = { title: "Compare tools · AgentBench", robots: { index: false } };
export default function Page() {
  return (<Wrap><meta httpEquiv="refresh" content="0; url=/compare/" /><p className="text-[15px]">This page moved to <Link className="text-blue underline" href="/compare/">Compare tools</Link>.</p></Wrap>);
}
