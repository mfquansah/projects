"use client";

import { useSyncExternalStore } from "react";

/** The demo member the visitor picked, remembered for this browser tab so "Launch App" opens the app as that member. */
const KEY = "meridian:member";
const EVENT = "meridian-member";
const VALID = ["michael", "jamie", "adjoa"];

export function rememberMember(slug: string) {
  try {
    if (VALID.includes(slug)) sessionStorage.setItem(KEY, slug);
    window.dispatchEvent(new Event(EVENT));
  } catch {
    /* storage can be blocked; the link then falls back to the default member */
  }
}

const read = () => {
  try {
    const v = sessionStorage.getItem(KEY);
    return v && VALID.includes(v) ? v : "michael";
  } catch {
    return "michael";
  }
};
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
};

export function useRememberedMember(): string {
  return useSyncExternalStore(subscribe, read, () => "michael");
}
