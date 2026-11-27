"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import type { CourseEntry } from "@/content/course";

const pad = (n: number) => String(n).padStart(2, "0");

function subscribeStorage(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener("fde-storage", onChange);
  return () => { window.removeEventListener("storage", onChange); window.removeEventListener("fde-storage", onChange); };
}

/** A stable string snapshot ("slug=3|slug=-1") so useSyncExternalStore can compare it. */
function readProgress(course: CourseEntry[]) {
  try { return course.map((c) => `${c.slug}=${localStorage.getItem(`fde:flow:${c.slug}`) ?? -1}`).join("|"); } catch { return ""; }
}

/** The ☰ button and the slide-in course drawer. */
export function CourseDrawer({ course }: { course: CourseEntry[] }) {
  const pathname = usePathname();
  const currentSlug = pathname.startsWith("/projects/") ? pathname.split("/")[2] : null;
  // State is tied to the page it was set on, so navigating closes the drawer and resets it.
  const [openOn, setOpenOn] = useState<string | null>(null);
  const open = openOn === pathname;
  const setOpen = (o: boolean) => setOpenOn(o ? pathname : null);
  const [expandedOn, setExpandedOn] = useState<{ path: string; slug: string | null } | null>(null);
  const expanded = expandedOn?.path === pathname ? expandedOn.slug : currentSlug;
  const setExpanded = (slug: string | null) => setExpandedOn({ path: pathname, slug });
  const progressRaw = useSyncExternalStore(subscribeStorage, () => readProgress(course), () => "");
  const progress = useMemo(() => Object.fromEntries(progressRaw.split("|").filter(Boolean).map((kv) => {
    const [k, v] = kv.split("=");
    return [k, Number(v)];
  })) as Record<string, number>, [progressRaw]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === "Escape") setOpenOn(null); };
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [open]);

  const live = course.filter((c) => c.live).length;
  const started = Object.values(progress).filter((v) => v >= 0).length;

  return (
    <>
      <button type="button" className="icon-btn" onClick={() => setOpen(true)} aria-label="Open course menu" aria-expanded={open}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><path d="M4 7h16M4 12h16M4 17h16" /></svg>
      </button>
      {/* Portalled to <body>: the header's backdrop blur would otherwise trap position:fixed inside it. */}
      {open ? createPortal(
        <div className="fixed inset-0 z-50" role="dialog" aria-modal="true" aria-label="Course">
          <button type="button" className="absolute inset-0 h-full w-full cursor-default bg-black/30 backdrop-blur-[1px]" aria-label="Close menu" onClick={() => setOpen(false)} />
          <aside className="drawer-in absolute inset-y-0 left-0 flex w-[min(360px,90vw)] flex-col border-r border-[var(--line)] bg-[var(--paper)]">
            <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-3">
              <span className="font-mono text-sm font-bold">Course · {course.length} projects</span>
              <button type="button" className="icon-btn" onClick={() => setOpen(false)} aria-label="Close menu">✕</button>
            </div>
            <nav className="flex-1 overflow-y-auto p-3">
              <Link href="/" className="mb-2 block rounded-lg px-2 py-1.5 font-mono text-sm hover:bg-[var(--paper-2)]">◇ Course map</Link>
              <ul className="space-y-1">
                {course.map((c) => {
                  const isOpen = expanded === c.slug;
                  const isCurrent = currentSlug === c.slug;
                  return (
                    <li key={c.slug}>
                      <div className={`flex items-center gap-2 rounded-lg px-2 py-1.5 ${isCurrent ? "bg-[var(--accent-btn)] pop" : ""}`}>
                        {c.live ? (
                          <button type="button" className="w-4 font-mono text-xs text-[var(--muted)]" onClick={() => setExpanded(isOpen ? null : c.slug)} aria-label={isOpen ? "Collapse sections" : "Expand sections"} aria-expanded={isOpen}>
                            {isOpen ? "▾" : "▸"}
                          </button>
                        ) : <span className="w-4" />}
                        <span className="font-mono text-xs text-[var(--muted)]">{pad(c.number)}</span>
                        {c.live ? (
                          <Link href={`/projects/${c.slug}`} className="min-w-0 flex-1 truncate text-sm font-medium">{c.title}</Link>
                        ) : (
                          <span className="min-w-0 flex-1 truncate text-sm text-[var(--muted)]">{c.title}</span>
                        )}
                        <span className="font-mono text-[10px] text-[var(--muted)]">{c.live ? (progress[c.slug] >= 0 ? "●" : "○") : "soon"}</span>
                      </div>
                      {isOpen && c.sections.length ? (
                        <ul className="mb-2 ml-7 mt-1 space-y-0.5 border-l border-[var(--line)] pl-3">
                          {c.sections.map((s) => (
                            <li key={s.id}>
                              <Link href={`/projects/${c.slug}#${s.id}`} className="block truncate rounded px-1.5 py-0.5 text-[13px] text-[var(--muted)] hover:bg-[var(--paper-2)] hover:text-[var(--ink)]">{s.label}</Link>
                            </li>
                          ))}
                        </ul>
                      ) : null}
                    </li>
                  );
                })}
              </ul>
            </nav>
            <div className="border-t border-[var(--line)] p-4">
              <div className="flex items-center justify-between font-mono text-xs font-bold uppercase tracking-wider">
                <span>Progress</span><span>{started} / {live} started</span>
              </div>
              <div className="mt-2 h-2 overflow-hidden rounded-full border border-[var(--edge)] bg-[var(--sheet)]">
                <div className="h-full bg-[var(--green-t)]" style={{ width: `${live ? (started / live) * 100 : 0}%` }} />
              </div>
            </div>
          </aside>
        </div>,
        document.body,
      ) : null}
    </>
  );
}

