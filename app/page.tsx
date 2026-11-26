import Link from "next/link";
import { projects } from "@/content/projects";
import { siteConfig } from "@/site.config";

export default function Home() {
  return (
    <main className="mx-auto max-w-7xl px-4">
      <section className="py-16 sm:py-24">
        <p className="mb-3 font-mono text-sm text-[var(--accent)]">Forward Deployed Engineer · project series</p>
        <h1 className="max-w-3xl text-4xl font-semibold tracking-tight sm:text-5xl">
          Learn the 12 projects that get you hired as an FDE.
        </h1>
        <p className="mt-5 max-w-2xl text-lg leading-8 text-[var(--muted)]">{siteConfig.tagline}</p>
        <ul className="mt-8 grid max-w-3xl gap-3 text-[15px] sm:grid-cols-3">
          {[
            ["🧸", "Every idea explained like you're five"],
            ["📋", "Every file shown in full, with a copy button"],
            ["📦", "Every project is a repo you can download and run"],
          ].map(([i, t]) => (
            <li key={t} className="rounded-xl border border-[var(--line)] bg-[var(--surface)] p-4">
              <span aria-hidden className="mr-1">{i}</span> {t}
            </li>
          ))}
        </ul>
      </section>

      <section id="projects" className="scroll-mt-20">
        <h2 className="mb-6 text-2xl font-semibold tracking-tight">Projects</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {projects.map((p) => {
            const card = (
              <div
                className={`flex h-full flex-col rounded-2xl border border-[var(--line)] bg-[var(--surface)] p-5 transition ${
                  p.status === "live" ? "hover:border-[var(--accent)]" : "opacity-60"
                }`}
              >
                <div className="mb-3 flex items-center justify-between">
                  <span className="font-mono text-sm text-[var(--accent)]">#{String(p.number).padStart(2, "0")}</span>
                  <span className={`rounded-full px-2 py-0.5 text-xs ${p.status === "live" ? "bg-[var(--accent-soft)] text-[var(--accent)]" : "text-[var(--muted)]"}`}>
                    {p.status === "live" ? `Ready · ~${Math.round((p.minutes ?? 60) / 60)}h` : "Coming soon"}
                  </span>
                </div>
                <h3 className="text-lg font-semibold leading-snug">{p.title}</h3>
                <p className="mt-2 flex-1 text-[15px] leading-6 text-[var(--muted)]">{p.summary}</p>
                {p.shows ? <p className="mt-3 text-sm"><b>Shows:</b> {p.shows}</p> : null}
                {p.tags.length ? (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {p.tags.map((t) => (
                      <span key={t} className="rounded-md border border-[var(--line)] px-1.5 py-0.5 font-mono text-[11px] text-[var(--muted)]">{t}</span>
                    ))}
                  </div>
                ) : null}
              </div>
            );
            return p.status === "live" ? (
              <Link key={p.slug} href={`/projects/${p.slug}`} className="block focus-visible:outline-2 focus-visible:outline-[var(--accent)] rounded-2xl">
                {card}
              </Link>
            ) : (
              <div key={p.slug}>{card}</div>
            );
          })}
        </div>
      </section>
    </main>
  );
}
