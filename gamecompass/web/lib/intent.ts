export const pretty = (t: string) => { const w = t.replace(/_/g, " ").replace(/ video game$| game$/i, "").trim(); return w ? w[0].toUpperCase() + w.slice(1) : t; };
const sl = (s: string) => s.toLowerCase().replace(/[^\p{L}\p{N}_]+/gu, "_");
// Deterministic keyword intent parser (no LLM here; the optional LLM fallback lives in app/api/interpret). Every extracted filter is shown to the user and editable.
/** One customer-facing preference: a mood or genre (flexible, `tags`) or a play-mode requirement (hard, `specs`). */
export interface Group { key: string; label: string; tags: string[]; specs: string[]; hard: boolean; guess: boolean }
export interface Intent { tags: string[]; anySpecs: string[]; requiredSpecs: string[]; notes: string[]; matched: string[]; groups: Group[] }
const MULTI = ["Multi-player", "Co-op", "Online Co-op", "Local Co-op", "Local Multi-Player", "Online Multi-Player"];
// `proxy` = genres people often pair with a mood word, used ONLY when the catalog has no tag for the mood itself (e.g. Wikidata has no "relaxing").
// It is a transparent guess: the user is told, and every resulting chip can be removed.
const RULES: { re: RegExp; label: string; tags?: string[]; proxy?: string[]; any?: string[]; req?: string[] }[] = [
  { re: /\b(relax\w*|chill\w*|calm|cozy|cosy|peaceful|unwind)\b/i, label: "relaxing", tags: ["relaxing"], proxy: ["casual game", "puzzle video game", "life simulation game", "sandbox game", "city building game"] },
  { re: /\bcasual\b/i, label: "casual", tags: ["casual"], proxy: ["casual game", "puzzle video game"] },
  { re: /\b(puzzl\w*|brain)\b/i, label: "puzzle", tags: ["puzzle", "puzzle video game"] },
  { re: /\b(strateg\w*|tactic\w*)\b/i, label: "strategy", tags: ["strategy", "strategy video game", "real-time strategy", "turn-based strategy video game"] },
  { re: /\b(horror|scary|spooky)\b/i, label: "horror", tags: ["horror", "survival horror", "horror video game"] },
  { re: /\b(rac(e|ing)|driving)\b/i, label: "racing", tags: ["racing", "racing video game"] },
  { re: /\b(shoot\w*|fps)\b/i, label: "shooter", tags: ["shooter", "fps", "first-person shooter", "third-person shooter"] },
  { re: /\b(funny|comed\w*|humou?r\w*|silly)\b/i, label: "funny", tags: ["funny", "comedy"], proxy: ["comedy video game"] },
  { re: /\b(stor(y|ies)|narrative)\b/i, label: "story", tags: ["story_rich"], proxy: ["graphic adventure game", "adventure video game", "role-playing video game"] },
  { re: /\b(open[- ]world|explor\w*)\b/i, label: "exploration", tags: ["open_world", "exploration"] },
  { re: /\b(build\w*|sandbox|craft\w*)\b/i, label: "building", tags: ["building", "sandbox", "crafting", "construction and management simulation"] },
  { re: /\b(rpg|role[- ]?playing)\b/i, label: "RPG", tags: ["rpg", "role-playing video game", "action role-playing game"] },
  { re: /\badventure\b/i, label: "adventure", tags: ["adventure", "adventure video game", "action-adventure game"] },
  { re: /\bsimulat\w*\b/i, label: "simulation", tags: ["simulation", "simulation video game"] },
  { re: /\bplatform\w*\b/i, label: "platformer", tags: ["platformer", "platform game"] },
  { re: /\b(hard|difficult|challeng\w*)\b/i, label: "challenging", tags: ["difficult"], proxy: ["roguelike", "platform game", "soulslike", "strategy video game", "puzzle video game"] },
  { re: /\b(indie)\b/i, label: "indie", tags: ["indie"] },
  { re: /\b(fight\w*|brawl\w*)\b/i, label: "fighting", tags: ["fighting game", "3d fighting game", "arena fighter"] },
  { re: /\b(sports?|football|soccer|basketball)\b/i, label: "sports", tags: ["sports video game"] },
  { re: /\b(music|rhythm)\b/i, label: "music", tags: ["music video game", "rhythm game"] },
  { re: /\bstealth\w*\b/i, label: "stealth", tags: ["stealth game"] },
  { re: /\bsurviv\w*\b/i, label: "survival", tags: ["survival game", "survival horror"] },
  { re: /\broguelike\w*|roguelite\b/i, label: "roguelike", tags: ["roguelike"] },
  { re: /\b(co-?op\w*|cooperative)\b/i, label: "co-op", any: ["Co-op", "Online Co-op", "Local Co-op"] },
  { re: /\b(friends|together|multiplayer|multi-player|party|with others)\b/i, label: "multiplayer", any: MULTI },
  { re: /\b(couch|same room|local)\b/i, label: "same room", any: ["Local Co-op", "Local Multi-Player"] },
  { re: /\b(solo|alone|single[- ]player|by myself)\b/i, label: "single-player", any: ["Single-player"] },
];
const AGE = /\b(kids?|child\w*|famil\w*|toddler|age[ds]?\s*\d+)\b/i;
const TIME = /\b(\d+\s*-?\s*(min|minute|minutes|hour|hours|hr)|quick|short|tonight|evening|weekend|long)\b/i;
export function parseIntent(text: string, vocab: Set<string>): Intent {
  const out: Intent = { tags: [], anySpecs: [], requiredSpecs: [], notes: [], matched: [], groups: [] };
  if (!text.trim()) return out;
  for (const r of RULES) {
    if (!r.re.test(text)) continue;
    const known = (r.tags ?? []).map(sl).filter((t) => vocab.has(`t:${t}`) || vocab.has(`g:${t}`));
    let used = known; let guess = false;
    if (r.tags && !known.length) {
      const proxy = (r.proxy ?? []).map(sl).filter((t) => vocab.has(`t:${t}`) || vocab.has(`g:${t}`));
      if (!proxy.length) { out.notes.push(`“${r.label}” isn't a tag we can match, so it was left out.`); continue; }
      used = proxy; guess = true;
      out.notes.push(`We don't have a “${r.label}” label, so we're showing genres people often pick for it (${(r.proxy ?? []).filter((x) => proxy.includes(sl(x))).map(pretty).join(", ")}). That's a guess, so remove any that don't fit.`);
    }
    out.matched.push(r.label); out.tags.push(...used);
    if (used.length) out.groups.push({ key: r.label, label: r.label[0].toUpperCase() + r.label.slice(1), tags: used, specs: [], hard: false, guess });
    if (r.any) out.anySpecs.push(...r.any); if (r.req) out.requiredSpecs.push(...r.req);
    if (r.any || r.req) out.groups.push({ key: r.label, label: r.label === "co-op" ? "Co-op" : r.label[0].toUpperCase() + r.label.slice(1), tags: [], specs: [...(r.any ?? []), ...(r.req ?? [])], hard: true, guess: false });
  }
  if (AGE.test(text)) out.notes.push("We can't confirm a game is suitable for children from this data. Check ratings yourself.");
  if (TIME.test(text)) out.notes.push("Session length isn't in our data, so it isn't used to filter.");
  if (!out.matched.length && !out.notes.some((n) => /isn't a tag/.test(n))) out.notes.push("We couldn't map that to a genre or play style. Try something like puzzle, strategy or co-op.");
  out.tags = [...new Set(out.tags)]; out.anySpecs = [...new Set(out.anySpecs)];
  return out;
}
