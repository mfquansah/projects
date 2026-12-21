// One shared <audio> element so playback keeps going while you move around the library.
import { h, put, icons, clock } from "./util.js";

const audio = new Audio();
audio.preload = "metadata";
const listeners = new Set();
const state = { rec: null, error: null, pendingT: null };

const snapshot = () => ({
  rec: state.rec, error: state.error, playing: !audio.paused && !audio.ended,
  time: audio.currentTime || 0, duration: isFinite(audio.duration) && audio.duration > 0 ? audio.duration : state.rec?.durationS || 0,
});
const emit = () => { const s = snapshot(); listeners.forEach((fn) => fn(s)); };
for (const ev of ["play", "pause", "ended", "timeupdate", "loadedmetadata", "durationchange", "seeked"]) audio.addEventListener(ev, emit);
audio.addEventListener("loadedmetadata", () => {
  if (state.pendingT !== null) { audio.currentTime = Math.min(state.pendingT, audio.duration || state.pendingT); state.pendingT = null; }
});
audio.addEventListener("error", () => { state.error = "This recording's audio couldn't be loaded."; emit(); });
audio.addEventListener("canplay", () => { if (state.error) { state.error = null; emit(); } });

export const player = {
  get current() { return state.rec; },
  subscribe(fn) { listeners.add(fn); fn(snapshot()); return () => listeners.delete(fn); },
  /** Load a recording (if it isn't loaded already), optionally jump to `t` seconds and play. */
  load(rec, { t = null, play = false } = {}) {
    if (state.rec?.id !== rec.id || state.error) {
      state.rec = rec; state.error = null; state.pendingT = t;
      audio.src = rec.audio;
    } else if (t !== null) {
      audio.currentTime = t;
    }
    if (t !== null && audio.readyState >= 1) { audio.currentTime = t; state.pendingT = null; }
    if (play) audio.play().catch((e) => { if (e.name !== "AbortError") { state.error = "Playback was blocked or failed. Press play to try again."; emit(); } });
    emit();
  },
  toggle() {
    if (!state.rec) return;
    if (audio.paused) audio.play().catch((e) => { if (e.name !== "AbortError") { state.error = "Playback was blocked or failed. Press play to try again."; emit(); } });
    else audio.pause();
  },
  seek(t) { if (state.rec) { audio.currentTime = Math.max(0, Math.min(t, audio.duration || t)); } },
  skip(d) { player.seek((audio.currentTime || 0) + d); },
  retry() { if (state.rec) { const r = state.rec, t = audio.currentTime; state.error = null; state.rec = null; player.load(r, { t, play: false }); } },
};

const btn = (label, icon, onclick, cls = "") => h("button", { type: "button", class: `pbtn ${cls}`, "aria-label": label, title: label, onclick }, icon);

/** The compact player that stays at the bottom of every page. */
export function mountBar(host) {
  const title = h("a", { class: "bar-title", href: "#/" }, "");
  const cur = h("span", { class: "time" }, "0:00"), tot = h("span", { class: "time" }, "0:00");
  const range = h("input", { type: "range", min: "0", max: "1000", value: "0", class: "scrub", "aria-label": "Seek" });
  const playBtn = btn("Play", icons.play(18), () => player.toggle(), "play");
  const err = h("div", { class: "bar-err", role: "alert" });
  const bar = h("div", { class: "bar-inner" },
    h("div", { class: "bar-meta" }, h("span", { class: "eyebrow" }, "Now playing"), title),
    h("div", { class: "bar-ctl" }, btn("Back 10 seconds", icons.back10(20), () => player.skip(-10)), playBtn, btn("Forward 10 seconds", icons.fwd10(20), () => player.skip(10))),
    h("div", { class: "bar-track" }, cur, range, tot), err);
  let dragging = false;
  range.addEventListener("input", () => { dragging = true; const d = player_duration(); cur.textContent = clock(range.value / 1000 * d); });
  range.addEventListener("change", () => { dragging = false; player.seek(range.value / 1000 * player_duration()); });
  let lastDuration = 0;
  const player_duration = () => lastDuration;
  host.hidden = true;
  put(host, bar);
  player.subscribe((s) => {
    host.hidden = !s.rec;
    if (!s.rec) return;
    lastDuration = s.duration;
    title.textContent = s.rec.title; title.href = `#/r/${s.rec.id}`;
    put(playBtn, s.playing ? icons.pause(18) : icons.play(18)); playBtn.setAttribute("aria-label", s.playing ? "Pause" : "Play"); playBtn.title = s.playing ? "Pause" : "Play";
    tot.textContent = clock(s.duration);
    if (!dragging) { cur.textContent = clock(s.time); range.value = s.duration ? String(Math.round(s.time / s.duration * 1000)) : "0"; }
    range.setAttribute("aria-valuetext", `${clock(s.time)} of ${clock(s.duration)}`);
    err.textContent = s.error || "";
    document.body.classList.toggle("has-bar", true);
  });
}

