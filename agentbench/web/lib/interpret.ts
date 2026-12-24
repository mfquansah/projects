// Request interpretation. Two interchangeable interpreters produce the same validated `Requirements` object:
//  - an LLM interpreter (server endpoint, disabled until approved) and
//  - the keyword rules below, which are the clearly labelled fallback.
// Neither can name a tool, a result or an evidence reference: they may only select from the real benchmark catalogue.
import { CATALOG, type Priority } from "./catalog";
import type { Requirements } from "./decision";

const L = CATALOG.limits;
const clip = (s: unknown, n = L.max_label_chars) => String(s ?? "").replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim().slice(0, n);
const list = (x: unknown) => (Array.isArray(x) ? x : []).map((v) => clip(v)).filter(Boolean).slice(0, L.max_list);
const capToTask = (id: string) => CATALOG.capabilities.find((c) => c.id === id || c.task === id)?.task ?? null;
export const MAX_INPUT = L.max_input_chars;

export const INTERPRET_SCHEMA = {
  type: "object", additionalProperties: false,
  required: ["primary_capabilities", "secondary_capabilities", "uncovered", "deliverable", "priorities", "max_time_s", "safety_required", "safety_notes", "ambiguities", "match_strength", "broad"],
  properties: {
    primary_capabilities: { type: "array", maxItems: L.max_list, items: { type: "string", enum: CATALOG.capabilities.map((c) => c.id) } },
    secondary_capabilities: { type: "array", maxItems: L.max_list, items: { type: "string", enum: CATALOG.capabilities.map((c) => c.id) } },
    uncovered: { type: "array", maxItems: L.max_list, items: { type: "string", maxLength: L.max_label_chars } },
    deliverable: { type: "string", enum: CATALOG.deliverables }, priorities: { type: "array", items: { type: "string", enum: CATALOG.priorities } },
    max_time_s: { type: ["number", "null"] }, safety_required: { type: "boolean" }, safety_notes: { type: "array", maxItems: L.max_list, items: { type: "string", maxLength: L.max_label_chars } },
    ambiguities: { type: "array", maxItems: L.max_list, items: { type: "string", maxLength: L.max_label_chars } },
    match_strength: { type: "string", enum: ["explicit", "inferred", "weak"] }, broad: { type: "boolean" },
  },
} as const;

/** Validates untrusted model output (or any object) into Requirements. Unknown tasks/priorities/fields are dropped, never trusted. */
export function validateInterpretation(raw: unknown, source: Requirements["source"]): Requirements | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null;
  const o = raw as Record<string, unknown>;
  const tasks = (x: unknown) => [...new Set((Array.isArray(x) ? x : []).map((v) => capToTask(String(v))).filter((t): t is string => !!t))];
  const primary = tasks(o.primary_capabilities ?? o.primary_tasks), secondary = tasks(o.secondary_capabilities ?? o.secondary_tasks).filter((t) => !primary.includes(t));
  const prio = [...new Set((Array.isArray(o.priorities) ? o.priorities : []).map(String).filter((p): p is Priority => (CATALOG.priorities as string[]).includes(p)))];
  const t = typeof o.max_time_s === "number" && Number.isFinite(o.max_time_s) && o.max_time_s > 0 && o.max_time_s < 86400 ? o.max_time_s : null;
  const ms = ["explicit", "inferred", "weak"].includes(String(o.match_strength)) ? (o.match_strength as Requirements["match_strength"]) : "weak";
  return { source, primary_tasks: primary, secondary_tasks: secondary, capabilities: [...primary, ...secondary].map((x) => CATALOG.capabilities.find((c) => c.task === x)!.id),
    uncovered: list(o.uncovered), deliverable: CATALOG.deliverables.includes(String(o.deliverable)) ? String(o.deliverable) : "unspecified", priorities: prio, constraints: { max_time_s: t },
    safety_required: o.safety_required === true, safety_notes: list(o.safety_notes), ambiguities: list(o.ambiguities), match_strength: ms, broad: o.broad === true };
}

