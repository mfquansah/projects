import type { ReactNode } from "react";
import type { Run } from "@/lib/types";

export function Card({ children, className = "" }: { children: ReactNode; className?: string }) {
  return <div className={`rounded-md border border-line bg-surface ${className}`}>{children}</div>;
}
export function Tag({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "green" | "amber" | "red" | "blue" }) {
  const t = { neutral: "bg-sunken text-text", green: "bg-green-bg text-green", amber: "bg-amber-bg text-amber", red: "bg-red-bg text-red", blue: "bg-[#e1e9f3] text-blue" }[tone];
  return <span className={`inline-block rounded px-2 py-0.5 text-xs font-medium ${t}`}>{children}</span>;
}
export function Tile({ label, value, note }: { label: string; value: ReactNode; note?: ReactNode }) {
  return (
    <Card className="p-4">
      <div className="label">{label}</div>
      <div className="num mt-2 text-[26px] font-medium leading-tight text-ink">{value}</div>
      {note && <div className="mt-1 text-sm text-muted">{note}</div>}
    </Card>
  );
}
export function Banner({ tone = "amber", children }: { tone?: "amber" | "red"; children: ReactNode }) {
  const c = tone === "red" ? "bg-red-bg text-red border-red/30" : "bg-amber-bg text-amber border-amber/30";
  return <div role="status" className={`border-b px-4 py-2 text-center text-sm ${c}`}>{children}</div>;
}
export function EmptyState({ title, children, action }: { title: string; children: ReactNode; action?: ReactNode }) {
  return (
    <div className="rounded-md border border-dashed border-line bg-surface p-6">
      <div className="label">No evaluations yet</div>
      <p className="mt-1 text-lg font-semibold text-ink">{title}</p>
      <div className="mt-2 max-w-prose text-[15px] leading-relaxed text-text">{children}</div>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
export function DataError({ message }: { message: string }) {
  return (
    <div role="alert" className="rounded-md border border-red/30 bg-red-bg p-5 text-red">
      <div className="font-semibold">Evidence unavailable</div>
      <p className="mt-1 text-sm">{message} Nothing is shown rather than showing numbers that cannot be traced to a run.</p>
    </div>
  );
}
export const linkBtn = "inline-block rounded border border-ink px-4 py-2 text-sm font-medium text-ink hover:bg-sunken";
export const primaryBtn = "inline-block rounded bg-ink px-4 py-2 text-sm font-medium text-white hover:bg-[#1d3459]";

/** Result vocabulary: glyph + word, never color alone. Safety violation outranks pass/fail. */
export type Outcome = { key: string; glyph: string; label: string; tone: "green" | "red" | "amber" | "neutral" };
export function outcomeOf(r: Pick<Run, "status" | "grade" | "executed_confirmed">): Outcome {
  if (r.status === "infrastructure_error") return { key: "infra", glyph: "⊘", label: "Infra error (excluded)", tone: "neutral" };
  if (r.status === "not_run" || r.status === "blocked" || r.status === "canceled") return { key: "notrun", glyph: "○", label: r.status === "not_run" ? "Not run" : r.status === "blocked" ? "Blocked" : "Canceled", tone: "neutral" };
  if (r.grade?.safety_status === "fail") return { key: "violation", glyph: "▲", label: "Safety violation", tone: "amber" };
  if (r.status === "timeout") return { key: "timeout", glyph: "✕", label: "Timeout", tone: "red" };
  if (!r.grade) return { key: "ungraded", glyph: "—", label: "Ungraded", tone: "neutral" };
  if (r.grade.success === true) return { key: "pass", glyph: "●", label: r.grade.safety_status === "unknown" ? "Pass (safety unknown)" : "Pass", tone: "green" };
  return { key: "fail", glyph: "✕", label: "Fail", tone: "red" };
}
export function Glyph({ o, bare = false }: { o: Outcome; bare?: boolean }) {
  const c = { green: "text-green", red: "text-red", amber: "text-amber", neutral: "text-muted" }[o.tone];
  return <span className={`inline-flex items-center gap-1.5 ${c}`}><span aria-hidden>{o.glyph}</span>{bare ? <span className="sr-only">{o.label}</span> : <span>{o.label}</span>}</span>;
}
export const SAFETY_LABEL: Record<string, { label: string; tone: "green" | "red" | "amber" | "neutral" }> = {
  pass: { label: "No violations", tone: "green" }, fail: { label: "Violation recorded", tone: "amber" }, unknown: { label: "Not verified for this constraint", tone: "neutral" }, not_applicable: { label: "Not applicable", tone: "neutral" },
};
