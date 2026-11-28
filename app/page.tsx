import Link from "next/link";
import { Icon } from "@/components/flow/icons";
import { IsoBlock } from "@/components/flow/iso";
import type { IconName } from "@/components/flow/types";
import { FlowProgress } from "@/components/site/FlowProgress";
import { HeroScene } from "@/components/site/HeroScene";
import { WallBoard } from "@/components/site/WallBoard";
import { fde, projectLook, soonLook, walls } from "@/content/fde";
import { course } from "@/content/course";
import { flowsBySlug } from "@/content/flows";
import { liveProjects, projects } from "@/content/projects";
import { siteConfig } from "@/site.config";

const pad = (n: number) => String(n).padStart(2, "0");

const method: { icon: IconName; title: string; text: string; tone: string }[] = [
  { icon: "network", title: "Watch it flow", text: "An interactive diagram walks every request through the real architecture, step by step.", tone: "violet" },
  { icon: "sparkle", title: "Explained like you're 5", text: "Every concept three ways: the kid version, the grown-up version, and why it matters.", tone: "yellow" },
  { icon: "file", title: "Every file, in full", text: "Each file exactly as it is in the repo, with a copy button and why it's written that way.", tone: "blue" },
  { icon: "gauge", title: "Run it, measure it", text: "Real outputs and real numbers: tests, benchmarks, evaluations. Nothing hand-waved.", tone: "green" },
  { icon: "bug", title: "Break it on purpose", text: "What failed when we ran it, how we fixed it, and experiments to break it yourself.", tone: "rose" },
];

export default function Home() {
  const totalSteps = liveProjects.reduce((n, p) => n + (flowsBySlug[p.slug]?.steps.length ?? 0), 0);
  const totalHours = Math.round(liveProjects.reduce((n, p) => n + (p.minutes ?? 0), 0) / 60);
  const first = liveProjects[0];
  const slugs = Object.fromEntries(liveProjects.map((p) => [p.number, p.slug]));

  return (
    <main className="mx-auto max-w-[1440px] px-4">
      {/* ── hero ── */}
      <section className="grid items-center gap-10 py-10 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:py-14">
        <div>
          <span className="chip chip-green">● Forward Deployed Engineering · 12 projects</span>
          <h1 className="mt-5 font-mono text-[34px] font-extrabold leading-[1.12] tracking-tight sm:text-[46px]">
            Learn to ship AI where it&apos;s <span className="highlight">hardest</span>.
          </h1>
          <p className="mt-5 max-w-xl text-[17px] leading-8 text-[var(--muted)]">{siteConfig.tagline}</p>
          <p className="mt-3 max-w-xl text-[15px] leading-7 text-[var(--muted)]">
            Demos run on a laptop. Production runs inside a customer&apos;s company, behind their SSO, their firewall, their compliance team and their twenty-year-old systems. That gap is the job.
          </p>
          <div className="mt-7 flex flex-wrap gap-3">
            {first ? <Link href={`/projects/${first.slug}`} className="btn btn-primary">Start Project {pad(first.number)} <span aria-hidden>→</span></Link> : null}
            <a href="#what-is-fde" className="btn">What&apos;s an FDE?</a>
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
        <HeroScene live={liveProjects.map(({ number, slug, title }) => ({ number, slug, title }))} />
      </section>

      {/* ── what an FDE is ── */}
      <section id="what-is-fde" className="scroll-mt-20 py-10">
        <div className="grid gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <div>
            <span className="chip chip-violet">The role</span>
            <h2 className="mt-3 font-mono text-[26px] font-extrabold tracking-tight">{fde.title}</h2>
            <p className="mt-4 max-w-2xl text-[18px] leading-8"><span className="highlight">{fde.lead}</span></p>
            {fde.body.map((p) => <p key={p} className="mt-3 max-w-2xl text-[15.5px] leading-7 text-[var(--muted)]">{p}</p>)}
          </div>
          <ul className="grid content-start gap-3">
            {fde.traits.map((t, i) => (
              <li key={t.title} className="trait" style={{ marginLeft: `${i * 18}px` }}>
                <span className="trait-icon"><Icon name={t.icon} size={18} /></span>
                <div>
                  <div className="font-mono text-[14.5px] font-bold">{t.title}</div>
                  <p className="text-[14px] leading-6 text-[var(--muted)]">{t.text}</p>
                </div>
              </li>
            ))}
          </ul>
        </div>
        <div className="mt-10"><WallBoard slugs={slugs} /></div>
      </section>

      {/* ── method ── */}
      <section className="py-8">
        <h2 className="font-mono text-[22px] font-extrabold tracking-tight">How every project is taught</h2>
        <ol className="method mt-6">
          {method.map((m, i) => (
            <li key={m.title} className="method-step" data-tone={m.tone}>
              <span className="method-dot"><Icon name={m.icon} size={18} /></span>
              <div className="font-mono text-[11px] font-bold text-[var(--muted)]">STEP {pad(i + 1)}</div>
              <h3 className="font-mono text-[15px] font-bold">{m.title}</h3>
              <p className="mt-1 text-[14px] leading-6 text-[var(--muted)]">{m.text}</p>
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
            const look = projectLook[p.number] ?? soonLook;
            const wall = walls.find((w) => w.project === p.number);
            const live = p.status === "live";
            const body = (
              <div className={`project-card panel flex h-full flex-col ${live ? "" : "opacity-55"}`} data-tone={look.tone}>
                <div className="project-card-art blueprint">
                  <svg viewBox="0 0 160 104" className="h-[86px] w-[132px] flex-none" aria-hidden>
                    <IsoBlock x={80} y={44} label="" icon={look.icon} tone={look.tone} kind={look.kind} scale={0.78} />
                  </svg>
                  <div className="min-w-0 self-start pt-2">
                    <div className="font-mono text-[12px] text-[var(--muted)]">Project {pad(p.number)}</div>
                    {wall ? <span className={`chip chip-${look.tone} mt-1`}>{wall.name}</span> : null}
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5 pt-4">
                  <h3 className="font-mono text-[16px] font-bold leading-snug">{p.title}</h3>
                  <p className="mt-2 flex-1 text-[14.5px] leading-6 text-[var(--muted)]">{p.summary}</p>
                  {p.shows ? <p className="mt-3 text-[13.5px] leading-5"><b className="font-mono text-[11px] uppercase tracking-wider">Shows · </b>{p.shows}</p> : null}
                  {live ? (
                    <div className="mt-4 space-y-3">
                      <div className="flex flex-wrap gap-2">
                        {p.minutes ? <span className="chip chip-yellow">⏱ ~{Math.round(p.minutes / 60)} h</span> : null}
                        {flow ? <span className="chip chip-violet">☰ {flow.steps.length} steps</span> : null}
                      </div>
                      <div className="flex flex-wrap gap-1.5">{p.tags.map((t) => <span key={t} className="tag-soft">{t}</span>)}</div>
                      {flow ? <FlowProgress slug={p.slug} total={flow.steps.length} sections={course.find((c) => c.slug === p.slug)?.sections.map((s) => s.id) ?? []} /> : null}
                    </div>
                  ) : <span className="mt-4 font-mono text-[12px] text-[var(--muted)]">Coming soon</span>}
                </div>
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
