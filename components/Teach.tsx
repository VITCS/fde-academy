import type { ReactNode } from "react";
import { CodeBlock } from "./CodeBlock";
import { langFor, lineCount, readProjectFile } from "@/lib/source";

/** Tiny inline markdown: `code`, **bold**, [text](url). Keeps content files readable. */
export function Md({ children }: { children: string }) {
  const parts = children.split(/(`[^`]+`|\*\*[^*]+\*\*|\[[^\]]+\]\([^)]+\))/g);
  return (
    <>
      {parts.map((p, i) => {
        if (p.startsWith("`") && p.endsWith("`")) return <code key={i} className="inline-code">{p.slice(1, -1)}</code>;
        if (p.startsWith("**") && p.endsWith("**")) return <strong key={i}>{p.slice(2, -2)}</strong>;
        const link = p.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
        if (link) return <a key={i} href={link[2]} className="link" target={link[2].startsWith("http") ? "_blank" : undefined} rel="noreferrer">{link[1]}</a>;
        return p;
      })}
    </>
  );
}

export function P({ children }: { children: string }) {
  return <p className="my-3 leading-7"><Md>{children}</Md></p>;
}

export function Bullets({ items }: { items: string[] }) {
  return (
    <ul className="my-3 list-disc space-y-1.5 pl-6 leading-7 marker:text-[var(--accent)]">
      {items.map((t) => <li key={t}><Md>{t}</Md></li>)}
    </ul>
  );
}

const boxStyles = {
  eli5: { icon: "🧸", label: "Like you're 5", cls: "box-eli5" },
  why: { icon: "🎯", label: "Why we use it", cls: "box-why" },
  grown: { icon: "🎓", label: "Grown-up version", cls: "box-grown" },
  warn: { icon: "⚠️", label: "Watch out", cls: "box-warn" },
  tip: { icon: "💡", label: "Tip", cls: "box-tip" },
  review: { icon: "🛡️", label: "What the security reviewer hears", cls: "box-review" },
} as const;

export function Box({ kind, title, children }: { kind: keyof typeof boxStyles; title?: string; children: ReactNode }) {
  const s = boxStyles[kind];
  return (
    <div className={`box ${s.cls} my-4 rounded-xl border px-4 py-3`}>
      <div className="mb-1 text-xs font-semibold uppercase tracking-wide opacity-80">
        <span aria-hidden>{s.icon}</span> {title ?? s.label}
      </div>
      <div className="leading-7">{typeof children === "string" ? <Md>{children}</Md> : children}</div>
    </div>
  );
}

export function Section({ id, n, title, children }: { id: string; n?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="scroll-mt-24 border-t border-[var(--line)] pt-10 pb-4">
      <h2 className="mb-4 text-2xl font-semibold tracking-tight">
        {n ? <span className="mr-2 font-mono text-base text-[var(--accent)]">{n}</span> : null}
        {title}
      </h2>
      {children}
    </section>
  );
}

export function H3({ id, children }: { id?: string; children: ReactNode }) {
  return <h3 id={id} className="mt-8 mb-2 scroll-mt-24 text-lg font-semibold">{children}</h3>;
}

export interface ConceptDef {
  term: string;
  eli5: string;
  grown: string;
  why: string;
}

export function Concept({ c }: { c: ConceptDef }) {
  return (
    <div className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
      <h4 className="mb-2 font-semibold">{c.term}</h4>
      <p className="mb-2 text-[15px] leading-6"><span aria-hidden>🧸 </span><Md>{c.eli5}</Md></p>
      <p className="mb-2 text-[15px] leading-6 text-[var(--muted)]"><span aria-hidden>🎓 </span><Md>{c.grown}</Md></p>
      <p className="text-[15px] leading-6"><span aria-hidden>🎯 </span><Md>{c.why}</Md></p>
    </div>
  );
}

export interface FileEntry {
  path: string;
  role: string;
  eli5: string;
  why: string[];
  watch?: string;
}

/** One file of the walkthrough: what it is, the kid version, the full code, and why each part exists. */
export async function FileWalk({ dir, f, index }: { dir: string; f: FileEntry; index: number }) {
  const code = readProjectFile(dir, f.path);
  const anchor = `file-${f.path.replace(/[^a-z0-9]+/gi, "-")}`;
  return (
    <article id={anchor} className="scroll-mt-24 py-6">
      <h4 className="flex flex-wrap items-baseline gap-2 text-lg font-semibold">
        <span className="font-mono text-sm text-[var(--accent)]">{String(index).padStart(2, "0")}</span>
        <code className="font-mono">{f.path}</code>
        <span className="text-sm font-normal text-[var(--muted)]">· {lineCount(code)} lines</span>
      </h4>
      <p className="mt-1 text-[var(--muted)]"><Md>{f.role}</Md></p>
      <Box kind="eli5">{f.eli5}</Box>
      <CodeBlock code={code} lang={langFor(f.path)} filename={f.path} />
      <Box kind="why" title="Why it's written this way">
        <ul className="list-disc space-y-1.5 pl-5">
          {f.why.map((w) => <li key={w}><Md>{w}</Md></li>)}
        </ul>
      </Box>
      {f.watch ? <Box kind="warn">{f.watch}</Box> : null}
    </article>
  );
}
