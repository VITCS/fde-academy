import { IsoBlock } from "@/components/flow/iso";
import type { IconName, Tone } from "@/components/flow/types";
import type { ProjectMeta } from "@/content/projects";

// The 12 projects as an isometric path, three rows that snake left → right → left.
const look: Record<number, { short: string; icon: IconName; tone: Tone }> = {
  1: { short: "SSO broker", icon: "key", tone: "yellow" },
  2: { short: "Air-gap", icon: "helm", tone: "violet" },
  3: { short: "Legacy data", icon: "scan", tone: "orange" },
  4: { short: "Secure RAG", icon: "shieldCheck", tone: "green" },
  5: { short: "ERP bridge", icon: "network", tone: "blue" },
  6: { short: "PII proxy", icon: "shield", tone: "rose" },
  7: { short: "Approval gate", icon: "clock", tone: "mint" },
};

export function CourseMap({ projects }: { projects: ProjectMeta[] }) {
  const xs = [90, 250, 410, 570];
  const pos = projects.map((p, i) => {
    const row = Math.floor(i / 4), col = i % 4;
    return { p, x: row % 2 === 0 ? xs[col] : xs[3 - col], y: 90 + row * 175 };
  });
  return (
    <svg viewBox="0 0 660 520" className="block h-auto w-full" role="img" aria-label="Course map of all 12 projects">
      {pos.slice(1).map((b, i) => {
        const a = pos[i];
        const live = a.p.status === "live" && b.p.status === "live";
        return <line key={b.p.slug} x1={a.x} y1={a.y + 12} x2={b.x} y2={b.y + 12} className={live ? "map-wire-live" : "map-wire"} />;
      })}
      {pos.map(({ p, x, y }) => {
        const l = look[p.number] ?? { short: "Coming soon", icon: "box" as IconName, tone: "slate" as Tone };
        const block = <IsoBlock x={x} y={y} label={l.short} sub={`Project ${String(p.number).padStart(2, "0")}`} icon={l.icon} tone={l.tone} scale={0.8} />;
        return p.status === "live" ? (
          <a key={p.slug} href={`/projects/${p.slug}`} className="map-node" aria-label={`Project ${p.number}: ${p.title}`}>
            <title>{`Project ${p.number}: ${p.title}`}</title>
            {block}
          </a>
        ) : (
          <g key={p.slug} className="map-node" data-soon="">{block}</g>
        );
      })}
    </svg>
  );
}
