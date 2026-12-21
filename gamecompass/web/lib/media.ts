"use client";
import { useEffect, useState } from "react";
import { DATASET } from "./useRecommender";
export interface Media { src: string; kind: "image" | "logo"; license: string; license_url: string; author: string; page: string; trademark: boolean }
let cache: Record<string, Media> | null = null; let pending: Promise<void> | null = null; const subs = new Set<() => void>();
function load() { if (cache || pending || DATASET !== "public") return; pending = fetch("/data-public/media.json").then((r) => (r.ok ? r.json() : {})).catch(() => ({})).then((m) => { cache = m; subs.forEach((f) => f()); }); }
/** Free-licensed images from Wikimedia Commons (public dataset only). Returns undefined until loaded or when a game has none. */
export function useMedia(id: string): Media | undefined {
  const [, tick] = useState(0);
  useEffect(() => { load(); const f = () => tick((n) => n + 1); subs.add(f); return () => { subs.delete(f); }; }, []);
  return cache?.[id];
}
