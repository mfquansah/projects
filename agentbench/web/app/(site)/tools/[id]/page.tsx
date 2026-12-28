import Link from "next/link";
import { notFound } from "next/navigation";
import { Wrap } from "@/components/Chrome";
import { Card, Tag } from "@/components/ui";
import { TOOLS, capLabel, catLabel, evidenceLabel, kindLabel, statusLabel, isStale, toolById, type Claim } from "@/lib/knowledge";

export const dynamicParams = false;
export function generateStaticParams() { return TOOLS.map((t) => ({ id: t.id })); }
export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) { const t = toolById((await params).id); return { title: `${t?.name ?? "Tool"} · AgentBench` }; }

const Src = ({ c }: { c: Claim }) => (c.source_url?.startsWith("http") ? <a className="text-blue underline" href={c.source_url}>source</a> : <span className="text-muted">AgentBench runs</span>);
export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const t = toolById((await params).id); if (!t) notFound();
  const caps = Object.entries(t.capabilities);
  return (
    <Wrap><div className="space-y-6">
      <p className="text-sm"><Link className="text-blue underline" href="/tools/">All tools</Link></p>
      <header><h1 className="text-[32px] font-medium text-ink">{t.name}</h1><p className="mt-1 text-muted">{kindLabel(t.kind)} · {t.provider}</p>
        <div className="mt-3 flex flex-wrap gap-2"><Tag tone={t.agentbench_evaluated.length ? "green" : caps.length ? "blue" : "amber"}>{evidenceLabel(t)}</Tag><Tag>{statusLabel(t.verification_status)}</Tag>{isStale(t) && <Tag tone="red">Needs re-verification</Tag>}</div></header>
      <Card className="p-5"><h2 className="font-semibold text-ink">What it is</h2><p className="mt-1 max-w-prose text-[15px]">{t.description.text ?? t.description.quote}</p>{t.description.source_url?.startsWith("http") && <p className="mt-1 text-xs text-muted">“{t.description.quote}” · <Src c={t.description} /></p>}</Card>
      {t.agentbench_evaluated.length > 0 && <Card className="p-5"><h2 className="font-semibold text-ink">AgentBench evaluations</h2><p className="mt-1 text-[15px]">Evaluated on {t.agentbench_evaluated.join(", ")}, three runs per task. These are coding and data tasks; they do not show how this tool performs on other kinds of work.</p><p className="mt-2 text-sm"><Link className="text-blue underline" href="/compare/">See the benchmark results</Link></p></Card>}
      <Card className="p-5"><h2 className="font-semibold text-ink">Documented capabilities</h2>
        {caps.length === 0 ? <p className="mt-1 text-[15px] text-muted">None recorded yet. Everything about this tool&apos;s capabilities is unknown here, which is different from the tool lacking them.</p> :
          <ul className="mt-2 space-y-3 text-[15px]">{caps.map(([id, c]) => <li key={id}><b className="font-medium text-ink">{capLabel(id)}</b>{c.conditional && <span className="text-amber"> (conditional: {c.conditional})</span>}<div className="text-sm text-muted">{c.quote ? <>“{c.quote}” · </> : c.note ? <>{c.note} · </> : null}<Src c={c} /> · verified {c.verified_on}{c.checked ? "" : " · quote not independently re-checked"}</div></li>)}</ul>}</Card>
      {Object.keys(t.limits).length > 0 && <Card className="p-5"><h2 className="font-semibold text-ink">Documented limits</h2><ul className="mt-2 space-y-2 text-[15px]">{Object.entries(t.limits).map(([k, c]) => <li key={k}>{k.replace(/_/g, " ")}: <b className="text-ink">{c.value}</b><div className="text-sm text-muted">“{c.quote}” · <Src c={c} /></div></li>)}</ul></Card>}
      <Card className="p-5"><h2 className="font-semibold text-ink">Facts we do not have</h2><dl className="mt-2 grid gap-x-4 gap-y-1 text-[15px] sm:grid-cols-[160px_1fr]"><dt className="text-muted">Pricing</dt><dd>{t.pricing ? <>{t.pricing.note} <Src c={t.pricing} /></> : "Unavailable (not verified)"}</dd><dt className="text-muted">Where it runs</dt><dd>{t.environment ?? "Unknown"}</dd><dt className="text-muted">Platforms</dt><dd>{t.os?.join(", ") ?? "Unknown"}</dd><dt className="text-muted">Privacy terms</dt><dd>{t.privacy.length ? t.privacy.map((p) => p.quote).join(" ") : "Not recorded"}</dd></dl>
        {t.notes.length > 0 && <ul className="mt-3 list-disc space-y-1 pl-5 text-sm text-muted">{t.notes.map((n) => <li key={n}>{n}</li>)}</ul>}</Card>
      <p className="text-sm text-muted">Categories: {t.categories.map(catLabel).join(", ")} · Last verified {t.last_verified}{t.homepage && <> · <a className="text-blue underline" href={t.homepage}>Vendor page</a></>}</p>
    </div></Wrap>
  );
}
