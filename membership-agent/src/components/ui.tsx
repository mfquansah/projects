import Link from "next/link";
import type { ComponentProps, ReactNode } from "react";

export const Card = ({ children, className = "", ...p }: { children: ReactNode; className?: string } & ComponentProps<"section">) => (
  <section {...p} className={`rounded-3xl bg-white p-5 ${className}`}>{children}</section>
);

export const Banner = ({ children }: { children: ReactNode }) => (
  <div className="rounded-2xl bg-navy px-4 py-3 text-[15px] leading-snug text-white">{children}</div>
);

export const PrimaryLink = ({ className = "", ...p }: ComponentProps<typeof Link>) => (
  <Link {...p} className={`block rounded-full bg-blue px-5 py-3 text-center text-[15px] font-semibold text-white ${className}`} />
);

export const OutlineLink = ({ className = "", ...p }: ComponentProps<typeof Link>) => (
  <Link {...p} className={`block rounded-full border border-blue px-5 py-3 text-center text-[15px] font-semibold text-blue ${className}`} />
);

export const Divided = ({ children }: { children: ReactNode }) => <div className="divide-y divide-line">{children}</div>;
