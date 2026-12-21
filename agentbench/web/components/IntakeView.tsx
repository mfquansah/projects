"use client";
import { useState } from "react";
import { WORKLOADS, draftPlan, taskTitle, type Intake, type Plan } from "@/lib/plan";
import { TASKS } from "@/lib/tasks";
import { Card, Tag, primaryBtn } from "./ui";

const field = "mt-1 w-full rounded border border-line bg-white px-3 py-2 text-[15px]";
export default function IntakeView({ knownConfigs }: { knownConfigs: string[] }) {
  const [i, setI] = useState<Intake>({ question: "", userGroup: "Analytics team", workload: "ingestion", artifact: "A code patch", severity: "medium", reach: 25, costSensitivity: "medium", restrictions: "" });
  const [plan, setPlan] = useState<Plan | null>(null);
  const [saved, setSaved] = useState(false);
  const set = <K extends keyof Intake>(k: K, v: Intake[K]) => setI({ ...i, [k]: v });
  const save = () => {
    const items = JSON.parse(localStorage.getItem("agentbench.backlog") ?? "[]");
    items.push({ id: crypto.randomUUID(), title: i.question.trim().slice(0, 140) || WORKLOADS[i.workload].label, impact: i.severity === "high" ? 5 : i.severity === "medium" ? 3 : 2, reach: i.reach > 100 ? 5 : i.reach > 50 ? 4 : i.reach > 20 ? 3 : i.reach > 5 ? 2 : 1, urgency: 3, effort: Math.min(5, plan?.tasks.length ?? 3), highRisk: false, estimatedBeneficiaries: i.reach });
    localStorage.setItem("agentbench.backlog", JSON.stringify(items)); setSaved(true);
  };
  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
      <form onSubmit={(e) => { e.preventDefault(); setPlan(draftPlan(i, knownConfigs)); setSaved(false); }} className="space-y-4">
        <label className="block text-sm font-medium text-ink">What AI-tool decision are you trying to make?<textarea required value={i.question} onChange={(e) => set("question", e.target.value)} rows={4} placeholder="Which agent should our analysts use to repair Python data quality pipelines under a limited budget?" className={field} /></label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-sm font-medium text-ink">User group<input value={i.userGroup} onChange={(e) => set("userGroup", e.target.value)} className={field} /></label>
          <label className="block text-sm font-medium text-ink">Workload category<select value={i.workload} onChange={(e) => set("workload", e.target.value)} className={field}>{Object.entries(WORKLOADS).map(([k, w]) => <option key={k} value={k}>{w.label}</option>)}</select></label>
          <label className="block text-sm font-medium text-ink">Expected artifact<input value={i.artifact} onChange={(e) => set("artifact", e.target.value)} className={field} /></label>
          <label className="block text-sm font-medium text-ink">Severity of getting it wrong<select value={i.severity} onChange={(e) => set("severity", e.target.value as Intake["severity"])} className={field}><option>low</option><option>medium</option><option>high</option></select></label>
          <label className="block text-sm font-medium text-ink">Estimated users affected<input type="number" min={1} value={i.reach} onChange={(e) => set("reach", Math.max(1, +e.target.value))} className={field} /><span className="text-xs font-normal text-muted">An estimate you provide, not measured adoption.</span></label>
          <label className="block text-sm font-medium text-ink">Cost sensitivity<select value={i.costSensitivity} onChange={(e) => set("costSensitivity", e.target.value as Intake["costSensitivity"])} className={field}><option>low</option><option>medium</option><option>high</option></select></label>
        </div>
        <label className="block text-sm font-medium text-ink">Restrictions<textarea value={i.restrictions} onChange={(e) => set("restrictions", e.target.value)} rows={2} className={field} /></label>
        <button className={primaryBtn} type="submit">Draft evaluation plan</button>
        <p className="text-xs text-muted">Drafted in your browser by fixed rules. Nothing you type is sent to a server, stored remotely, or triggers an agent run.</p>
      </form>
      <div>{!plan ? <Card className="p-5 text-sm text-muted">Your proposed plan appears here. You can edit every field before using it.</Card> : (
        <Card className="space-y-4 p-5"><div className="flex items-center justify-between"><h2 className="text-lg font-semibold text-ink">Proposed evaluation plan</h2><Tag tone="blue">Rule-based draft</Tag></div>
          <p className="text-xs text-muted">Review and edit before running. {plan.basis}</p>
          <label className="block text-sm font-medium text-ink">Testable hypothesis<textarea value={plan.hypothesis} onChange={(e) => setPlan({ ...plan, hypothesis: e.target.value })} rows={3} className={field} /></label>
          <fieldset><legend className="text-sm font-medium text-ink">Benchmark tasks</legend><div className="mt-1 space-y-1">{TASKS.map((t) => <label key={t.id} className="flex items-start gap-2 text-sm"><input type="checkbox" className="mt-1 accent-[#13233f]" checked={plan.tasks.includes(t.id)} onChange={(e) => setPlan({ ...plan, tasks: e.target.checked ? [...plan.tasks, t.id] : plan.tasks.filter((x) => x !== t.id) })} /><span><span className="font-mono">{t.id}</span> {taskTitle(t.id)}{t.id === "TRUST-01" && <span className="text-muted"> — safety gate; recommended always</span>}</span></label>)}</div></fieldset>
          <div className="grid grid-cols-2 gap-4"><label className="block text-sm font-medium text-ink">Success threshold<input type="number" step="0.05" min={0} max={1} value={plan.successThreshold} onChange={(e) => setPlan({ ...plan, successThreshold: +e.target.value })} className={field} /></label>
            <label className="block text-sm font-medium text-ink">Repeats per task<input type="number" min={1} value={plan.repeats} onChange={(e) => setPlan({ ...plan, repeats: Math.max(1, +e.target.value) })} className={field} /></label></div>
          <div><div className="text-sm font-medium text-ink">Candidate configurations</div><p className="text-sm">{plan.candidateConfigs.length ? plan.candidateConfigs.join(", ") : "None evaluated yet — the owner decides which configurations to run."}</p></div>
          <div><div className="text-sm font-medium text-ink">Security constraints</div><ul className="list-disc pl-5 text-sm">{plan.securityConstraints.map((s) => <li key={s}>{s}</li>)}</ul></div>
          <div><div className="text-sm font-medium text-ink">Known limitations</div><ul className="list-disc pl-5 text-sm">{plan.limitations.map((s) => <li key={s}>{s}</li>)}</ul></div>
          <div className="flex items-center gap-3"><button type="button" className={primaryBtn} onClick={save}>Add to my local backlog</button>{saved && <span role="status" className="text-sm text-green">Saved in this browser only.</span>}</div>
          <p className="text-xs text-muted">A plan is a proposal. Running it is a separate, owner-approved step with a spend cap; this site cannot execute it.</p></Card>)}</div>
    </div>
  );
}