/** The larger player on a recording's page: real waveform (measured from the audio file), big play button, 10-second skips. */
export function playerCard(rec) {
  const peaks = rec.peaks || [];
  const bars = peaks.map((p) => h("i", { style: `height:${Math.max(6, Math.round(p * 100))}%` }));
  const wave = h("div", { class: "wave", "aria-hidden": "true" }, bars);
  const cur = h("span", { class: "time" }, "0:00"), tot = h("span", { class: "time" }, clock(rec.durationS));
  const range = h("input", { type: "range", min: "0", max: "1000", value: "0", class: "scrub", "aria-label": `Seek in ${rec.title}` });
  const playBtn = btn("Play", icons.play(24), () => { if (player.current?.id !== rec.id) player.load(rec, { t: 0, play: true }); else player.toggle(); }, "big");
  const err = h("div", { class: "perr", role: "alert" });
  const retry = h("button", { type: "button", class: "ghost", onclick: () => player.retry() }, "Try again");
  retry.hidden = true;
  const card = h("div", { class: "pcard player-card" },
    peaks.length ? wave : null,
    h("div", { class: "scrubrow" }, cur, range, tot),
    h("div", { class: "controls" }, btn("Back 10 seconds", icons.back10(24), () => { if (player.current?.id !== rec.id) player.load(rec, { t: 0 }); player.skip(-10); }, "skip"),
      playBtn, btn("Forward 10 seconds", icons.fwd10(24), () => { if (player.current?.id !== rec.id) player.load(rec, { t: 0 }); player.skip(10); }, "skip")),
    err, retry);
  let dragging = false;
  range.addEventListener("input", () => { dragging = true; cur.textContent = clock(range.value / 1000 * rec.durationS); });
  range.addEventListener("change", () => { dragging = false; const t = range.value / 1000 * rec.durationS; if (player.current?.id !== rec.id) player.load(rec, { t, play: false }); else player.seek(t); });
  wave.addEventListener("click", (e) => { const r = wave.getBoundingClientRect(); const t = (e.clientX - r.left) / r.width * rec.durationS; player.load(rec, { t, play: player.current?.id === rec.id ? !audio.paused : false }); player.seek(t); });
  card.update = (s) => {
    const mine = s.rec?.id === rec.id;
    const time = mine ? s.time : 0, dur = mine && s.duration ? s.duration : rec.durationS;
    put(playBtn, mine && s.playing ? icons.pause(24) : icons.play(24)); const label = mine && s.playing ? "Pause" : "Play"; playBtn.setAttribute("aria-label", label); playBtn.title = label;
    tot.textContent = clock(dur);
    if (!dragging) { cur.textContent = clock(time); range.value = String(Math.round(time / dur * 1000)); }
    range.setAttribute("aria-valuetext", `${clock(time)} of ${clock(dur)}`);
    const frac = dur ? time / dur : 0;
    [...wave.children].forEach((b, i) => b.classList.toggle("done", i / Math.max(peaks.length, 1) < frac));
    err.textContent = mine && s.error ? s.error : ""; retry.hidden = !(mine && s.error);
  };
  return card;
}
