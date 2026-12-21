"use client";
import { useSyncExternalStore } from "react";
// Anonymous, local-only profile. Nothing leaves the browser. Reset clears everything.
export interface LocalEvent { event_id: string; ts: string; type: string; surface: string; request_id?: string; game_id?: string; shown_rank?: number; model_version?: string }
export interface Profile { liked: string[]; saved: string[]; hidden: string[]; intent: string; removedTags: string[]; surprise: boolean; genres: string[]; modes: string[]; events: LocalEvent[]; session_id: string }
const KEY = "gamecompass-profile-v1";
const mk = (): Profile => ({ liked: [], saved: [], hidden: [], intent: "", removedTags: [], surprise: false, genres: [], modes: [], events: [], session_id: "" });
const EMPTY = mk(); let state: Profile = EMPTY; let loaded = false; const subs = new Set<() => void>();
const uid = () => (typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2));
function load() { if (loaded || typeof window === "undefined") return; loaded = true; try { state = { ...mk(), ...JSON.parse(localStorage.getItem(KEY) || "{}"), intent: "", removedTags: [], surprise: false }; } catch { state = mk(); } if (!state.session_id) state = { ...state, session_id: uid() }; }
function set(next: Profile) { state = next; try { localStorage.setItem(KEY, JSON.stringify({ ...next, intent: "", removedTags: [], surprise: false })); } catch {} subs.forEach((f) => f()); }
export function useProfile(): Profile { return useSyncExternalStore((f) => { subs.add(f); return () => subs.delete(f); }, () => { load(); return state; }, () => EMPTY); }
const without = (a: string[], id: string) => a.filter((x) => x !== id);
const ev = (p: Profile, e: Omit<LocalEvent, "event_id" | "ts">): Profile => ({ ...p, events: [...p.events, { event_id: uid(), ts: new Date().toISOString(), ...e }].slice(-300) });
export type Ctx = { surface: string; request_id?: string; rank?: number; model_version?: string };
export const actions = {
  like(id: string, c: Ctx) { load(); const on = state.liked.includes(id); set(ev({ ...state, liked: on ? without(state.liked, id) : [...state.liked, id], hidden: without(state.hidden, id) }, { type: on ? "unlike" : "like", surface: c.surface, request_id: c.request_id, game_id: id, shown_rank: c.rank, model_version: c.model_version })); },
  hide(id: string, c: Ctx) { load(); const on = state.hidden.includes(id); set(ev({ ...state, hidden: on ? without(state.hidden, id) : [...state.hidden, id], liked: without(state.liked, id) }, { type: on ? "unhide" : "hide", surface: c.surface, request_id: c.request_id, game_id: id, shown_rank: c.rank, model_version: c.model_version })); },
  save(id: string, c: Ctx) { load(); const on = state.saved.includes(id); set(ev({ ...state, saved: on ? without(state.saved, id) : [...state.saved, id] }, { type: on ? "unsave" : "saved", surface: c.surface, request_id: c.request_id, game_id: id, shown_rank: c.rank, model_version: c.model_version })); },
  setIntent(text: string) { load(); set(ev({ ...state, intent: text, removedTags: [], surprise: false }, { type: "filter_change", surface: "home" })); },
  toggleGenre(g: string) { load(); set(ev({ ...state, genres: state.genres.includes(g) ? without(state.genres, g) : [...state.genres, g] }, { type: "filter_change", surface: "preferences" })); },
  toggleMode(m: string) { load(); set(ev({ ...state, modes: state.modes.includes(m) ? without(state.modes, m) : [...state.modes, m] }, { type: "filter_change", surface: "preferences" })); },
  restoreTag(tag: string) { load(); set({ ...state, removedTags: without(state.removedTags, tag) }); },
  clearIntent() { load(); set(ev({ ...state, intent: "", removedTags: [], surprise: false }, { type: "filter_change", surface: "home" })); },
  removeTag(tag: string) { load(); set(ev({ ...state, removedTags: [...state.removedTags, tag] }, { type: "filter_change", surface: "home" })); },
  setSurprise(on: boolean) { load(); set(ev({ ...state, surprise: on, intent: "" }, { type: "filter_change", surface: "home" })); },
  log(e: Omit<LocalEvent, "event_id" | "ts">) { load(); set(ev(state, e)); },
  reset() { load(); set({ ...mk(), session_id: uid() }); },
};
