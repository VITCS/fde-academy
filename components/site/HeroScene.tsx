"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { geometry, IsoNode, pathD } from "@/components/flow/iso";
import type { FlowNode } from "@/components/flow/types";
import { projectLook, walls } from "@/content/fde";

// A customer's company as a blueprint: people, identity, old documents, a knowledge base,
// the ERP, an AI agent, a third-party model outside the walls, and Slack. Each project
// lights up the part of this picture it makes production-ready.

const NODES: FlowNode[] = [
  { id: "people", label: "Employees", sub: "the customer's staff", icon: "users", tone: "yellow", x: 112, y: 64, shape: "chip" },
  { id: "idp", label: "Identity", sub: "Okta · Entra · SSO", icon: "key", tone: "yellow", x: 128, y: 196, kind: "gate" },
  { id: "scans", label: "Old records", sub: "scans · COBOL", icon: "scan", tone: "orange", x: 122, y: 392, kind: "records" },
  { id: "kb", label: "Knowledge", sub: "permission-aware", icon: "search", tone: "green", x: 318, y: 470, kind: "data" },
  { id: "agent", label: "AI agent", sub: "does the work", icon: "bot", tone: "blue", x: 352, y: 284, kind: "service" },
  { id: "erp", label: "SAP / ERP", sub: "SOAP · since 2011", icon: "server", tone: "slate", x: 566, y: 452, kind: "compute" },
  { id: "slack", label: "Slack", sub: "approve · reject", icon: "laptop", tone: "mint", x: 586, y: 300, kind: "app" },
  { id: "proxy", label: "PII proxy", sub: "tokens, not SSNs", icon: "shield", tone: "rose", x: 568, y: 150, kind: "gate" },
  { id: "gpu", label: "Triage GPU", sub: "8B · 4-bit · offline", icon: "cpu", tone: "green", x: 372, y: 150, kind: "compute" },
  { id: "roi", label: "ROI report", sub: "cost vs value", icon: "gauge", tone: "orange", x: 252, y: 64, kind: "app" },
  { id: "llm", label: "LLM", sub: "third-party model", icon: "sparkle", tone: "violet", x: 640, y: 44, kind: "model" },
];
const EDGES = [
  { id: "people-idp", from: "people", to: "idp" },
  { id: "idp-agent", from: "idp", to: "agent" },
  { id: "scans-kb", from: "scans", to: "kb", bend: 0.15 },
  { id: "kb-agent", from: "kb", to: "agent" },
  { id: "agent-erp", from: "agent", to: "erp" },
  { id: "agent-slack", from: "agent", to: "slack" },
  { id: "agent-proxy", from: "agent", to: "proxy" },
  { id: "proxy-llm", from: "proxy", to: "llm" },
  { id: "gpu-agent", from: "gpu", to: "agent" },
  { id: "gpu-proxy", from: "gpu", to: "proxy" },
  { id: "agent-roi", from: "agent", to: "roi", bend: -0.2 },
];
/** Which parts of the picture each project builds. "wall" lights up the network boundary. */
const LIGHTS: Record<number, { nodes: string[]; edges: string[]; wall?: boolean }> = {
  1: { nodes: ["people", "idp", "agent"], edges: ["people-idp", "idp-agent"] },
  2: { nodes: ["agent", "kb", "erp"], edges: [], wall: true },
  3: { nodes: ["scans", "kb"], edges: ["scans-kb"] },
  4: { nodes: ["kb", "agent"], edges: ["kb-agent"] },
  5: { nodes: ["agent", "erp"], edges: ["agent-erp"] },
  6: { nodes: ["agent", "proxy", "llm"], edges: ["agent-proxy", "proxy-llm"] },
  7: { nodes: ["agent", "slack", "erp"], edges: ["agent-slack", "agent-erp"] },
  8: { nodes: ["gpu", "agent", "proxy", "llm"], edges: ["gpu-agent", "gpu-proxy", "proxy-llm"] },
  9: { nodes: ["roi", "agent", "people"], edges: ["agent-roi"] },
  10: { nodes: ["scans", "kb", "agent", "slack"], edges: ["scans-kb", "kb-agent"] },
};