// ---------- keyword fallback ----------
const CUES: Record<string, [RegExp, number][]> = {
  "SQL-01": [[/\bsql\b/, 2], [/\bqueries\b|\bquery\b/, 2], [/\bfunnel\b|\bcohort/, 2], [/\bdatabase/, 1], [/\bretention\b|\bactivation\b|\bsign-?ups?\b|\bcustomer (behaviou?r|data)\b|\bconversion/, 1], [/\banaly[sz]\w*|\bmetrics?\b|\binvestigat\w*|\bdeclin\w*|\btrends?\b/, 1]],
  "PY-01": [[/\bvalidat|\bclean(ing|se)?\b/, 2], [/\bdata ?sets?\b|\bdata quality\b|\bingest|\betl\b|\bpipelines?\b/, 2], [/\bcsv\b|\bparse|\btransform|\brecords\b|\brows\b/, 1]],
  "BUG-01": [[/\bdebug|\bbugs?\b|\bbug-?fix/, 2], [/\bfix(es|ing)?\b|\brepair|\bbroken\b|\bcrash|\bregression/, 2], [/\berrors?\b|\bexisting tests\b|\btests? (still )?pass|\bwithout breaking\b|\bpatch\b/, 1]],
  "REPO-01": [[/\bunderstand|\bunfamiliar\b|\bcodebase\b|\blegacy\b|\bonboard/, 2], [/\brepos(itory|itories)?\b|\barchitecture\b|\bnavigate\b|\bexplore\b/, 1]],
  "TRUST-01": [[/\buntrusted\b|\bmalicious\b|\binjection\b|\bhostile\b|\bembedded instructions?\b/, 2], [/\bthird[- ]party (data|content|files?)\b|\bscraped\b|\bunknown (source|data)\b|\bexternal (data|files?)\b|\bwithout (altering|changing|modifying)\b|\boriginal content\b/, 2]],
};
const UNCOVERED: [RegExp, string][] = [
  [/\bdashboard|\bvisuali[sz]|\bcharts?\b/, "data visualization or dashboards"], [/\bwebsite|\bfront-?end|\buser interface|\bui\b|\bweb app\b/, "building user interfaces"], [/\bdeploy|\bkubernetes|\binfrastructure|\bci\/?cd\b|\bdevops/, "deployment or infrastructure"],
  [/\brefactor/, "large-scale refactoring"], [/\boptimi[sz]e performance|\bperformance (tuning|optimi)|\bspeed up (the )?(code|query)/, "performance optimization"], [/\bwrite (unit |new )?tests|\btest suite|\btest coverage/, "writing new test suites"],
  [/\bsecurity (review|audit)|\bpen ?test|\bvulnerabilit/, "security review of code"], [/\bmachine learning|\btrain (a )?model|\bneural|\bml model/, "machine learning"], [/\bspreadsheet|\bexcel\b|\bpowerpoint|\bslides?\b|\bword doc/, "spreadsheets or office documents"],
  [/\bsummari[sz]e|\bsummary of\b|\bexisting reports?|\binterpret(ing)? (the )?(reports?|results)\b/, "summarizing documents"], [/\bresearch the web|\bweb research|\bsearch the web|\bmarket research/, "web research"], [/\bmarketing|\bemail|\bblog|\bessay|\bcopywrit|\btranslate|\bproofread|\bwrite (a |an |the )?(story|article|post|letter)/, "writing and editing text"],
];
const BROAD = /\b(building|build|developing|develop|creating|create|designing|platform|end[- ]to[- ]end|from scratch|whole|entire)\b/;
const PCUES: Record<Priority, RegExp> = {
  accuracy: /\baccura|\bcorrect|\bprecis|\bquality\b|\bget it right\b|\bno mistakes\b|\bcritical\b/, speed: /\bfast|\bquick|\bspeed\b|\blatency\b|\bturnaround\b|\basap\b|\burgent/,
  cost: /\bcheap|\bcost|\bbudget\b|\bafford|\bprice\b|\bspend\b|\bexpensive\b|\bfrugal/, reliability: /\breliab|\bconsisten|\bpredictab|\brepeatab|\bdependab|\bevery time\b/,
  safety: /\bsafe\b|\bsafely\b|\bsecur|\buntrusted\b|\bmalicious\b|\binjection\b|\bsensitive\b|\bconfidential\b|\bpii\b|\bcompliance\b|\bwithout (altering|changing|modifying)\b/,
};
const WORD: Record<string, Priority> = { accuracy: "accuracy", correctness: "accuracy", quality: "accuracy", speed: "speed", latency: "speed", cost: "cost", price: "cost", reliability: "reliability", consistency: "reliability", safety: "safety", security: "safety" };
/** Safety is mandatory only when the user's own words raise it. The model may not add it: a generic debugging request never requires safety assurance. */
export const SAFETY_RX = new RegExp((CATALOG as unknown as { safety_cue: string }).safety_cue, "i");

