"use client";
import { useEffect, useState } from "react";
import { Recommender } from "./recommend/engine";
import type { Model } from "./recommend/types";
let p: Promise<Recommender> | null = null;
export function loadRecommender() { return (p ??= fetch("/data/model.json").then((r) => { if (!r.ok) throw new Error("model.json missing"); return r.json() as Promise<Model>; }).then((m) => new Recommender(m))); }
export function useRecommender(): { rec: Recommender | null; error: string | null } {
  const [rec, setRec] = useState<Recommender | null>(null); const [error, setError] = useState<string | null>(null);
  useEffect(() => { loadRecommender().then(setRec).catch((e) => setError(String(e.message || e))); }, []);
  return { rec, error };
}
