"use client";

import { useSyncExternalStore } from "react";

// Reader progress lives in localStorage (per browser, never sent anywhere).
// useSyncExternalStore keeps every component that shows it in sync, including other tabs.
const EVENT = "fde-storage";

function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(EVENT, onChange);
  };
}

function read(key: string): string | null {
  try { return localStorage.getItem(key); } catch { return null; }
}

export function writeStored(key: string, value: string) {
  try {
    localStorage.setItem(key, value);
    window.dispatchEvent(new Event(EVENT));
  } catch { /* private mode or blocked storage: progress just isn't remembered */ }
}

/** The stored value for `key`, or null (always null during server rendering). */
export function useStored(key: string): string | null {
  return useSyncExternalStore(subscribe, () => read(key), () => null);
}

/** Highest walkthrough step seen for a project (-1 = not started). */
export function useFlowProgress(slug: string): number {
  const v = useStored(`fde:flow:${slug}`);
  return v === null ? -1 : Number(v);
}

export const flowKey = (slug: string) => `fde:flow:${slug}`;
