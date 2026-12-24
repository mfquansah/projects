import Link from "next/link";
import { Wrap } from "@/components/Chrome";
export const metadata = { title: "Find a tool · AgentBench", robots: { index: false } };
export default function Page() {
  return (<Wrap><meta httpEquiv="refresh" content="0; url=/find/" /><p className="text-[15px]">This page moved to <Link className="text-blue underline" href="/find/">Find a tool</Link>.</p></Wrap>);
}