/** ⌘K search over projects and their sections. */
export function SearchPalette({ course }: { course: CourseEntry[] }) {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState("");
  const [sel, setSel] = useState(0);
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);

  const index = useMemo(() => course.filter((c) => c.live).flatMap((c) => [
    { href: `/projects/${c.slug}`, title: c.title, hint: `Project ${pad(c.number)}`, text: `${c.title} ${c.summary}` },
    ...c.sections.map((s) => ({ href: `/projects/${c.slug}#${s.id}`, title: s.label, hint: `${pad(c.number)} · ${c.title}`, text: `${s.label} ${c.title}` })),
    ...c.steps.map((s, i) => ({ href: `/projects/${c.slug}#walkthrough-step-${i + 1}`, title: s.split(". ")[0], hint: `Walkthrough step ${i + 1} · ${c.title}`, text: s })),
  ]), [course]);

  const results = useMemo(() => {
    const words = q.toLowerCase().split(/\s+/).filter(Boolean);
    const hits = words.length ? index.filter((r) => words.every((w) => r.text.toLowerCase().includes(w))) : index.filter((r) => !r.href.includes("#"));
    return hits.slice(0, 12);
  }, [q, index]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); setQ(""); setSel(0); setOpen((o) => !o); }
      else if (e.key === "/" && !(e.target as HTMLElement).closest("input, textarea")) { e.preventDefault(); setQ(""); setSel(0); setOpen(true); }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);
  useEffect(() => { if (open) inputRef.current?.focus(); }, [open]);

  const go = (href: string) => {
    setOpen(false);
    const [path, hash] = href.split("#");
    // Same page + hash: set it directly so the page's hashchange listeners (the walkthrough) react.
    if (hash && path === window.location.pathname) window.location.hash = hash;
    else router.push(href);
  };

  return (
    <>
      <button type="button" onClick={() => { setQ(""); setSel(0); setOpen(true); }} className="hidden h-8 items-center gap-2 rounded-[9px] border border-[var(--line-strong)] bg-[var(--card)] px-3 text-[13px] text-[var(--muted)] sm:inline-flex sm:w-56 md:w-72">
        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
        <span className="flex-1 text-left">Search lessons…</span><kbd>⌘K</kbd>
      </button>
      <button type="button" onClick={() => { setQ(""); setSel(0); setOpen(true); }} className="icon-btn sm:hidden" aria-label="Search">
        <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" aria-hidden><circle cx="11" cy="11" r="7" /><path d="M20 20l-4-4" /></svg>
      </button>
      {open ? createPortal(
        <div className="fixed inset-0 z-50 flex items-start justify-center px-4 pt-[12vh]" role="dialog" aria-modal="true" aria-label="Search">
          <button type="button" className="absolute inset-0 h-full w-full cursor-default bg-black/30" aria-label="Close search" onClick={() => setOpen(false)} />
          <div className="panel pop relative w-full max-w-xl overflow-hidden">
            <input
              ref={inputRef}
              value={q}
              onChange={(e) => { setQ(e.target.value); setSel(0); }}
              onKeyDown={(e) => {
                if (e.key === "Escape") setOpen(false);
                else if (e.key === "ArrowDown") { e.preventDefault(); setSel((s) => Math.min(results.length - 1, s + 1)); }
                else if (e.key === "ArrowUp") { e.preventDefault(); setSel((s) => Math.max(0, s - 1)); }
                else if (e.key === "Enter" && results[sel]) go(results[sel].href);
              }}
              placeholder="Search projects and sections…"
              className="w-full border-b border-[var(--line)] bg-transparent px-4 py-3.5 font-mono text-[15px] outline-none"
              aria-label="Search"
            />
            <ul className="max-h-[50vh] overflow-y-auto p-2" role="listbox">
              {results.length ? results.map((r, i) => (
                <li key={r.href} role="option" aria-selected={i === sel}>
                  <button type="button" onMouseEnter={() => setSel(i)} onClick={() => go(r.href)}
                    className={`flex w-full flex-col rounded-lg px-3 py-2 text-left ${i === sel ? "bg-[var(--accent-btn)]" : ""}`}>
                    <span className="text-sm font-medium">{r.title}</span>
                    <span className="font-mono text-[11px] text-[var(--muted)]">{r.hint}</span>
                  </button>
                </li>
              )) : <li className="px-3 py-6 text-center text-sm text-[var(--muted)]">No matches.</li>}
            </ul>
          </div>
        </div>,
        document.body,
      ) : null}
    </>
  );
}
