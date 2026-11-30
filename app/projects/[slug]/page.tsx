import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { liveProjects, projectBySlug } from "@/content/projects";
import Project01, { toc as toc01 } from "@/content/tutorials/project-01";
import Project02, { toc as toc02 } from "@/content/tutorials/project-02";
import Project03, { toc as toc03 } from "@/content/tutorials/project-03";
import Project04, { toc as toc04 } from "@/content/tutorials/project-04";
import Project05, { toc as toc05 } from "@/content/tutorials/project-05";
import Project06, { toc as toc06 } from "@/content/tutorials/project-06";
import Project07, { toc as toc07 } from "@/content/tutorials/project-07";
import Project08, { toc as toc08 } from "@/content/tutorials/project-08";
import Project09, { toc as toc09 } from "@/content/tutorials/project-09";
import Project10, { toc as toc10 } from "@/content/tutorials/project-10";
import { FlowPlayer } from "@/components/flow/FlowPlayer";
import { flowsBySlug } from "@/content/flows";
import { ProgressScope, ProjectProgress, TocLink } from "@/components/site/Progress";

// Register each finished tutorial here as new projects are added.
const tutorials = {
  "enterprise-sso-agent-delegation-broker": { Component: Project01, toc: toc01 },
  "one-click-air-gapped-helm-deployer": { Component: Project02, toc: toc02 },
  "unstructured-legacy-ingestor": { Component: Project03, toc: toc03 },
  "row-level-secure-rag-engine": { Component: Project04, toc: toc04 },
  "raw-mcp-to-erp-bridge": { Component: Project05, toc: toc05 },
  "deterministic-pii-unmasking-proxy": { Component: Project06, toc: toc06 },
  "async-temporal-approval-gate": { Component: Project07, toc: toc07 },
  "local-quantized-triage-node": { Component: Project08, toc: toc08 },
  "department-level-finops-roi-dashboard": { Component: Project09, toc: toc09 },
  "historical-shadow-replay-harness": { Component: Project10, toc: toc10 },
} as const;


export function generateStaticParams() {
  return liveProjects.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({ params }: PageProps<"/projects/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  const p = projectBySlug(slug);
  return p ? { title: `Project ${p.number}: ${p.title}`, description: p.summary } : {};
}

// The page itself never awaits URL data. Reading `params` happens inside a
// <Suspense> boundary, so navigations show the shell instantly (Cache Components rule).
export default function ProjectPage({ params }: PageProps<"/projects/[slug]">) {
  return (
    <Suspense fallback={<TutorialSkeleton />}>
      <ProjectFromParams params={params} />
    </Suspense>
  );
}

async function ProjectFromParams({ params }: { params: PageProps<"/projects/[slug]">["params"] }) {
  const { slug } = await params;
  if (!projectBySlug(slug) || !(slug in tutorials)) notFound();
  return <Tutorial slug={slug as keyof typeof tutorials} />;
}

function TutorialSkeleton() {
  return (
    <div className="mx-auto max-w-[1440px] animate-pulse px-4 py-10" aria-busy="true" aria-label="Loading tutorial">
      <div className="h-4 w-28 rounded bg-[var(--line)]" />
      <div className="mt-6 h-9 w-3/4 rounded bg-[var(--line)]" />
      <div className="mt-4 h-5 w-full rounded bg-[var(--line)]" />
      <div className="mt-2 h-5 w-5/6 rounded bg-[var(--line)]" />
    </div>
  );
}

const pad = (n: number) => String(n).padStart(2, "0");

/** The whole tutorial depends only on `slug`, so it's cached per project. */
async function Tutorial({ slug }: { slug: keyof typeof tutorials }) {
  "use cache";
  const project = projectBySlug(slug)!;
  const { Component, toc } = tutorials[slug];
  const flow = flowsBySlug[slug];
  const hours = project.minutes ? Math.round(project.minutes / 60) : null;

  return (
    <ProgressScope slug={slug}>
    <div className="mx-auto max-w-[1440px] px-4">
      {/* ── lesson header ── */}
      <div className="pt-6 pb-4">
        <nav className="font-mono text-[13px] text-[var(--muted)]" aria-label="Breadcrumb">
          <Link href="/" className="hover:text-[var(--ink)]">Course</Link>
          <span className="mx-2">/</span>
          <span>Project {pad(project.number)} of 12</span>
        </nav>
        <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-3">
          <h1 className="font-mono text-[26px] font-extrabold leading-tight tracking-tight sm:text-[32px]">{project.title}</h1>
          <div className="flex flex-wrap gap-2">
            {hours ? <span className="chip chip-yellow">⏱ ~{hours} h</span> : null}
            <span className="chip chip-green">▮▮▯ Advanced</span>
            {flow ? <span className="chip chip-violet">☰ {flow.steps.length} steps</span> : null}
          </div>
        </div>
        <div className="mt-2 flex flex-wrap items-end justify-between gap-4">
          <p className="max-w-3xl text-[15.5px] leading-7 text-[var(--muted)]">{flow ? flow.subtitle : project.summary}</p>
          <ProjectProgress slug={slug} sections={toc.map((t) => t.id)} steps={flow?.steps.length ?? 0} />
        </div>
      </div>

      {flow ? <FlowPlayer flow={flow} /> : null}

      {/* ── the full tutorial ── */}
      <div className="mt-10 grid gap-8 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="hidden lg:block">
          <nav className="panel sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto p-4 text-sm" aria-label="On this page">
            <p className="mb-3 font-mono text-[11px] font-bold uppercase tracking-wider">On this page</p>
            <ul className="space-y-1.5">
              {toc.map((t) => (
                <li key={t.id}>
                  <TocLink id={t.id} label={t.label} />
                  {"children" in t && t.children ? (
                    <ul className="mt-1.5 space-y-1 border-l border-[var(--line)] pl-3">
                      {t.children.map((c) => (
                        <li key={c.id}><a href={`#${c.id}`} className="text-[12.5px] text-[var(--muted)] hover:text-[var(--ink)]">{c.label}</a></li>
                      ))}
                    </ul>
                  ) : null}
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <main className="min-w-0">
          <div className="panel px-5 py-6 sm:px-8 sm:py-8">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <p className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">The full build guide</p>
                <p className="mt-1 max-w-2xl text-[15px] leading-7">{project.summary}</p>
              </div>
            </div>
            <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--sheet)] px-4 py-3 text-[15px]">
              <span className="font-mono text-[11px] font-bold uppercase tracking-wider">Goal → shows</span>
              <p className="mt-1">{project.shows}</p>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {project.tags.map((t) => <span key={t} className="tag-soft">{t}</span>)}
            </div>
            <details className="mt-5 rounded-xl border border-[var(--line)] px-4 py-2 lg:hidden">
              <summary className="cursor-pointer py-1 font-mono text-sm font-bold">On this page</summary>
              <ul className="space-y-1 py-2 text-sm">
                {toc.map((t) => <li key={t.id}><TocLink id={t.id} label={t.label} /></li>)}
              </ul>
            </details>
            <div className="mt-4 max-w-[860px]">
              <Component project={project} />
            </div>
          </div>
        </main>
      </div>
    </div>
    </ProgressScope>
  );
}
