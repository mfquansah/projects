// Task profile extraction. A Profile is a structured reading of what the user needs. The keyword extractor below is the always-available path;
// the AI interpreter (server mode "profile") may fill the same shape, but every field is validated against the taxonomy, so it can only SELECT
// categories and capabilities, never name a tool or a result. Anything the text does not state stays null/empty: it is never invented.
import { TAX } from "./knowledge";

export interface Requirement { id: string; mandatory: boolean; anyOf?: string[]; reason: string }
export interface Assumption { text: string; fix?: string }
export interface Profile {
  objective: string; category: string | null; secondary: string[]; compare: boolean;
  requirements: Requirement[]; dataGB: number | null; items: number | null; volumeText: string | null; largeData: boolean;
  deliverable: string | null; complexity: "simple" | "moderate" | "complex" | null; expertise: "non_technical" | "technical" | null;
  privacy: "confidential" | "local_required" | null; cost: "cheapest" | null; timeLimit: string | null; environment: string | null;
  existingTools: string[]; ambiguities: string[]; assumptions: Assumption[]; questions: string[]; source: "keyword" | "ai";
}
export const MAX_INPUT = 600;

const CATS: [string, RegExp][] = [
  ["statistical_modeling", /\b(sarimax?|arima|forecast\w*|time[- ]series|regression|statistic\w*|monte carlo|hypothesis test\w*|seasonal\w*)\b/],
  ["coding", /\b(debug\w*|bugs?|codebase|repositor\w+|refactor\w*|python (app|application|script)|code|coding|programm\w+|unit tests?|web ?app|front-?end|back-?end|api|script|build (an?|the) \w+ (app|tool|service))\b/],
  ["data_analysis", /\b(sql|data ?sets?|csv|spreadsheets?|excel|dashboards?|queries|query|databases?|analy[sz]e (the )?(data|sales|customer)\w*|data analysis|pivot)\b/],
  ["research", /\b(research\w*|competitors?|competitive|literature|market (analysis|landscape)|investigate|due diligence|sources)\b/],
  ["document_analysis", /\b(summari[sz]\w*|papers?|pdfs?|documents?|contracts?|reports?|transcripts?|notes)\b/],
  ["writing", /\b(write|draft\w*|blog|e-?mails?|essays?|articles?|copywrit\w*|proofread\w*|rewrite|newsletter)\b/],
  ["presentations", /\b(presentations?|slides?|decks?|powerpoint|pitch|poster|infographic|graphics?|logo|design)\b/],
  ["automation", /\b(automat\w*|workflows?|every (day|week|month)|weekly|daily|monthly|schedul\w*|recurring|zap|trigger)\b/],
  ["private_ai", /\b(local(ly)?|offline|on[- ]device|on[- ]prem\w*|air-?gapped|self-?host\w*)\b/],
];
const UNITS: Record<string, number> = { kb: 1 / 1048576, mb: 1 / 1024, gb: 1, gn: 1, gib: 1, tb: 1024 };

export function parseVolume(t: string): { gb: number | null; text: string | null; typo: boolean; items: number | null } {
  const m = t.match(/(\d+(?:[.,]\d+)?)\s?(kb|mb|gb|gn|gib|tb)\b/i);
  const it = t.match(/\b(\d{1,6})\s+(papers?|documents?|pdfs?|files?|articles?|reports?|contracts?|rows? of|records?)\b/i);
  const items = it && !/^(\d+)\s+(rows? of|records?)/i.test(it[0]) ? Number(it[1]) : null;
  if (!m) return { gb: null, text: items ? `${items} ${it![2].toLowerCase()}` : null, typo: false, items };
  const unit = m[2].toLowerCase(); const n = Number(m[1].replace(",", "."));
  return { gb: n * UNITS[unit], text: `${m[1]} ${unit === "gn" ? "GB" : m[2].toUpperCase()}`, typo: unit === "gn", items };
}

