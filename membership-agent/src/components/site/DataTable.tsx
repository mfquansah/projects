import type { ReactNode } from "react";
import type { TableColumn } from "@/content/types";

/**
 * A real <table> for screen readers and wide screens. Below the md breakpoint each row becomes a labelled block,
 * so nothing needs horizontal scrolling on a phone. Cells may hold text or elements (the Lab passes chips).
 */
export function DataTable({ caption, columns, rows, className = "" }: { caption: string; columns: TableColumn[]; rows: Record<string, ReactNode>[]; className?: string }) {
  return (
    <table className={`block w-full border-collapse text-[13.5px] md:table ${className}`}>
      <caption className="sr-only">{caption}</caption>
      <thead className="hidden md:table-header-group">
        <tr className="border-b border-ink text-left">
          {columns.map((c) => (
            <th key={c.key} scope="col" className={`pb-2 pr-4 font-mono text-[10.5px] font-medium uppercase tracking-[0.07em] text-muted ${c.align === "right" ? "text-right" : ""}`}>{c.label}</th>
          ))}
        </tr>
      </thead>
      <tbody className="block md:table-row-group">
        {rows.map((r, i) => (
          <tr key={i} className="block border-b border-line py-3 md:table-row md:py-0">
            {columns.map((c) => (
              <td key={c.key} data-label={c.label}
                className={`block py-1 before:mb-0.5 before:block before:font-mono before:text-[10.5px] before:uppercase before:tracking-[0.07em] before:text-muted before:content-[attr(data-label)] md:table-cell md:py-3 md:pr-4 md:align-top md:before:hidden ${c.strong ? "font-medium" : ""} ${c.align === "right" ? "md:text-right md:tabular-nums" : ""}`}>
                {r[c.key]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export const Chip = ({ tone = "muted", children }: { tone?: "good" | "warn" | "muted" | "proposed"; children: ReactNode }) => {
  const t = { good: "border-good/40 text-good", warn: "border-warn/40 text-warn", muted: "border-line text-muted", proposed: "border-dashed border-muted text-muted" }[tone];
  return <span className={`inline-block whitespace-nowrap rounded-full border px-2 py-0.5 font-mono text-[11px] ${t}`}>{children}</span>;
};
