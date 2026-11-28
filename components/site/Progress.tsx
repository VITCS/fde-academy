"use client";

import { createContext, useContext } from "react";
import { authClient } from "@/lib/auth-client";
import { sectionKey, useFlowProgress, useSectionsDone, useStored, writeStored } from "@/lib/storage";

// Per-section progress inside a tutorial page. The page is cached HTML, so the project
// slug reaches these client components through context instead of props.
const SlugContext = createContext<string | null>(null);

export function ProgressScope({ slug, children }: { slug: string; children: React.ReactNode }) {
  return <SlugContext.Provider value={slug}>{children}</SlugContext.Provider>;
}

/** "Mark section complete" at the end of every tutorial section. */
export function SectionDone({ id, title }: { id: string; title: string }) {
  const slug = useContext(SlugContext);
  const key = slug ? sectionKey(slug, id) : "";
  const done = useStored(key) === "1";
  if (!slug) return null;
  return (
    <div className="mt-6 flex justify-end">
      <button type="button" className={`section-done ${done ? "is-done" : ""}`} aria-pressed={done}
        onClick={() => writeStored(key, done ? null : "1")} aria-label={done ? `Mark "${title}" as not done` : `Mark "${title}" as done`}>
        <span className="section-done-box" aria-hidden>{done ? "✓" : ""}</span>
        {done ? "Section complete" : "Mark section complete"}
      </button>
    </div>
  );
}

/** A table-of-contents link with a tick once its section is done. */
export function TocLink({ id, label, small = false }: { id: string; label: string; small?: boolean }) {
  const slug = useContext(SlugContext);
  const done = useStored(slug ? sectionKey(slug, id) : "") === "1";
  return (
    <a href={`#${id}`} className={`toc-link ${small ? "text-[12.5px]" : ""} ${done ? "is-done" : ""}`}>
      <span className="toc-tick" aria-hidden>{done ? "✓" : ""}</span>
      <span>{label}</span>
      {done ? <span className="sr-only"> (done)</span> : null}
    </a>
  );
}

/** "5 / 16 sections · 4 / 11 steps" and a nudge to sign in, at the top of a tutorial. */
export function ProjectProgress({ slug, sections, steps }: { slug: string; sections: string[]; steps: number }) {
  const secDone = useSectionsDone(slug, sections);
  const stepDone = Math.min(steps, useFlowProgress(slug) + 1);
  const { data } = authClient.useSession();
  const pct = Math.round(((secDone + stepDone) / Math.max(1, sections.length + steps)) * 100);
  return (
    <div className="project-progress">
      <div className="flex items-center justify-between gap-3 font-mono text-[11px] font-bold uppercase tracking-wider">
        <span>Your progress</span><span>{pct}%</span>
      </div>
      <div className="mt-1.5 h-2 overflow-hidden rounded-full border border-[var(--line-strong)] bg-[var(--sheet)]">
        <div className="h-full bg-[var(--green-r)] transition-[width]" style={{ width: `${pct}%` }} />
      </div>
      <div className="mt-1.5 text-[12.5px] text-[var(--muted)]">
        {secDone}/{sections.length} sections · {stepDone}/{steps} walkthrough steps · {data?.user ? "saved to your account" : "saved in this browser"}
      </div>
    </div>
  );
}
