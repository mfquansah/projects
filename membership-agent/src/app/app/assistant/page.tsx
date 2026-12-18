import { AssistantScreen } from "@/components/AppShell";
import { Disclaimer, MemberSwitcher, PageTitle, resolveMember } from "@/components/Shell";

// Content depends on ?m= (the demo member), so it cannot be prerendered as an instant shell.
export const instant = false;

export default async function Page({ searchParams }: { searchParams: Promise<{ [k: string]: string | string[] | undefined }> }) {
  const sp = await searchParams;
  const member = resolveMember(sp.m);
  const q = typeof sp.q === "string" ? sp.q.slice(0, 300) : undefined;
  return (
    <>
      <MemberSwitcher current={member.slug} path="/app/assistant" />
      <PageTitle>Assistant</PageTitle>
      <AssistantScreen member={member.slug} q={q} />
      <Disclaimer />
    </>
  );
}
