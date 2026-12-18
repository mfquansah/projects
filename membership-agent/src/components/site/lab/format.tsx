import type { ReactNode } from "react";

/** Check names can embed a very long regular expression. Keep them readable and keep the start, which says what was checked. */
export const shortCheck = (name: string) => (name.length > 72 ? `${name.slice(0, 64)}…` : name);

/** The assistant writes **bold**. Show it as bold, and leave everything else exactly as written. */
export function Plain({ text }: { text: string }): ReactNode {
  return text.split(/(\*\*[^*]+\*\*)/g).map((part, i) =>
    part.startsWith("**") && part.endsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : <span key={i}>{part}</span>,
  );
}
