import { Suspense } from "react";
import { AppShell } from "@/components/AppShell";

export default function AppLayout({ children }: LayoutProps<"/app">) {
  return (
    <Suspense fallback={<div className="screen mx-auto min-h-dvh max-w-md" aria-busy="true" />}>
      <AppShell>{children}</AppShell>
    </Suspense>
  );
}
