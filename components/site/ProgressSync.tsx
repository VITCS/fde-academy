"use client";

import { useEffect, useRef } from "react";
import { authClient } from "@/lib/auth-client";
import { EVENT, localEntries, toLocalKey, toServerKey, writeStored, type StorageChange } from "@/lib/storage";

// Mounted once in the layout. When someone signs in:
//   1. fetch their saved progress and merge it with this browser's (highest step, any section done)
//   2. push the merged result back, so both sides agree
// Then every local change is sent to the server, batched.
export function ProgressSync() {
  const { data } = authClient.useSession();
  const userId = data?.user.id;
  const queue = useRef<Record<string, string>>({});
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (!userId) return;
    let cancelled = false;

    const flush = () => {
      const entries = queue.current;
      queue.current = {};
      if (!Object.keys(entries).length) return;
      fetch("/api/progress", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ entries }), keepalive: true })
        .catch(() => { queue.current = { ...entries, ...queue.current }; });   // retry with the next change
    };

    const onChange = (e: Event) => {
      const d = (e as CustomEvent<StorageChange & { silent?: boolean }>).detail;
      if (!d || d.silent) return;
      const k = toServerKey(d.key);
      if (!k) return;
      queue.current[k] = d.value ?? (k.startsWith("sec:") ? "0" : "-1");
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(flush, 600);
    };

    (async () => {
      const res = await fetch("/api/progress", { cache: "no-store" });
      if (!res.ok || cancelled) return;
      const server: Record<string, string> = (await res.json()).entries ?? {};
      const local = localEntries();
      const merged: Record<string, string> = { ...server };
      for (const [k, v] of Object.entries(local)) {
        if (k.startsWith("flow:")) merged[k] = String(Math.max(Number(v), Number(server[k] ?? -1)));
        else if (v === "1") merged[k] = "1";
      }
      for (const [k, v] of Object.entries(merged)) {
        if (k.startsWith("sec:") && v !== "1") writeStored(toLocalKey(k), null, true);
        else if (local[k] !== v) writeStored(toLocalKey(k), v, true);
      }
      const changed = Object.fromEntries(Object.entries(merged).filter(([k, v]) => server[k] !== v));
      if (Object.keys(changed).length) {
        await fetch("/api/progress", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ entries: changed }) });
      }
    })().catch(() => { /* offline: local progress still works */ });

    window.addEventListener(EVENT, onChange);
    const onHide = () => { if (document.visibilityState === "hidden") flush(); };
    document.addEventListener("visibilitychange", onHide);
    return () => {
      cancelled = true;
      window.removeEventListener(EVENT, onChange);
      document.removeEventListener("visibilitychange", onHide);
      if (timer.current) clearTimeout(timer.current);
      flush();
    };
  }, [userId]);

  return null;
}
