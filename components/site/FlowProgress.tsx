"use client";

import { useFlowProgress } from "@/lib/storage";

/** "4/10" from the reader's own progress in a project's interactive walkthrough. */
export function FlowProgress({ slug, total }: { slug: string; total: number }) {
  const done = Math.min(total, useFlowProgress(slug) + 1);
  return (
    <div className="flex items-center gap-2" aria-label={`${done} of ${total} walkthrough steps seen`}>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full border border-[var(--line-strong)] bg-[var(--sheet)]">
        <div className="h-full bg-[var(--green-r)] transition-[width]" style={{ width: `${(done / total) * 100}%` }} />
      </div>
      <span className="font-mono text-[11px] text-[var(--muted)]">{done}/{total}</span>
    </div>
  );
}
