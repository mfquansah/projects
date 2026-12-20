"use client";
import { useEffect, useState } from "react";
import { Recommender } from "./recommend/engine";
import type { Meta, Model } from "./recommend/types";
/** NEXT_PUBLIC_DATASET=public (default, Wikidata CC0, committed) or steam (private local build from licensed-unclear research data). */
export const DATASET = process.env.NEXT_PUBLIC_DATASET === "steam" ? "steam" : "public";
export const MODEL_URL = DATASET === "steam" ? "/data/model.json" : "/data-public/model.json";
const STEAM_META: Meta = { dataset: "steam", source_name: "UCSD Steam Video Game and Bundle Data", popularity: "historical", has_collaborative: true, has_ratings: false, listing_noun: "store listing", evidence_phrase: "listed on the store page",
  banner: "Independent prototype on historical Steam research data (2010 to 2018). Not an Amazon Luna product; availability and prices are not modeled.", record_label: "UCSD Steam record" };
let meta: Meta | null = null; export const getMeta = (): Meta => meta ?? STEAM_META;
let p: Promise<Recommender> | null = null;
export function loadRecommender() { return (p ??= fetch(MODEL_URL).then((r) => { if (!r.ok) throw new Error(`${MODEL_URL} missing`); return r.json() as Promise<Model>; }).then((m) => { m.meta = m.meta ?? STEAM_META; meta = m.meta; return new Recommender(m); })); }
export function useRecommender(): { rec: Recommender | null; error: string | null } {
  const [rec, setRec] = useState<Recommender | null>(null); const [error, setError] = useState<string | null>(null);
  useEffect(() => { loadRecommender().then(setRec).catch((e) => setError(String(e.message || e))); }, []);
  return { rec, error };
}