export function HeroScene({ live }: { live: { number: number; slug: string; title: string }[] }) {
  const [sel, setSel] = useState(live[0]?.number ?? 1);
  const [auto, setAuto] = useState(true);
  const byId = useMemo(() => Object.fromEntries(NODES.map((n) => [n.id, n])), []);
  const light = LIGHTS[sel] ?? { nodes: [], edges: [] };
  const wall = walls.find((w) => w.project === sel);
  const project = live.find((p) => p.number === sel);

  // Tour the projects until the reader picks one.
  useEffect(() => {
    if (!auto || live.length < 2) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setSel((n) => {
      const i = live.findIndex((p) => p.number === n);
      return live[(i + 1) % live.length].number;
    }), 3400);
    return () => clearInterval(t);
  }, [auto, live]);

  const pick = (n: number) => { setAuto(false); setSel(n); };

  return (
    <div className="panel overflow-hidden">
      <div className="flex items-center justify-between border-b border-[var(--line)] px-4 py-2.5 font-mono text-[11px] font-bold uppercase tracking-wider">
        <span>Inside a customer&apos;s company</span>
        <span className="flex items-center gap-1.5 text-[var(--muted)]">
          <span className={`h-1.5 w-1.5 rounded-full ${auto ? "animate-pulse bg-[var(--accent)]" : "bg-[var(--line-strong)]"}`} />
          {auto ? "touring" : "pick a project"}
        </span>
      </div>

      <div className="blueprint relative">
        <svg viewBox="0 0 740 560" className="block h-auto w-full" role="img" aria-label="Where each project fits inside a customer's company">
          {/* the customer's network: the thing project 2 makes air-gapped */}
          <rect x="22" y="128" width="696" height="418" rx="22" className="scene-wall" data-on={light.wall || undefined} />
          <text x="40" y="150" className="scene-wall-label" data-on={light.wall || undefined}>
            {light.wall ? "AIR-GAPPED CLUSTER · NO INTERNET" : "CUSTOMER NETWORK"}
          </text>

          {EDGES.map((e) => {
            const g = geometry(byId[e.from], byId[e.to], e.bend);
            const on = light.edges.includes(e.id);
            const id = `scene-${e.id}`;
            return (
              <g key={e.id}>
                <path id={id} d={pathD(g.a, g.c, g.b)} className={on ? "scene-wire-on" : "scene-wire"} />
                {on ? (
                  <circle r="6" className="packet packet-request">
                    <animateMotion key={sel} dur="1.6s" repeatCount="indefinite"><mpath href={`#${id}`} /></animateMotion>
                  </circle>
                ) : null}
              </g>
            );
          })}

          {NODES.map((n) => {
            const on = light.nodes.includes(n.id);
            return (
              <g key={n.id} className="scene-node" data-on={on || undefined}>
                <IsoNode n={n} focused={on} />
              </g>
            );
          })}
        </svg>

      </div>

      <div className="scene-card-row">
        {wall && project ? (
          <Link key={sel} href={`/projects/${project.slug}`} className="scene-card group">
            <div className="flex items-center gap-2 font-mono text-[11px] font-bold uppercase tracking-wider">
              <span className={`chip chip-${projectLook[sel]?.tone ?? "green"}`}>{String(sel).padStart(2, "0")} · {wall.name}</span>
            </div>
            <p className="mt-2 font-mono text-[14px] font-bold leading-snug">{wall.question}</p>
            <p className="mt-1 text-[13px] leading-5 text-[var(--muted)]">
              <s className="opacity-70">{wall.demo}</s> → <span className="text-[var(--ink)]">{wall.prod}</span>
            </p>
            <p className="mt-2 text-[12.5px] font-semibold text-[var(--accent)]">Open “{project.title}” <span className="inline-block transition group-hover:translate-x-0.5">→</span></p>
          </Link>
        ) : null}
      </div>

      <div className="flex flex-wrap gap-1.5 border-t border-[var(--line)] p-3" role="tablist" aria-label="Projects">
        {Array.from({ length: 12 }, (_, i) => i + 1).map((n) => {
          const isLive = live.some((p) => p.number === n);
          const look = projectLook[n];
          return (
            <button key={n} type="button" role="tab" aria-selected={sel === n} disabled={!isLive}
              onClick={() => pick(n)} onMouseEnter={() => isLive && pick(n)}
              className="scene-pill" data-tone={look?.tone ?? "slate"} data-on={sel === n || undefined}
              title={isLive ? walls.find((w) => w.project === n)?.name : "Coming soon"}>
              {String(n).padStart(2, "0")}{look ? <span className="hidden sm:inline"> {look.short}</span> : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}