export type Hints = NonNullable<ReturnType<typeof validateProfileHints>>;
export function extractProfile(raw: string, hints: Hints | null = null): Profile {
  const text = raw.slice(0, MAX_INPUT).replace(/[\u0000-\u001f\u007f<>]/g, " ").replace(/\s+/g, " ").trim();
  const t = text.toLowerCase().replace(/[’']/g, "'");
  const scored = CATS.map(([id, rx]) => [id, (t.match(new RegExp(rx.source, "g")) ?? []).length] as const).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]);
  // Statistical modelling outranks generic "code/script" words; "private_ai" is a constraint, not a category, unless nothing else matched.
  let ids = scored.map(([id]) => id).filter((id) => id !== "private_ai");
  if (ids.includes("statistical_modeling")) ids = ["statistical_modeling", ...ids.filter((x) => x !== "statistical_modeling")];
  if (!ids.length && scored.some(([id]) => id === "private_ai")) ids = ["private_ai"];
  const category = hints?.category ?? ids[0] ?? null, secondary = (hints?.category ? [...(hints.secondary ?? []), ...ids.filter((x) => x !== hints.category)] : ids.slice(1)).filter((x, i, a) => x !== category && a.indexOf(x) === i).slice(0, 2);
  const vol = parseVolume(text); const largeData = vol.gb != null && vol.gb >= TAX.volumes.large_data_gb;
  const compare = /\b(compare|comparison|versus|vs\.?|which (is|one)|best)\b/.test(t) && /\b(agents?|tools?|assistants?)\b/.test(t);
  const assumptions: Assumption[] = []; const ambiguities: string[] = []; const questions: string[] = [];
  if (vol.typo) assumptions.push({ text: `Read “${vol.text!.replace("GB", "GN")}” as ${vol.text}. That is probably a typo.`, fix: "volume" });

  const wantsLocal = /\b(local(ly)?|offline|on[- ]device|on[- ]prem\w*|air-?gapped|on my (machine|laptop|computer)|not (leave|upload)|never leave|can'?t leave)\b/.test(t);
  const sensitive = /\b(confidential|sensitive|private (data|documents?|files?)|pii|personal data|nda|proprietary|trade secrets?|hipaa|gdpr|patient|client data|internal (data|documents?))\b/.test(t);
  const privacy: Profile["privacy"] = wantsLocal ? "local_required" : sensitive ? "confidential" : hints?.privacy === "confidential" && /\b(confidential|sensitive|private|proprietary|personal|internal|secret)\b/.test(t) ? "confidential" : null;
  const nonTech = /\b(no[- ]code|without (writing )?(any )?code|non-?technical|don'?t (know|write) (how to )?cod\w*|not a (programmer|developer|coder)|no coding)\b/.test(t);
  const wantsCite = /\b(citations?|cited|cite|verifiable|references?|sources? (i|we) can (check|verify))\b/.test(t);
  const cheapest = /\b(cheap\w*|lowest cost|least expensive|free|budget|inexpensive|affordable)\b/.test(t);
  const time = t.match(/\b(?:under|within|less than|in)\s+(\d{1,3}\s*(?:seconds?|minutes?|mins?|hours?|days?|weeks?))\b/)?.[1] ?? (/\b(asap|urgent|today|quick(ly)?)\b/.test(t) ? "as soon as possible" : null);
  const existing = [...new Set([...t.matchAll(/\b(chatgpt|claude code|claude|gemini|copilot|cursor|codex|notion|excel|github|slack|jira|zapier|n8n|snowflake|bigquery|postgres(?:ql)?|duckdb|pandas|polars|tableau|power ?bi)\b/g)].map((x) => x[1]))].slice(0, 6);

  const requirements: Requirement[] = [];
  const cat = TAX.task_categories.find((c) => c.id === category);
  if (cat) for (const n of cat.needs) requirements.push({ id: n, mandatory: true, reason: `needed for ${cat.label.toLowerCase()}` });
  if (largeData) { if (!requirements.some((r) => r.id === "execute_code")) requirements.push({ id: "execute_code", mandatory: true, reason: "the data is too large to paste or upload, so something must run code where the data lives" }); requirements.push({ id: "local_files", mandatory: true, reason: "tools must read the files where they are stored" }); }
  if (privacy === "local_required") requirements.push({ id: "local_execution", mandatory: true, reason: "you said the data must stay on your own hardware" });
  else if (privacy === "confidential") requirements.push({ id: "privacy", mandatory: true, anyOf: ["local_execution", "no_training_on_data", "enterprise_privacy_controls"], reason: "your data is sensitive, so a documented privacy control is required" });
  if (wantsCite) requirements.push({ id: "citations", mandatory: true, reason: "you asked for verifiable sources" });
  if (nonTech) requirements.push({ id: "no_code_use", mandatory: true, reason: "you said you do not want to write code" });
  for (const s of secondary) { const sc = TAX.task_categories.find((c) => c.id === s); if (sc && s !== "private_ai") for (const n of sc.needs) if (!requirements.some((r) => r.id === n)) requirements.push({ id: n, mandatory: false, reason: `would help with ${sc.label.toLowerCase()}` }); }

  const deliverable = /\bpresentation|slides?|deck\b/.test(t) ? "presentation" : /\bdashboard\b/.test(t) ? "dashboard" : /\bforecast\w*/.test(t) ? "forecast" : /\bsummar\w*/.test(t) ? "summary" : /\breport\b/.test(t) ? "report" : /\bfix|debug\w*/.test(t) ? "code change" : null;
  const complexity: Profile["complexity"] = /\b(large|unfamiliar|enterprise|legacy|end[- ]to[- ]end|production|complex)\b/.test(t) || largeData ? "complex" : category ? "moderate" : null;
  if (!category) ambiguities.push("The request does not say what kind of work this is (coding, data, research, writing, documents, presentations or automation).");
  if (category === "statistical_modeling" && !/\b(daily|weekly|monthly|hourly|quarterly|yearly|annual)\b/.test(t)) questions.push("What is the time frequency of the series (hourly, daily, monthly)?");
  if (largeData && !/\bram|memory|gb of (ram|memory)|cluster|cloud|server|machine\b/.test(t)) questions.push("How much memory does the machine that holds the data have, or can you use a larger server?");
  if (category === "research" && !wantsCite) questions.push("Do you need citations you can verify yourself?");
  if (category === "automation" && !existing.length) questions.push("Which apps does the workflow connect (for example email, a spreadsheet, a chat tool)?");
  if (!privacy && (category === "document_analysis" || category === "data_analysis")) questions.push("Is any of the data confidential or restricted to your own hardware?");
  if (hints) { for (const a of hints.ambiguities ?? []) if (!ambiguities.includes(a)) ambiguities.push(a); for (const q of hints.questions ?? []) if (!questions.includes(q) && questions.length < 3) questions.push(q); }
  return { objective: text, category, secondary, compare, requirements, dataGB: vol.gb, items: vol.items, volumeText: vol.text, largeData, deliverable, complexity, expertise: nonTech ? "non_technical" : hints?.expertise === "technical" && /\b(developer|engineer|data scientist|statistician)\b/.test(t) ? "technical" : /\b(developer|engineer|data scientist|statistician)\b/.test(t) ? "technical" : null, privacy,
    cost: cheapest ? "cheapest" : null, timeLimit: time, environment: wantsLocal ? "local" : null, existingTools: existing, ambiguities, assumptions, questions: questions.slice(0, 3), source: hints ? "ai" : "keyword" };
}

/** Whitelist validation for AI-produced profile fields: only taxonomy categories and capability ids survive. */
export function validateProfileHints(raw: unknown): Partial<Pick<Profile, "category" | "secondary" | "privacy" | "expertise" | "ambiguities" | "questions">> | null {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) return null; const o = raw as Record<string, unknown>;
  const cats = TAX.task_categories.map((c) => c.id); const s = (x: unknown) => (Array.isArray(x) ? x : []).map((v) => String(v).replace(/[\u0000-\u001f\u007f<>]/g, " ").trim().slice(0, 140)).filter(Boolean).slice(0, 4);
  return { category: cats.includes(String(o.category)) ? String(o.category) : null, secondary: (Array.isArray(o.secondary) ? o.secondary : []).map(String).filter((c) => cats.includes(c)).slice(0, 2),
    privacy: o.privacy === "confidential" || o.privacy === "local_required" ? o.privacy : null, expertise: o.expertise === "non_technical" || o.expertise === "technical" ? o.expertise : null, ambiguities: s(o.ambiguities), questions: s(o.questions) };
}

/** Asks the interpretation endpoint for category hints (profile mode). Any failure returns null and the keyword profile is used. Hints can only select taxonomy ids. */
export async function fetchHints(text: string, endpoint: string | undefined = process.env.NEXT_PUBLIC_INTERPRET_URL, fetcher: typeof fetch = fetch): Promise<Hints | null> {
  if (!endpoint) return null;
  try { const ctl = new AbortController(); const to = setTimeout(() => ctl.abort(), 8000);
    const r = await fetcher(endpoint, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ text: text.slice(0, MAX_INPUT), mode: "profile" }), signal: ctl.signal }); clearTimeout(to);
    if (!r.ok) return null; return validateProfileHints(await r.json()); } catch { return null; }
}
