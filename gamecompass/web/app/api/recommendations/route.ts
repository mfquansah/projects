import { readFileSync } from "fs";
import { join } from "path";
import { NextResponse } from "next/server";
import { Recommender } from "@/lib/recommend/engine";
import type { RecRequest } from "@/lib/recommend/types";

let rec: Recommender | null = null;
const get = () => (rec ??= new Recommender(JSON.parse(readFileSync(join(process.cwd(), process.env.NEXT_PUBLIC_DATASET === "steam" ? "public/data/model.json" : "public/data-public/model.json"), "utf8"))));
const strs = (v: unknown, max: number): string[] | null => Array.isArray(v) && v.length <= max && v.every((x) => typeof x === "string" && x.length <= 60) ? (v as string[]) : null;

/** POST /api/recommendations: same engine as the in-browser UI. Bounded input; no profile identifiers accepted. */
export async function POST(req: Request) {
  const text = await req.text(); if (text.length > 20_000) return NextResponse.json({ error: "request too large" }, { status: 413 });
  let b: any; try { b = JSON.parse(text); } catch { return NextResponse.json({ error: "invalid JSON" }, { status: 400 }); }
  const r: RecRequest = {};
  for (const k of ["liked", "disliked", "hidden", "seen", "intent_tags", "required_specs", "any_specs"] as const) {
    if (b[k] === undefined) continue; const v = strs(b[k], 100); if (!v) return NextResponse.json({ error: `invalid ${k}` }, { status: 400 }); r[k] = v;
  }
  const limit = b.limit === undefined ? 10 : Number(b.limit); if (!Number.isInteger(limit) || limit < 1 || limit > 30) return NextResponse.json({ error: "limit must be 1..30" }, { status: 400 });
  r.limit = limit;
  const e = get(); const t = performance.now(); const results = e.recommend(r);
  return NextResponse.json({ request_id: crypto.randomUUID(), model_version: e.model.model_version, latency_ms: Math.round((performance.now() - t) * 10) / 10, results });
}
