// Kasa Adaka web demo: shell, data loading and routing.
import { h, put, icons, $ } from "./util.js";
import { buildIndex } from "./search.js";
import { meaning } from "./model.js";
import { mountBar } from "./player.js";
import { libraryView, searchView, recordingView, aboutView, collectionList } from "./views.js";

const LOGO = `<svg class="logo-icon" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" role="img" aria-label="Kasa Adaka">
<rect x="3" y="3" width="58" height="58" fill="none" rx="13" stroke="#26323C" stroke-width="3.5"/>
<rect x="14" y="23" width="6" height="18" fill="#1E8A5C" rx="3"/><rect x="24" y="13" width="6" height="38" fill="#EDB231" rx="3"/>
<rect x="34" y="16" width="6" height="32" fill="#D2432B" rx="3"/><rect x="44" y="26" width="6" height="12" fill="#EDB231" rx="3"/></svg>
<svg class="logo-word" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 116 76" aria-hidden="true">
<text x="0" y="36" textLength="116" lengthAdjust="spacing" font-family="'Sora', system-ui, sans-serif" font-weight="700" font-size="46" fill="#26323C">kasa</text>
<text x="0" y="76" textLength="116" lengthAdjust="spacing" font-family="'Sora', system-ui, sans-serif" font-weight="300" font-size="38" fill="#26323C">adaka</text></svg>`;

import { LIVE_DEMO_URL } from "./config.js";
import { REPO } from "./views.js";

const main = $("#main"), side = $("#side");
const ctx = { lib: null, index: null, startMeaning: () => Promise.resolve(false) };

const activeCollection = (route) => route === "library" && /^#\/?\?/.test(location.hash) ? new URLSearchParams(location.hash.split("?")[1]).get("c") : null;

function collectionsNav(route) {
  const active = activeCollection(route);
  return h("div", { class: "cols" }, h("p", { class: "eyebrow" }, "Collections"),
    collectionList(ctx.lib).map((c) => h("a", { href: `#/?c=${encodeURIComponent(c.topic)}`, "aria-current": active === c.topic ? "page" : null },
      h("span", { class: "name" }, c.name), h("span", { class: "c" }, c.count))));
}

function nav(route) {
  const items = [["#/about", "About", icons.info, "about"], ["#/", "Library", icons.library, "library"], ["#/search", "Search", icons.search, "search"]];
  const brand = h("a", { class: "brand", href: "#/", "aria-label": "Kasa Adaka, home" }); brand.innerHTML = LOGO;
  put(side, brand,
    h("nav", { class: "nav", "aria-label": "Main" }, items.map(([href, label, icon, key]) =>
      h("a", { href, "aria-current": route === key && !(key === "library" && activeCollection(route)) ? "page" : null }, h("span", { class: "ico" }, icon(18)), label))),
    ctx.lib ? collectionsNav(route) : null,
    h("div", { class: "grow" }),
    h("a", { class: "ghost gh-link", href: REPO, target: "_blank", rel: "noopener" }, "Explore the full project on GitHub ↗"),
    LIVE_DEMO_URL ? h("a", { class: "primary tryit", href: LIVE_DEMO_URL, rel: "noopener" }, "Try it with your own audio ↗") : null,
    h("p", { class: "privacy" }, h("span", { class: "ico" }, icons.lock(16)), "Fictional sample recordings. Searches run in your browser and aren't stored."));
}

let current = null;
let currentKey = "library";
window.addEventListener("collection-change", () => nav(currentKey));
function parse() {
  const raw = location.hash.replace(/^#/, "") || "/";
  const [path, query = ""] = raw.split("?");
  return { path, params: new URLSearchParams(query) };
}

function route() {
  if (!ctx.lib) return;
  if (current?.cleanup) { try { current.cleanup(); } catch (_) { /* ignore */ } }
  const { path, params } = parse();
  let view, key = "library";
  if (path.startsWith("/r/")) view = recordingView(ctx, path.slice(3), params);
  else if (path === "/search") { key = "search"; view = searchView(ctx, params); }
  else if (path === "/about") { key = "about"; view = aboutView(); }
  else view = libraryView(ctx, params);
  currentKey = key;
  nav(key);
  put(main, view);
  current = view;
  view.mounted?.();
  document.title = { library: "Kasa Adaka demo: your memories, rediscovered", search: "Search · Kasa Adaka demo", about: "About · Kasa Adaka demo" }[key];
  if (path.startsWith("/r/")) { const r = ctx.lib.recordings.find((x) => x.id === path.slice(3)); if (r) document.title = `${r.title} · Kasa Adaka demo`; }
  if (!params.has("t")) window.scrollTo(0, 0);
  main.focus({ preventScroll: true });
}

async function start() {
  put(main, h("p", { class: "muted", role: "status" }, "Loading the sample library…"));
  nav("library");
  try {
    const res = await fetch("data/library.json");
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    ctx.lib = await res.json();
    ctx.index = buildIndex(ctx.lib);
  } catch (e) {
    put(main, h("div", { class: "empty", role: "alert" }, h("h2", {}, "The sample library couldn't be loaded."), h("p", { class: "muted" }, String(e.message || e)),
      h("button", { type: "button", class: "primary", onclick: () => location.reload() }, "Try again")));
    return;
  }
  ctx.startMeaning = () => (ctx.lib.embedding ? meaning.load(ctx.index, ctx.lib) : Promise.resolve(false));
  mountBar($("#bar"));
  window.addEventListener("hashchange", route);
  route();
}
start();
