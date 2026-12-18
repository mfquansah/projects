// Screens: Library, Search results, Recording, About, Evaluation.
import { h, put, icons, clock, lengthText, dateText, monthKey, monthText, plural } from "./util.js";
import { search, stem, words } from "./search.js";
import { meaning } from "./model.js";
import { player, playerCard } from "./player.js";
import { runEval } from "./evaluate.js";

export const REPO = "https://github.com/mfquansah/kasa-adaka";
export const PORTFOLIO = "https://michaelquansah.com";
export const EXAMPLES = [
  "What was my idea about Ghana's energy future?",
  "Find the meeting where we discussed the launch timeline.",
  "What did I say about teaching my children Twi?",
];

const store = {
  get(k) { try { return localStorage.getItem(k); } catch (_) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (_) { /* private mode: fine */ } },
};

// ---------- search runner (shared by Library and Search) ----------
export async function runSearch(ctx, q, allowed = null) {
  const t0 = performance.now();
  let queryVec = null, mode = "keyword";
  if (meaning.status.state === "ready" && ctx.index.vecs) {
    try { queryVec = await meaning.embed(q); mode = "keyword + meaning"; } catch (_) { queryVec = null; }
  }
  const out = search(ctx.index, q, { queryVec, allowed });
  return { ...out, ms: performance.now() - t0 };
}

function searchBox(ctx, value = "", { autofocus = false } = {}) {
  const input = h("input", { type: "search", name: "q", value, placeholder: "Find a conversation, idea or moment…", autocomplete: "off", "aria-label": "Search your recordings", enterkeyhint: "search" });
  const go = (q) => { q = q.trim(); if (!q) return; location.hash = `#/search?q=${encodeURIComponent(q)}`; };
  input.addEventListener("focus", () => ctx.startMeaning());
  const form = h("form", { class: "searchbox", role: "search", onsubmit: (e) => { e.preventDefault(); go(input.value); } },
    h("span", { class: "ico" }, icons.search(20)), input, h("button", { type: "submit", class: "primary" }, "Search"));
  if (autofocus) queueMicrotask(() => input.focus());
  return { form, input, go };
}

function examples() {
  return h("div", { class: "tryline" }, h("span", { class: "eyebrow" }, "Try"),
    h("div", { class: "tries" }, EXAMPLES.map((q) => h("a", { class: "try", href: `#/search?q=${encodeURIComponent(q)}` }, q))));
}

// ---------- Library ----------
const prefs = { topic: null, month: null, sort: "newest" };

