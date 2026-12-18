"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { useRememberedMember } from "./member";

/** Opens the app as the demo member the visitor last picked (the phone preview, or the app itself). */
export function LaunchLink({ className, children }: { className?: string; children: ReactNode }) {
  const m = useRememberedMember();
  return <Link href={{ pathname: "/app", query: { m } }} className={className}>{children}</Link>;
}
