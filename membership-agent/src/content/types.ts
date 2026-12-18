/** Plain-data shapes shared by the site's content files. Content files hold words only; components decide how they look. */
export interface TableColumn {
  key: string;
  label: string;
  /** Right-align numbers. */
  align?: "right";
  /** Bold the cell, for the row's name. */
  strong?: boolean;
}

export interface TableData {
  /** Read by screen readers; not shown. */
  caption: string;
  columns: TableColumn[];
  rows: Record<string, string>[];
}

export interface FlowData {
  label: string;
  steps: { title: string; body: string }[];
  gate: { question: string; yes: string[]; no: string };
}