export function libraryView(ctx, params) {
  const tag = params.get("tag");
  const recs = ctx.lib.recordings;
  const banner = store.get("kasa-demo-banner") === "1" ? null : h("div", { class: "banner", role: "note" },
    h("span", {}, icons.info(16)), h("p", {}, h("strong", {}, "Sample library. "), "Every recording here is fictional: scripts written for this demo and spoken by synthetic voices. Nothing is yours, and nothing is saved."),
    h("button", { type: "button", class: "ghost icon-btn", "aria-label": "Dismiss this notice", onclick: (e) => { store.set("kasa-demo-banner", "1"); e.currentTarget.closest(".banner").remove(); } }, icons.x(14)));
  const sb = searchBox(ctx);
  const listBox = h("div", {});
  const topics = [...new Set(recs.map((r) => r.topic))];
  const months = [...new Set(recs.map((r) => monthKey(r.recordedAt)))].sort().reverse();

  const chip = (label, active, on) => h("button", { type: "button", class: "chip" + (active ? " on" : ""), "aria-pressed": String(active), onclick: on }, label);
  const controls = h("div", { class: "filters" });
  function drawControls() {
    const month = h("select", { "aria-label": "Month", onchange: (e) => { prefs.month = e.target.value || null; draw(); } },
      h("option", { value: "" }, "Any month"), months.map((m) => h("option", { value: m, selected: prefs.month === m }, monthText(m))));
    const sort = h("select", { "aria-label": "Sort", onchange: (e) => { prefs.sort = e.target.value; draw(); } },
      [["newest", "Newest first"], ["oldest", "Oldest first"], ["longest", "Longest first"], ["shortest", "Shortest first"]].map(([v, t]) => h("option", { value: v, selected: prefs.sort === v }, t)));
    put(controls,
      h("div", { class: "chips", role: "group", "aria-label": "Topic" }, chip("All", !prefs.topic, () => { prefs.topic = null; draw(); }),
        topics.map((t) => chip(t, prefs.topic === t, () => { prefs.topic = prefs.topic === t ? null : t; draw(); }))),
      h("div", { class: "selects" }, tag ? h("a", { class: "pill", href: "#/", "aria-label": `Remove tag filter ${tag}` }, `Tag: ${tag} `, icons.x(12)) : null, month, sort));
  }

  function draw() {
    drawControls();
    let list = recs.filter((r) => (!prefs.topic || r.topic === prefs.topic) && (!prefs.month || monthKey(r.recordedAt) === prefs.month) && (!tag || r.tags.includes(tag)));
    const by = { newest: (a, b) => b.recordedAt.localeCompare(a.recordedAt), oldest: (a, b) => a.recordedAt.localeCompare(b.recordedAt), longest: (a, b) => b.durationS - a.durationS, shortest: (a, b) => a.durationS - b.durationS }[prefs.sort];
    list = [...list].sort(by);
    if (!list.length) { put(listBox, h("div", { class: "empty" }, h("p", {}, "No recordings match these filters."), h("button", { type: "button", class: "ghost", onclick: () => { prefs.topic = prefs.month = null; location.hash = "#/"; draw(); } }, "Clear filters"))); return; }
    const grouped = prefs.sort === "newest" || prefs.sort === "oldest";
    const rows = []; let last = null;
    for (const r of list) {
      const key = monthKey(r.recordedAt);
      if (grouped && key !== last) { rows.push(h("li", { class: "month" }, h("h3", {}, monthText(key)))); last = key; }
      rows.push(h("li", {}, recordingRow(r)));
    }
    put(listBox, h("ul", { class: "rows" }, rows));
  }
  draw();

  return h("div", { class: "page" },
    banner,
    h("section", { class: "hero", "aria-label": "Search" },
      h("p", { class: "eyebrow" }, "A personal audio library · sample demo"),
      h("h1", {}, "Your memories, rediscovered."),
      h("p", { class: "lede" }, "Search what you said, not what you named the file. Open a result and play the exact moment."),
      sb.form, examples()),
    h("section", { "aria-label": "Recordings" },
      h("div", { class: "sechead" }, h("h2", { class: "eyebrow ul" }, "Recordings"), h("span", { class: "small muted" }, plural(recs.length, "fictional recording"))),
      controls, listBox));
}

function recordingRow(r) {
  return h("a", { class: "row", href: `#/r/${r.id}` },
    h("span", { class: "row-main" },
      h("span", { class: "row-title" }, r.title),
      h("span", { class: "row-sub" }, r.summary)),
    h("span", { class: "row-meta" },
      h("span", { class: "chipline" }, r.topic),
      h("span", {}, dateText(r.recordedAt), " · ", lengthText(r.durationS)),
      h("span", { class: "orig", title: "The original file name" }, r.file)));
}

