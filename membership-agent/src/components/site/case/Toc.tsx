"use client";

import { useEffect, useState } from "react";

export function Toc({ items }: { items: { id: string; title: string }[] }) {
  const [active, setActive] = useState(items[0]?.id);
  useEffect(() => {
    const els = items.map((i) => document.getElementById(i.id)).filter((e): e is HTMLElement => !!e);
    const io = new IntersectionObserver(
      (entries) => {
        const visible = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0];
        if (visible) setActive(visible.target.id);
      },
      { rootMargin: "-10% 0px -70% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, [items]);
  return (
    <nav aria-label="On this page" className="sticky top-6 self-start text-[13.5px]">
      <p className="eyebrow">On this page</p>
      <ol className="mt-3 border-l border-line">
        {items.map((i) => (
          <li key={i.id}>
            <a href={`#${i.id}`} aria-current={active === i.id ? "true" : undefined}
              className={`-ml-px block border-l-2 py-1.5 pl-3.5 ${active === i.id ? "border-blue font-medium text-ink" : "border-transparent text-muted hover:text-ink"}`}>
              {i.title}
            </a>
          </li>
        ))}
      </ol>
    </nav>
  );
}
