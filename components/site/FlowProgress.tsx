"use client";

import { useFlowProgress, useSectionsDone } from "@/lib/storage";

/** A project's progress for its card: walkthrough steps seen + sections marked done. */
export function FlowProgress({ slug, total, sections = [] }: { slug: string; total: number; sections?: string[] }) {
  const steps = Math.min(total, useFlowProgress(slug) + 1);
  const secs = useSectionsDone(slug, sections);
  const all = total + sections.length;
  const done = steps + secs;
  return (
    <div className="flex items-center gap-2" aria-label={`${steps} of ${total} walkthrough steps seen, ${secs} of ${sections.length} sections done`}>
      <div className="h-1.5 flex-1 overflow-hidden rounded-full border border-[var(--line-strong)] bg-[var(--sheet)]">
        <div className="h-full bg-[var(--green-r)] transition-[width]" style={{ width: `${(done / Math.max(1, all)) * 100}%` }} />
      </div>
      <span className="font-mono text-[11px] text-[var(--muted)]" title={`${steps}/${total} steps · ${secs}/${sections.length} sections`}>{done}/{all}</span>
    </div>
  );
}
