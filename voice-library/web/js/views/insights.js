// Insights: a calm page of numbers and bar charts about the whole library. Every bar opens the All recordings list
// already filtered to exactly that bar (a month, an hour of day, a length, a sound). Numbers only: no titles or text here.
import { h, api, plural, soundWord } from "../util.js";

const MONTH_ABBR = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const MONTH_FULL = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
const hourWord = (n) => (n === 0 ? "12 am" : n < 12 ? `${n} am` : n === 12 ? "12 pm" : `${n - 12} pm`);
const lastDay = (ym) => { const [y, m] = ym.split("-").map(Number); return new Date(y, m, 0).getDate(); };

function durText(s) {
  if (s === null || s === undefined) return "—";
  if (s < 60) return `${Math.round(s)} sec`;
  const m = Math.round(s / 60);
  return m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${m % 60} min`;
}

// A vertical bar chart. items: [{ value, href, title, tick, tick2 }]. Bars with a value are links; empty ones are a thin line.
function barChart({ items, showValues = false, height = 170, label }) {
  const max = Math.max(1, ...items.map((i) => i.value));
  const plot = h("div", { class: "plot", style: `height:${height}px`, role: "list", "aria-label": label },
    items.map((it) => {
      const bar = it.value
        ? h("a", { class: "bar", href: it.href, title: it.title, "aria-label": it.title, style: `height:${Math.max(4, (it.value / max) * 100)}%` })
        : h("span", { class: "bar zero", title: it.title, "aria-hidden": "true" });
      return h("div", { class: "bc", role: "listitem" }, showValues ? h("span", { class: "bv" }, it.value) : null, bar);
    }));
  const ticks = h("div", { class: "ticks", "aria-hidden": "true" },
    items.map((it) => h("div", { class: "xl" }, it.tick ? h("span", { class: "xl1" }, it.tick) : null, it.tick2 ? h("span", { class: "xl2" }, it.tick2) : null)));
  return h("div", { class: "chart" }, plot, ticks);
}

function card(title, note, body, cls = "") {
  return h("section", { class: `pcard icard ${cls}` }, h("div", { class: "chrow" }, h("h2", { class: "ch" }, title), note ? h("span", { class: "small" }, note) : null), body);
}

export async function insights({ main }) {
  let d;
  try { d = await api("/api/insights"); }
  catch (err) { main.append(h("div", { class: "col" }, h("div", { class: "empty" }, err.message))); return; }

  const root = h("div", { class: "col listpage" },
    h("div", { class: "listhead" }, h("div", {}, h("h1", { class: "listh1" }, "Insights"),
      h("p", { class: "subtitle" }, d.total ? `${plural(d.total, "recording")}, at a glance. Click any bar to see those recordings.` : "Nothing to show yet."))));
  main.append(root);
  if (!d.total) {
    root.append(h("div", { class: "empty" }, "Import some recordings and this page will fill in. ", h("a", { class: "link", href: "#/import" }, "Go to Import")));
    return;
  }

  // headline numbers
  root.append(h("div", { class: "stats" },
    [["Recordings", String(d.total)], ["Time recorded", durText(d.total_s)], ["Average length", durText(d.average_s)], ["Longest", durText(d.longest_s)]]
      .map(([k, v]) => h("div", { class: "stat" }, h("span", { class: "sv" }, v), h("span", { class: "sk" }, k)))));

  // by month
  const many = d.months.length > 14;
  const peakMonth = Math.max(0, ...d.months.map((m) => m.count));
  const monthItems = d.months.map((m, i) => {
    const [y, mo] = m.month.split("-").map(Number);
    const first = i === 0 || mo === 1;
    return { value: m.count, href: `#/all?from=${m.month}-01&to=${m.month}-${String(lastDay(m.month)).padStart(2, "0")}&src=insights`,
      title: `${MONTH_FULL[mo - 1]} ${y}: ${plural(m.count, "recording")}`,
      tick: many ? (first ? String(y) : "") : MONTH_ABBR[mo - 1], tick2: !many && first ? String(y) : "" };
  });
  root.append(card("Recordings by month", d.months.length ? `Busiest month: ${peakMonth}` : "", d.months.length
    ? barChart({ items: monthItems, label: "Recordings by month", height: 190 }) : h("p", { class: "muted" }, "No recordings have a date yet.")));

  // time of day + length, side by side
  const hourItems = d.hours_of_day.map((n, hr) => ({ value: n, href: `#/all?hour=${hr}&src=insights`, title: `Around ${hourWord(hr)}: ${plural(n, "recording")}`,
    tick: hr % 6 === 0 ? (hr === 12 ? "noon" : hourWord(hr)) : "" }));
  const lenItems = d.lengths.map((l) => ({ value: l.count, href: `#/all?len=${l.key}&src=insights`, title: `${l.label}: ${plural(l.count, "recording")}`, tick: l.label }));
  root.append(h("div", { class: "igrid" },
    card("Time of day", "When you tend to record", barChart({ items: hourItems, label: "Recordings by hour of day" })),
    card("How long they are", d.without_length ? `${d.without_length} with no length` : "", barChart({ items: lenItems, showValues: true, label: "Recordings by length" }))));

  // sounds
  const maxSound = Math.max(1, ...d.sounds.map((x) => x.count));
  const unchecked = d.sounds_total - d.sounds_checked;
  root.append(card("Sounds heard", d.sounds_checked ? `Checked ${d.sounds_checked} of ${d.sounds_total}` : "",
    d.sounds.length
      ? h("div", { class: "srows" }, d.sounds.map((x) => h("a", { class: "srow", href: `#/all?sound=${encodeURIComponent(x.label)}&src=insights`,
          title: `${soundWord(x.label)}: ${plural(x.count, "recording")}` },
          h("span", { class: "sl" }, soundWord(x.label)), h("span", { class: "st" }, h("i", { style: `width:${Math.max(3, (x.count / maxSound) * 100)}%` })), h("span", { class: "sn" }, x.count))))
      : h("p", { class: "muted" }, d.sounds_checked ? "No laughing, crying or babbling heard yet." : "Sounds haven't been checked yet. In Terminal: python -m vl.cli sounds"),
    "isounds"));
  if (d.sounds.length && unchecked > 0) root.append(h("p", { class: "small foot" }, `${plural(unchecked, "recording")} haven't been checked for sounds yet, so these counts may grow.`));

  const notes = [];
  if (d.undated) notes.push(`${plural(d.undated, "recording")} with no date aren't in the by-month and time-of-day charts.`);
  if (notes.length) root.append(h("p", { class: "small foot" }, notes.join(" ")));
}
