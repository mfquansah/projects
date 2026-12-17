import { Disclaimer, MemberSwitcher, PageTitle, resolveMember, Shell } from "@/components/Shell";
import { Banner, Card } from "@/components/ui";
import Link from "next/link";

export default async function Page({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const sp = await searchParams;
  const member = resolveMember(sp.m);
  const q = typeof sp.q === "string" ? sp.q : undefined;
  const starters = ["Why did my subscription go up, and what should I do?", "Which of my benefits am I not using?", "Help me prepare for my trip"];
  return (
    <Shell active="assistant" member={member.slug}>
      <MemberSwitcher current={member.slug} path="/assistant" />
      <PageTitle>Assistant</PageTitle>
      {q && (
        <div className="mt-3 ml-10 rounded-3xl rounded-br-lg bg-navy px-5 py-3.5 text-[15px] leading-snug text-white">{q}</div>
      )}
      <div className="mt-3"><Banner>The agent is the next piece to be built. Until then, the Home screen shows what its tools already detect.</Banner></div>
      <Card className="mt-3">
        <h2 className="text-lg font-semibold">Try asking</h2>
        <ul className="mt-2 divide-y divide-line">
          {starters.map((s) => (
            <li key={s}><Link href={{ pathname: "/assistant", query: { m: member.slug, q: s } }} className="block py-3 text-sm font-medium text-blue">{s}</Link></li>
          ))}
        </ul>
      </Card>
      <div aria-disabled className="mt-4 flex items-center justify-between rounded-full bg-white py-2 pl-5 pr-2 text-[15px] text-muted ring-1 ring-line">
        Ask about your membership
        <span className="grid size-10 place-items-center rounded-full bg-blue/40 text-white">↑</span>
      </div>
      <Disclaimer />
    </Shell>
  );
}
