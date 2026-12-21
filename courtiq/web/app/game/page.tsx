"use client";
import { Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Workspace from "@/components/Workspace";

function Inner() { const q = useSearchParams(); return <Workspace key={q.get("id") ?? "none"} gameId={q.get("id")} initialStory={q.get("story")} initialAt={q.get("at")} />; }
export default function GamePage() { return <Suspense fallback={<p className="p-8 text-paper-dim">Loading…</p>}><Inner /></Suspense>; }
