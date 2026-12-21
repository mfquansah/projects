// Small DOM helpers and formatters. No framework.
export const $ = (sel, root = document) => root.querySelector(sel);

export function h(tag, attrs, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs || {})) {
    if (v === null || v === undefined || v === false) continue;
    if (k === "class") el.className = v;
    else if (k === "value") el.value = v;
    else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
    else el.setAttribute(k, v === true ? "" : v);
  }
  for (const kid of kids.flat(Infinity)) if (kid !== null && kid !== undefined && kid !== false) el.append(kid.nodeType ? kid : document.createTextNode(String(kid)));
  return el;
}
export function put(el, ...kids) {
  el.replaceChildren(...kids.flat(Infinity).filter((k) => k !== null && k !== undefined && k !== false));
  return el;
}

const NS = "http://www.w3.org/2000/svg";
export function svg(paths, { size = 18, fill = false, stroke = 1.8 } = {}) {
  const s = document.createElementNS(NS, "svg");
  s.setAttribute("width", size); s.setAttribute("height", size); s.setAttribute("viewBox", "0 0 24 24"); s.setAttribute("aria-hidden", "true");
  s.setAttribute("fill", fill ? "currentColor" : "none");
  if (!fill) { s.setAttribute("stroke", "currentColor"); s.setAttribute("stroke-width", stroke); s.setAttribute("stroke-linecap", "round"); s.setAttribute("stroke-linejoin", "round"); }
  for (const d of [].concat(paths)) { const p = document.createElementNS(NS, "path"); p.setAttribute("d", d); s.append(p); }
  return s;
}
export const icons = {
  play: (n = 18) => svg("M6 3.5v17l14-8.5z", { size: n, fill: true }),
  pause: (n = 18) => svg(["M7 4h3.5v16H7z", "M13.5 4H17v16h-3.5z"], { size: n, fill: true }),
  back10: (n = 22) => svg(["M3.5 5v5h5", "M4.2 10A8 8 0 114 14"], { size: n, stroke: 1.8 }),
  fwd10: (n = 22) => svg(["M20.5 5v5h-5", "M19.8 10A8 8 0 1020 14"], { size: n, stroke: 1.8 }),
  library: (n = 18) => svg(["M4 5h16", "M4 12h16", "M4 19h16"], { size: n }),
  search: (n = 18) => svg(["M10.5 18a7.5 7.5 0 100-15 7.5 7.5 0 000 15z", "M16 16l5 5"], { size: n }),
  check: (n = 18) => svg(["M4 12.5l5 5L20 6.5"], { size: n }),
  info: (n = 18) => svg(["M12 21a9 9 0 100-18 9 9 0 000 18z", "M12 11v5", "M12 7.5v.01"], { size: n }),
  lock: (n = 16) => svg(["M6 11h12v9H6z", "M8.5 11V8a3.5 3.5 0 017 0v3"], { size: n }),
  back: (n = 16) => svg(["M15 5l-7 7 7 7"], { size: n }),
  x: (n = 14) => svg(["M6 6l12 12", "M18 6L6 18"], { size: n }),
};

export function clock(s) {
  if (s === null || s === undefined || !isFinite(s)) return "–:––";
  s = Math.max(0, Math.round(s));
  const m = Math.floor(s / 60), sec = s % 60;
  return `${m}:${String(sec).padStart(2, "0")}`;
}
export function lengthText(s) {
  s = Math.round(s);
  if (s < 60) return `${s} sec`;
  const m = Math.floor(s / 60), sec = s % 60;
  return sec && m < 10 ? `${m} min ${sec} sec` : `${m} min`;
}
export function dateText(iso, { year = true } = {}) {
  const d = new Date(iso);
  return d.toLocaleDateString("en-GB", { day: "numeric", month: "short", ...(year ? { year: "numeric" } : {}) });
}
export function monthKey(iso) { return iso.slice(0, 7); }
export function monthText(key) { const [y, m] = key.split("-"); return new Date(Number(y), Number(m) - 1, 1).toLocaleDateString("en-GB", { month: "long", year: "numeric" }); }
export const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;