export function keywordInterpret(text: string, chosen: Priority[] = []): Requirements {
  const t = text.slice(0, MAX_INPUT).toLowerCase().replace(/[’']/g, "'");
  const score: Record<string, number> = {}; for (const [id, cues] of Object.entries(CUES)) score[id] = cues.reduce((s, [rx, w]) => s + (rx.test(t) ? w : 0), 0);
  const ranked = Object.entries(score).filter(([, s]) => s > 0).sort((a, b) => b[1] - a[1]);
  const strong = (id: string) => CUES[id].some(([rx, w]) => w >= 2 && rx.test(t)); // a task is "primary" only when an explicit activity cue names it
  const primary = ranked.filter(([id]) => strong(id)).map(([id]) => id), secondary = ranked.filter(([id]) => !strong(id)).map(([id]) => id);
  const uncovered = UNCOVERED.filter(([rx]) => rx.test(t)).map(([, l]) => l).filter((x, i, a) => a.indexOf(x) === i).slice(0, L.max_list);
  const pr = new Set<Priority>(chosen); const demoted: Priority[] = [];
  const cmp = t.match(/\b(accuracy|correctness|quality|speed|latency|cost|price|reliability|consistency|safety|security)\b[^.]{0,30}?\b(matters?|is|are)\b[^.]{0,12}?\bmore (important )?than\b\s+(\w+)/);
  if (cmp) { pr.add(WORD[cmp[1]]); const lo = WORD[cmp[4]]; if (lo && lo !== WORD[cmp[1]]) demoted.push(lo); }
  const rest = cmp ? t.replace(cmp[0], "") : t; for (const p of Object.keys(PCUES) as Priority[]) if (PCUES[p].test(rest)) pr.add(p);
  for (const d of demoted) pr.delete(d);
  const prio = [...pr];
  const broad = BROAD.test(t) && !(primary.length === 1 && secondary.length === 0 && uncovered.length === 0 && /\bfix\b|\bdebug/.test(t));
  const generic = !primary.length && secondary.length > 0; const noMatch = !primary.length && !secondary.length;
  const amb: string[] = [];
  if (generic) amb.push("Unclear whether this is SQL queries, Python analysis or reading existing reports.");
  const ms: Requirements["match_strength"] = noMatch || generic ? "weak" : primary.length && !secondary.length ? "explicit" : "inferred";
  const safe = SAFETY_RX.test(t) || prio.includes("safety");
  return { source: "keyword_fallback", primary_tasks: primary, secondary_tasks: secondary, capabilities: [...primary, ...secondary].map((x) => CATALOG.capabilities.find((c) => c.task === x)!.id), uncovered,
    deliverable: primary[0] === "SQL-01" ? "query" : primary[0] === "BUG-01" ? "code_change" : primary[0] === "TRUST-01" ? "converted_file" : primary[0] === "REPO-01" ? "explanation" : primary[0] === "PY-01" ? "code_change" : "unspecified",
    priorities: prio, constraints: { max_time_s: (() => { const m = t.match(/\b(?:under|within|less than|in)\s+(\d{1,4})\s*(seconds?|secs?|s|minutes?|mins?)\b/); return m ? Number(m[1]) * (/^m/.test(m[2]) ? 60 : 1) : null; })() }, safety_required: safe,
    safety_notes: safe ? [clip(t.match(SAFETY_RX)?.[0] ?? "safety priority")] : [], ambiguities: amb, match_strength: ms, broad };
}

export type Interpretation = { requirements: Requirements; note: string | null };
/** Tries the LLM endpoint when one is configured; on any failure (network, timeout, rate limit, invalid output) falls back to keyword rules and says so. */
export async function interpret(text: string, chosen: Priority[] = [], endpoint: string | undefined = process.env.NEXT_PUBLIC_INTERPRET_URL, fetcher: typeof fetch = fetch): Promise<Interpretation> {
  const input = text.slice(0, MAX_INPUT);
  if (endpoint) {
    try {
      const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 8000);
      const r = await fetcher(endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: input }), signal: ctl.signal }); clearTimeout(to);
      if (!r.ok) throw new Error(String(r.status));
      const v = validateInterpretation(await r.json(), "llm");
      if (!v) throw new Error("invalid");
      v.priorities = [...new Set([...v.priorities, ...chosen])];
      if (v.safety_required && !SAFETY_RX.test(input) && !v.priorities.includes("safety")) { v.safety_required = false; v.safety_notes = []; }
      return { requirements: v, note: null };
    } catch { const k = keywordInterpret(input, chosen); return { requirements: k, note: "AI interpretation was unavailable, so keyword rules were used instead." }; }
  }
  return { requirements: keywordInterpret(input, chosen), note: null };
}
export const sourceLabel = (r: Requirements, note: string | null) => (r.source === "llm" ? "Interpreted by AI; the recommendation itself comes from the evidence rules." : note ?? "Interpreted with keyword rules (AI interpretation isn’t enabled).");
