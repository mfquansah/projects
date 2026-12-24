"use client";
import { useEffect, useRef, useState } from "react";

export const EXAMPLES = [
  "Debug a Python application", "Analyze customer behavior using SQL", "Understand an unfamiliar codebase", "Validate and clean a dataset", "Work with potentially untrusted data",
];
export const PLACEHOLDER = "Describe your task, e.g. I need to debug a Python application and make sure existing tests still pass.";

/** A plain GET form: works without JavaScript, and the result page reads ?q=. Nothing is sent anywhere except to this site's own /find/ page. */
export default function AskBox({ initial = "", priorities = [], big = false, compact = false, onSubmit }: { initial?: string; priorities?: string[]; big?: boolean; compact?: boolean; onSubmit?: (q: string) => void }) {
  const [q, setQ] = useState(initial); const ref = useRef<HTMLTextAreaElement>(null);
  useEffect(() => setQ(initial), [initial]);
  return (
    <form action="/find/" method="get" onSubmit={onSubmit ? (e) => { e.preventDefault(); if (q.trim()) onSubmit(q.trim()); } : undefined} aria-label="Describe your task">
      <label htmlFor="task" className="sr-only">Describe your task</label>
      <textarea id="task" ref={ref} name="q" required value={q} onChange={(e) => setQ(e.target.value)} rows={big ? 3 : 2} placeholder={PLACEHOLDER}
        onKeyDown={(e) => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); e.currentTarget.form?.requestSubmit(); } }}
        className={`w-full resize-none rounded-md border border-ink/40 bg-white px-4 py-3 text-ink shadow-sm placeholder:text-muted focus:border-ink focus:outline-none focus:ring-2 focus:ring-teal/40 ${big ? "text-[18px]" : "text-[16px]"}`} />
      {priorities.length > 0 && <input type="hidden" name="p" value={priorities.join(",")} />}
      <div className="mt-3 flex flex-wrap items-center gap-3">
        <button type="submit" className="rounded bg-ink px-5 py-2.5 text-[15px] font-medium text-white hover:bg-[#1d3459]">Find the right tool</button>
        {!compact && <span className="text-sm text-muted">or try an example:</span>}
      </div>
      {!compact && <ul className="mt-3 flex flex-wrap gap-2" aria-label="Examples">
        {EXAMPLES.map((x) => <li key={x}><button type="button" onClick={() => { setQ(x); ref.current?.focus(); }} className="rounded-full border border-line bg-surface px-3 py-1.5 text-sm text-text hover:border-ink hover:bg-sunken">{x}</button></li>)}
      </ul>}
    </form>
  );
}
