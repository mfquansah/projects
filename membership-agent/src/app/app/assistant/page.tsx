import { Chat } from "@/components/Chat";
import { Disclaimer, MemberSwitcher, PageTitle, resolveMember, Shell } from "@/components/Shell";

// Content depends on ?m= (the demo member), so it cannot be prerendered as an instant shell.
export const instant = false;

export default async function Page({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const sp = await searchParams;
  const member = resolveMember(sp.m);
  const q = typeof sp.q === "string" ? sp.q.slice(0, 300) : undefined;
  return (
    <Shell active="assistant" member={member.slug}>
      <MemberSwitcher current={member.slug} path="/app/assistant" />
      <PageTitle>Assistant</PageTitle>
      {/* key resets the conversation when the demo member or starting question changes */}
      <Chat key={`${member.slug}:${q ?? ""}`} member={member.slug} initialQuestion={q} />
      <Disclaimer />
    </Shell>
  );
}
