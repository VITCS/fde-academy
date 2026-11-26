import type { Metadata } from "next";
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { liveProjects, projectBySlug } from "@/content/projects";
import Project01, { toc as toc01 } from "@/content/tutorials/project-01";
import Project02, { toc as toc02 } from "@/content/tutorials/project-02";
import Project03, { toc as toc03 } from "@/content/tutorials/project-03";
import Project04, { toc as toc04 } from "@/content/tutorials/project-04";

// Register each finished tutorial here as new projects are added.
const tutorials = {
  "enterprise-sso-agent-delegation-broker": { Component: Project01, toc: toc01 },
  "one-click-air-gapped-helm-deployer": { Component: Project02, toc: toc02 },
  "unstructured-legacy-ingestor": { Component: Project03, toc: toc03 },
  "row-level-secure-rag-engine": { Component: Project04, toc: toc04 },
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
    <div className="mx-auto max-w-3xl animate-pulse px-4 py-10" aria-busy="true" aria-label="Loading tutorial">
      <div className="h-4 w-28 rounded bg-[var(--line)]" />
      <div className="mt-6 h-9 w-3/4 rounded bg-[var(--line)]" />
      <div className="mt-4 h-5 w-full rounded bg-[var(--line)]" />
      <div className="mt-2 h-5 w-5/6 rounded bg-[var(--line)]" />
    </div>
  );
}

/** The whole tutorial depends only on `slug`, so it's cached per project. */
async function Tutorial({ slug }: { slug: keyof typeof tutorials }) {
  "use cache";
  const project = projectBySlug(slug)!;
  const { Component, toc } = tutorials[slug];

  return (
    <div className="mx-auto grid max-w-7xl gap-10 px-4 lg:grid-cols-[240px_minmax(0,1fr)]">
      <aside className="hidden lg:block">
        <nav className="sticky top-20 max-h-[calc(100vh-6rem)] overflow-y-auto py-8 text-sm" aria-label="On this page">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-[var(--muted)]">On this page</p>
          <ul className="space-y-1.5">
            {toc.map((t) => (
              <li key={t.id}>
                <a href={`#${t.id}`} className="text-[var(--muted)] hover:text-[var(--fg)]">{t.label}</a>
                {t.children ? (
                  <ul className="mt-1.5 space-y-1 border-l border-[var(--line)] pl-3">
                    {t.children.map((c) => (
                      <li key={c.id}><a href={`#${c.id}`} className="text-[13px] text-[var(--muted)] hover:text-[var(--fg)]">{c.label}</a></li>
                    ))}
                  </ul>
                ) : null}
              </li>
            ))}
          </ul>
        </nav>
      </aside>

      <main className="min-w-0 max-w-3xl py-10">
        <Link href="/#projects" className="text-sm text-[var(--muted)] hover:text-[var(--fg)]">← All projects</Link>
        <p className="mt-6 font-mono text-sm text-[var(--accent)]">Project {String(project.number).padStart(2, "0")} of 12</p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight sm:text-4xl">{project.title}</h1>
        <p className="mt-4 text-lg leading-8 text-[var(--muted)]">{project.summary}</p>
        <div className="mt-4 rounded-xl border border-[var(--line)] bg-[var(--surface)] px-4 py-3 text-[15px]">
          <b>Goal → Shows:</b> {project.shows}
        </div>
        <div className="mt-4 flex flex-wrap gap-1.5">
          {project.tags.map((t) => (
            <span key={t} className="rounded-md border border-[var(--line)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--muted)]">{t}</span>
          ))}
          {project.minutes ? <span className="px-1.5 py-0.5 text-[12px] text-[var(--muted)]">· about {Math.round(project.minutes / 60)} hours</span> : null}
        </div>
        <details className="mt-6 rounded-xl border border-[var(--line)] px-4 py-2 lg:hidden">
          <summary className="cursor-pointer py-1 text-sm font-medium">On this page</summary>
          <ul className="space-y-1 py-2 text-sm">
            {toc.map((t) => <li key={t.id}><a className="link" href={`#${t.id}`}>{t.label}</a></li>)}
          </ul>
        </details>
        <div className="mt-8">
          <Component project={project} />
        </div>
      </main>
    </div>
  );
}
