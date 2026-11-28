import Link from "next/link";
import { Icon } from "@/components/flow/icons";
import { IsoBlock } from "@/components/flow/iso";
import type { IconName, Tone } from "@/components/flow/types";
import { CourseMap } from "@/components/site/CourseMap";
import { FlowProgress } from "@/components/site/FlowProgress";
import { flowsBySlug } from "@/content/flows";
import { liveProjects, projects } from "@/content/projects";
import { siteConfig } from "@/site.config";

const pad = (n: number) => String(n).padStart(2, "0");
const cardLook: Record<number, { icon: IconName; tone: Tone }> = {
  1: { icon: "key", tone: "yellow" },
  2: { icon: "helm", tone: "violet" },
  3: { icon: "scan", tone: "orange" },
  4: { icon: "shieldCheck", tone: "green" },
  5: { icon: "network", tone: "blue" },
  6: { icon: "shield", tone: "rose" },
  7: { icon: "clock", tone: "mint" },
};

const method: { icon: IconName; title: string; text: string; tone: string }[] = [
  { icon: "network", title: "Watch it flow", text: "An interactive diagram walks every request through the real architecture, step by step.", tone: "chip-violet" },
  { icon: "sparkle", title: "Explained like you're 5", text: "Every concept three ways: the kid version, the grown-up version, and why it matters here.", tone: "chip-yellow" },
  { icon: "file", title: "Every file, in full", text: "Each file shown exactly as it is in the repo, with a copy button and why it's written that way.", tone: "chip-blue" },
  { icon: "gauge", title: "Run it, measure it", text: "Real outputs and real numbers: tests, benchmarks, evaluations. Nothing is hand-waved.", tone: "chip-green" },
  { icon: "bug", title: "Break it on purpose", text: "What failed when we ran it, how we fixed it, and experiments to break it yourself.", tone: "chip-rose" },
];

export default function Home() {
  const totalSteps = liveProjects.reduce((n, p) => n + (flowsBySlug[p.slug]?.steps.length ?? 0), 0);
  const totalHours = Math.round(liveProjects.reduce((n, p) => n + (p.minutes ?? 0), 0) / 60);
  const first = liveProjects[0];

  return (
    <main className="mx-auto max-w-[1440px] px-4">
      {/* ── hero ── */}
      <section className="grid items-center gap-10 py-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.05fr)] lg:py-16">
        <div>
          <span className="chip chip-green">● Forward Deployed Engineer · 12 projects</span>
          <h1 className="mt-5 font-mono text-[34px] font-extrabold leading-[1.12] tracking-tight sm:text-[46px]">
            Learn to ship AI where it&apos;s <span className="highlight">hardest</span>.
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-8 text-[var(--muted)]">{siteConfig.tagline}</p>
          <p className="mt-3 max-w-xl text-[15px] leading-7 text-[var(--muted)]">
            Enterprise SSO, air-gapped clusters, mainframe data, leak-proof retrieval: the problems that decide whether an AI project ever reaches production.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            {first ? <Link href={`/projects/${first.slug}`} className="btn btn-primary">Start Project {pad(first.number)} <span aria-hidden>→</span></Link> : null}
            <a href="#projects" className="btn">Browse all projects</a>
          </div>
          <dl className="mt-9 grid max-w-xl grid-cols-2 gap-3 sm:grid-cols-4">
            {[
              [`${liveProjects.length}/12`, "projects live"],
              [`${totalSteps}`, "interactive steps"],
              [`~${totalHours} h`, "of build guides"],
              ["100%", "runnable code"],
            ].map(([v, l]) => (
              <div key={l} className="metric max-w-none">
                <dt className="text-[10px] font-semibold uppercase tracking-wider text-[var(--muted)]">{l}</dt>
                <dd className="font-mono text-[18px] font-bold">{v}</dd>
              </div>
            ))}
          </dl>
        </div>
        <div className="panel stage overflow-hidden p-3 sm:p-5">
          <div className="mb-1 flex items-center justify-between px-1 font-mono text-[11px] font-bold uppercase tracking-wider">
            <span>Course map</span><span className="text-[var(--muted)]">click a live project</span>
          </div>
          <CourseMap projects={projects} />
        </div>
      </section>

      {/* ── method ── */}
      <section className="py-8">
        <h2 className="font-mono text-[22px] font-extrabold tracking-tight">How every project is taught</h2>
        <ol className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {method.map((m, i) => (
            <li key={m.title} className="panel p-4">
              <div className="flex items-center justify-between">
                <span className={`chip ${m.tone}`}><Icon name={m.icon} size={14} /> {pad(i + 1)}</span>
              </div>
              <h3 className="mt-3 font-mono text-[15px] font-bold">{m.title}</h3>
              <p className="mt-1.5 text-[14px] leading-6 text-[var(--muted)]">{m.text}</p>
            </li>
          ))}
        </ol>
      </section>

      {/* ── projects ── */}
      <section id="projects" className="scroll-mt-20 py-8">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 className="font-mono text-[22px] font-extrabold tracking-tight">The projects</h2>
          <p className="text-sm text-[var(--muted)]">Each one is a repo you can download and run.</p>
        </div>
        <div className="mt-5 grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {projects.map((p) => {
            const flow = flowsBySlug[p.slug];
            const look = cardLook[p.number] ?? { icon: "box" as IconName, tone: "slate" as Tone };
            const live = p.status === "live";
            const body = (
              <div className={`panel flex h-full flex-col p-5 transition ${live ? "hover:-translate-y-0.5 hover:shadow-[2px_3px_0_var(--drop)] hover:border-[var(--edge)]" : "opacity-60"}`}>
                <div className="flex items-start gap-4">
                  <svg viewBox="0 0 100 82" className="h-16 w-20 flex-none" aria-hidden>
                    <IsoBlock x={50} y={32} label="" icon={look.icon} tone={look.tone} scale={0.62} />
                  </svg>
                  <div className="min-w-0">
                    <div className="font-mono text-[12px] text-[var(--muted)]">Project {pad(p.number)}</div>
                    <h3 className="mt-0.5 font-mono text-[16px] font-bold leading-snug">{p.title}</h3>
                  </div>
                </div>
                <p className="mt-3 flex-1 text-[14.5px] leading-6 text-[var(--muted)]">{p.summary}</p>
                {p.shows ? <p className="mt-3 text-[13.5px] leading-5"><b className="font-mono text-[11px] uppercase tracking-wider">Shows · </b>{p.shows}</p> : null}
                {live ? (
                  <div className="mt-4 space-y-3">
                    <div className="flex flex-wrap gap-2">
                      {p.minutes ? <span className="chip chip-yellow">⏱ ~{Math.round(p.minutes / 60)} h</span> : null}
                      {flow ? <span className="chip chip-violet">☰ {flow.steps.length} steps</span> : null}
                    </div>
                    <div className="flex flex-wrap gap-1.5">{p.tags.map((t) => <span key={t} className="tag-soft">{t}</span>)}</div>
                    {flow ? <FlowProgress slug={p.slug} total={flow.steps.length} /> : null}
                  </div>
                ) : <span className="mt-4 font-mono text-[12px] text-[var(--muted)]">Coming soon</span>}
              </div>
            );
            return live ? (
              <Link key={p.slug} href={`/projects/${p.slug}`} className="block rounded-[14px]">{body}</Link>
            ) : <div key={p.slug}>{body}</div>;
          })}
        </div>
      </section>
    </main>
  );
}
