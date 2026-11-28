"use client";

import { useSyncExternalStore } from "react";

// Reader progress lives in localStorage first (works signed out, instantly). When the
// reader is signed in, components/site/ProgressSync mirrors every change to their account.
// useSyncExternalStore keeps every component that shows it in sync, including other tabs.
export const EVENT = "fde-storage";
export type StorageChange = { key: string; value: string | null };

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

export function readStored(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

/** Write (or remove, with null) a value. `silent` = don't sync it (used when applying server data). */
export function writeStored(key: string, value: string | null, silent = false) {
  try {
    if (value === null) localStorage.removeItem(key); else localStorage.setItem(key, value);
    window.dispatchEvent(new CustomEvent<StorageChange & { silent: boolean }>(EVENT, { detail: { key, value, silent } }));
  } catch { /* private mode or blocked storage: progress just isn't remembered */ }
}

/** The stored value for `key`, or null (always null during server rendering). */
export function useStored(key: string): string | null {
  return useSyncExternalStore(subscribe, () => readStored(key), () => null);
}

export const flowKey = (slug: string) => `fde:flow:${slug}`;
export const sectionKey = (slug: string, id: string) => `fde:sec:${slug}:${id}`;

/** Highest walkthrough step seen for a project (-1 = not started). */
export function useFlowProgress(slug: string): number {
  const v = useStored(flowKey(slug));
  return v === null ? -1 : Number(v);
}

/** How many of these sections the reader marked done, as a stable count. */
export function useSectionsDone(slug: string, ids: string[]): number {
  return useSyncExternalStore(subscribe, () => ids.filter((id) => readStored(sectionKey(slug, id)) === "1").length, () => 0);
}

/** Local key ↔ server key: "fde:flow:x" ↔ "flow:x", "fde:sec:x:y" ↔ "sec:x:y". */
export const toServerKey = (k: string) => (k.startsWith("fde:") ? k.slice(4) : null);
export const toLocalKey = (k: string) => `fde:${k}`;

/** Everything progress-related in this browser, in server-key form. */
export function localEntries(): Record<string, string> {
  const out: Record<string, string> = {};
  try {
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i)!;
      if (k.startsWith("fde:flow:") || k.startsWith("fde:sec:")) out[toServerKey(k)!] = localStorage.getItem(k)!;
    }
  } catch { /* storage blocked */ }
  return out;
}