// ---------- Search results ----------
function highlight(text, matched) {
  const stems = new Set(matched.map((w) => stem(w.toLowerCase())));
  const parts = [];
  for (const piece of text.split(/([\p{L}\p{N}’']+)/u)) {
    if (!piece) continue;
    const base = words(piece)[0];
    parts.push(base && stems.has(stem(base)) ? h("mark", {}, piece) : piece);
  }
  return parts;
}

export function searchView(ctx, params) {
  const q = (params.get("q") || "").trim();
  const sb = searchBox(ctx, q, { autofocus: !q });
  const status = h("div", { class: "searchstatus", role: "status", "aria-live": "polite" });
  const out = h("div", {});
  let alive = true, seq = 0;

  async function run() {
    if (!q) { put(out, examples()); return; }
    const my = ++seq;
    const res = await runSearch(ctx, q);
    if (!alive || my !== seq) return;
    const ms = Math.round(res.ms);
    const m = meaning.status;
    put(status,
      h("span", {}, res.results.length ? `${plural(res.results.length, "recording")} · ${res.mode} · ${ms} ms` : `No matches · ${res.mode} · ${ms} ms`),
      m.state === "loading" ? h("span", { class: "meaning" }, ` Meaning search is loading (${Math.round(m.progress * 100)}%). Results will improve when it is ready.`) : null,
      m.state === "error" ? h("span", { class: "meaning warn" }, " Meaning search couldn't load here, so this used keywords only.") : null);
    if (!res.results.length) {
      put(out, h("div", { class: "empty" },
        h("h2", {}, "Nothing in this library matches that."),
        h("p", {}, `The demo only searches its ${ctx.lib.recordings.length} fictional recordings, and it won't make anything up. Try fewer or different words, or one of these:`),
        examples()));
      return;
    }
    put(out, h("ol", { class: "results" }, res.results.map((r, i) => resultCard(ctx, r, i))));
  }
  const unsub = meaning.subscribe((s) => { if (s.state === "ready" || s.state === "loading" || s.state === "error") run(); });
  ctx.startMeaning();
  run();
  const view = h("div", { class: "page" },
    h("div", { class: "sechead" }, h("h1", { class: "h1s" }, q ? `Results for “${q}”` : "Search")),
    sb.form, status, out);
  view.cleanup = () => { alive = false; unsub(); };
  return view;
}

function resultCard(ctx, res, i) {
  const r = res.recording;
  return h("li", { class: "result" },
    h("div", { class: "result-head" },
      h("a", { class: "result-title", href: `#/r/${r.id}` }, r.title),
      h("div", { class: "result-meta" }, `${dateText(r.recordedAt)} · ${lengthText(r.durationS)} · ${r.topic}`)),
    h("p", { class: "why" }, h("span", { class: "eyebrow" }, "Why it matched"), " ", res.why),
    h("ul", { class: "excerpts" }, res.segments.map((s) => h("li", {},
      h("button", { type: "button", class: "t", title: `Play from ${clock(s.start)}`, "aria-label": `Play from ${clock(s.start)}`, onclick: () => player.load(r, { t: s.start, play: true }) }, icons.play(11), " ", clock(s.start)),
      h("span", { class: "quote" }, "“", highlight(s.text, s.matched.length ? s.matched : []), "”")))),
    h("div", { class: "result-foot" }, h("a", { class: "link", href: `#/r/${r.id}?t=${res.segments[0].start.toFixed(2)}` }, "Open recording at ", clock(res.segments[0].start), " →")));
}

// ---------- Recording ----------
export function recordingView(ctx, id, params) {
  const r = ctx.lib.recordings.find((x) => x.id === id);
  if (!r) return h("div", { class: "page" }, h("div", { class: "empty" }, h("h2", {}, "That recording isn't in the sample library."), h("a", { class: "link", href: "#/" }, "← Back to the library")));
  const startT = params.has("t") ? Number(params.get("t")) : null;
  const card = playerCard(r);
  const rows = r.segments.map((s, i) => h("li", { class: "seg", id: `seg-${i}` },
    h("button", { type: "button", class: "t", "aria-label": `Play from ${clock(s.start)}: ${s.text}`, onclick: () => player.load(r, { t: s.start, play: true }) }, clock(s.start)),
    h("span", { class: "segtext" }, s.speaker ? h("span", { class: "spk" }, s.speaker) : null, s.text)));
  const segList = h("ol", { class: "segs" }, rows);
  const related = (r.related || []).map((rid) => ctx.lib.recordings.find((x) => x.id === rid)).filter(Boolean);

  let active = -1, view_mounted = null;
  const unsub = player.subscribe((s) => {
    card.update(s);
    if (s.rec?.id !== r.id) { if (active >= 0) rows[active].classList.remove("now"); active = -1; return; }
    const i = r.segments.findIndex((x) => s.time >= x.start && s.time < x.end + 0.25);
    const idx = i < 0 ? r.segments.findLastIndex((x) => s.time >= x.start) : i;
    if (idx !== active) {
      if (active >= 0) rows[active].classList.remove("now");
      active = idx;
      if (idx >= 0) { rows[idx].classList.add("now"); if (s.playing) scrollIntoBox(segList, rows[idx]); }
    }
  });

  if (startT !== null && isFinite(startT)) {
    player.load(r, { t: startT, play: true });
    const i = r.segments.findLastIndex((x) => startT + 0.3 >= x.start);
    if (i >= 0) { rows[i].classList.add("target"); view_mounted = () => rows[i].scrollIntoView({ block: "center" }); }
  } else if (player.current?.id !== r.id) {
    player.load(r, { t: 0, play: false });
  }

  const view = h("div", { class: "page rec" },
    h("a", { class: "back", href: "#/" }, icons.back(14), " Library"),
    h("div", { class: "rec-head" },
      h("div", { class: "chipline" }, r.topic),
      h("h1", {}, r.title),
      h("p", { class: "muted" }, `${dateText(r.recordedAt)} · ${lengthText(r.durationS)}`)),
    h("div", { class: "rec-grid" },
      h("div", { class: "rec-main" },
        card,
        h("section", { class: "pcard", "aria-labelledby": "tr-h" },
          h("div", { class: "cardhead" }, h("h2", { id: "tr-h" }, "Transcript"),
            h("span", { class: "tag-src", title: "These are the exact words spoken in the audio. The demo's transcripts were prepared from the scripts, not measured transcription, so no accuracy claim is made." }, "Source · prepared from the script")),
          segList)),
      h("aside", { class: "rec-side" },
        h("section", { class: "pcard" },
          h("div", { class: "cardhead" }, h("h2", {}, "Summary"), h("span", { class: "tag-gen", title: "In the full app, Claude writes the title, summary and tags from the transcript. In this demo they were written for the sample recordings." }, "Generated · written for the demo")),
          h("p", { class: "summary" }, r.summary),
          h("div", { class: "tagchips" }, r.tags.map((t) => h("a", { class: "tag", href: `#/?tag=${encodeURIComponent(t)}` }, t)))),
        h("section", { class: "pcard" },
          h("h2", {}, "Original file"),
          h("p", { class: "muted small" }, "The name this recording had before the app gave it a title:"),
          h("p", { class: "orig-big" }, r.file)),
        related.length ? h("section", { class: "pcard" },
          h("h2", {}, "Related recordings"),
          h("ul", { class: "relist" }, related.map((x) => h("li", {}, h("a", { href: `#/r/${x.id}` }, h("span", { class: "rt" }, x.title), h("span", { class: "muted small" }, `${dateText(x.recordedAt)} · ${lengthText(x.durationS)}`)))))) : null)));
  view.cleanup = unsub;
  view.mounted = () => view_mounted?.();
  return view;
}

// Scroll only the transcript box (not the page) so the active line stays visible.
function scrollIntoBox(box, el) {
  const top = el.offsetTop - box.offsetTop - box.clientHeight / 3;
  box.scrollTo({ top: Math.max(0, top), behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
}

// ---------- About ----------
export function aboutView() {
  const row = (a, b, c) => h("tr", {}, h("th", { scope: "row" }, a), h("td", {}, b), h("td", {}, c));
  return h("div", { class: "page prose" },
    h("p", { class: "eyebrow" }, "About"),
    h("h1", {}, "Making memories searchable"),
    h("p", { class: "lede" }, "I wanted to search my voice memos the way I search my photos."),
    h("p", {}, "A personal frustration with rediscovering older audio recordings inspired me to explore how transcription, summarization and intelligent search could make personal audio more accessible."),
    h("p", {}, "Kasa Adaka (Twi for “talk box”) is a local-first intelligent audio library that helps turn poorly labeled recordings into an organized, searchable collection. This web demo offers a quick way to experience the idea through fictional sample recordings, without installing the original application."),
    h("p", {}, "This project also reflects my interest in how AI can shorten the distance between a personal problem and a working product. I used AI throughout development while directing the product choices, designing the experience and reviewing what was built."),
    h("p", { class: "links" }, h("a", { class: "primary linkbtn", href: "#/" }, "Try the demo"), h("a", { class: "ghost linkbtn", href: REPO, rel: "noopener" }, "View the original repository"), h("a", { class: "ghost linkbtn", href: PORTFOLIO, rel: "noopener" }, "Michael Quansah's portfolio")),

    h("h2", {}, "How this demo differs from the real app"),
    h("div", { class: "tablewrap" }, h("table", {},
      h("thead", {}, h("tr", {}, h("th", {}, ""), h("th", {}, "The real app (local-first)"), h("th", {}, "This web demo"))),
      h("tbody", {},
        row("Recordings", "Your own, imported from Voice Memos on your Mac.", "11 fictional recordings, scripts written for the demo, spoken by synthetic voices."),
        row("Where it runs", "On your computer. Audio never leaves it.", "A public web page. The sample files are static."),
        row("Transcripts", "Made on your device by a speech model (Whisper).", "Prepared from the scripts. No transcription accuracy is claimed."),
        row("Titles, summaries, tags", "Written by Claude from the transcript text.", "Written for the demo. Not produced live."),
        row("Search", "Keywords plus meaning search on your computer, optionally a Claude-parsed question.", "Keywords plus meaning search, run in your browser. No AI service is called."),
        row("Uploads and accounts", "Not needed.", "Not available. No sign-up, no uploads.")))),

    h("h2", {}, "Privacy: what is processed where"),
    h("ul", {}, [
      "Your searches are processed in your browser. The search model is served from this site and runs on your device; your query text is not sent to any AI service and is not stored by the demo.",
      "The demo has no accounts, no uploads, no cookies and no analytics. It remembers only whether you dismissed the sample-library notice, in your browser's local storage.",
      "The page is hosted on Vercel, which, like any web host, keeps ordinary request logs (such as IP address and the files requested). Those are the host's, not the demo's.",
      "No personal recordings are used anywhere in this demo.",
    ].map((t) => h("li", {}, t))),
    h("p", { class: "muted small" }, "Independent product exploration using fictional sample audio. Not affiliated with or endorsed by Apple."));
}

// ---------- Evaluation ----------
export function evaluationView(ctx) {
  const wrap = h("div", { class: "page prose" });
  const live = h("div", {});
  const pct = (x) => (x === null || x === undefined ? "n/a" : `${Math.round(x * 100)}%`);
  const tiles = (s) => h("div", { class: "stats" }, [
    ["Recall@3", pct(s.recallAt3), "of the relevant recordings found in the top 3 (capped at 3)"],
    ["Any relevant in top 3", pct(s.hitAt3), "queries with at least one relevant recording in the top 3"],
    ["Precision@3", pct(s.precisionAt3), "of the top 3 results that were relevant"],
    ["Likely match ranked first", pct(s.primaryFirst), "queries where the recording most people would mean came first"],
    ["Mean reciprocal rank", s.mrr === null ? "n/a" : s.mrr.toFixed(2), "1.0 = a relevant recording was always first"],
    ["No-evidence queries handled", pct(s.abstainCorrect), "correctly returned nothing"],
    s.latencyMs ? ["Search time", `${Math.round(s.latencyMs.median)} ms median`, `${Math.round(s.latencyMs.p95)} ms at the 95th percentile`] : null,
  ].filter(Boolean).map(([k, v, d]) => h("div", { class: "stat" }, h("div", { class: "k" }, k), h("div", { class: "v" }, v), h("div", { class: "d" }, d))));

  const table = (rows) => h("div", { class: "tablewrap" }, h("table", { class: "evtable" },
    h("thead", {}, h("tr", {}, ["Query", "Kind", "Set", "Top 3 returned", "Expected", "Result"].map((x) => h("th", {}, x)))),
    h("tbody", {}, rows.map((r) => h("tr", { class: r.ok ? "ok" : "bad" },
      h("td", {}, r.q), h("td", {}, r.kind), h("td", {}, r.split), h("td", {}, r.returned.length ? r.returned.join(", ") : "nothing"),
      h("td", {}, r.abstain ? "nothing" : r.relevant.join(", ")), h("td", {}, r.ok ? "pass" : "miss"))))));

  const section = (title, data, note) => h("section", {}, h("h2", {}, title), note ? h("p", { class: "muted" }, note) : null,
    tiles(data.overall),
    h("p", { class: "small muted" }, ["exact", "paraphrase", "ambiguous", "no-evidence"].filter((k) => data.byKind[k]).map((k) => `${k}: ${data.byKind[k].queries} queries, ${k === "no-evidence" ? `${pct(data.byKind[k].abstainCorrect)} correct` : `${pct(data.byKind[k].hitAt3)} found`}`).join("  ·  ")),
    h("p", { class: "small muted" }, "Tuning set vs held-out set: ", ["dev", "test"].filter((k) => data.bySplit[k]).map((k) => `${k} (${data.bySplit[k].queries} queries): recall@3 ${pct(data.bySplit[k].recallAt3)}, no-evidence ${pct(data.bySplit[k].abstainCorrect)}`).join("  ·  ")),
    table(data.rows));

  const stored = h("div", {});
  fetch("data/eval-results.json").then((r) => (r.ok ? r.json() : Promise.reject())).then((d) => {
    put(stored, section(`Results recorded at build time`, d, `Run with the real embedding model in Node. Implementation: ${d.implementation}. Run on ${d.date}. ${d.queries} labeled queries over ${d.recordings} recordings.`));
  }).catch(() => put(stored, h("p", { class: "muted" }, "No recorded build-time results are published with this build.")));

  const btn = h("button", { type: "button", class: "primary", onclick: async () => {
    btn.disabled = true; put(live, h("p", { class: "muted", role: "status" }, "Running every labeled query in your browser…"));
    try {
      await ctx.startMeaning(); // wait for the model so the run uses the same path as real searches
      const queries = await fetch("data/eval-queries.json").then((r) => r.json());
      const res = await runEval(queries.queries, (q) => runSearch(ctx, q));
      put(live, section(`Live run in your browser (${meaning.status.state === "ready" ? "keyword + meaning" : "keyword only"})`, res, "Measured just now on this device, so the search times are real for your machine."));
    } catch (e) { put(live, h("p", { class: "warn", role: "alert" }, `The live run failed: ${e.message || e}`)); }
    btn.disabled = false;
  } }, "Run the evaluation in my browser");

  put(wrap,
    h("p", { class: "eyebrow" }, "Evaluation"),
    h("h1", {}, "How well does search work?"),
    h("p", { class: "lede" }, "A fixed set of labeled questions is run through the same search the page uses. The question is whether the right recording shows up, not whether the answer sounds plausible."),
    h("div", { class: "limits" },
      h("h2", {}, "Known limitations"),
      h("ul", {}, [
        "The sample library has only 11 recordings and the questions were written by the person who wrote the recordings. Scores are therefore optimistic. This is a sanity check and a regression test, not an independent benchmark.",
        "Some questions were used to choose the similarity cut-off (the “dev” set); the rest were held out (the “test” set). Both are reported.",
        "Timestamps are exact by construction: each sentence was synthesized as its own clip and the clips were joined. That is not a test of transcription accuracy, which this demo does not claim.",
        "Search can return a loosely related recording for a question that has no real answer in the library (see the no-evidence rows marked “miss”). Those queries were held out, so they were not used to tune it.",
        "Not yet measured: a user test of how quickly real people find a target recording, and search latency across browsers and phones.",
      ].map((t) => h("li", {}, t)))),
    stored,
    h("section", {}, h("h2", {}, "Run it yourself"), btn, live));
  return wrap;
}
