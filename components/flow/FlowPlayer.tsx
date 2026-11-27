"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Md } from "../Md";
import { flowKey, useFlowProgress, writeStored } from "@/lib/storage";
import { Icon } from "./icons";
import { IsoBlock, IsoChip, nodeRadii, Tag } from "./iso";
import type { ActiveEdge, Flow, FlowNode, PacketKind, StepTag } from "./types";

const TAGS: Record<StepTag, string> = {
  problem: "Problem", idea: "Key idea", technique: "Technique", attack: "Attack", defence: "Defence", result: "Result",
};

const PACKET_DUR = 1.8;

type Pt = { x: number; y: number };

function geometry(from: FlowNode, to: FlowNode, bend = 0) {
  const shapeOf = (n: FlowNode) => n.shape ?? "block";
  const dx = to.x - from.x, dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const trim = (n: FlowNode, sx: number, sy: number) => {
    const [rx, ry] = nodeRadii(shapeOf(n), n.label, n.sub);
    const t = 1 / Math.sqrt((sx / rx) ** 2 + (sy / ry) ** 2);
    return Math.min(t, len * 0.42);
  };
  const s0 = trim(from, ux, uy), s1 = trim(to, ux, uy);
  const a: Pt = { x: from.x + ux * s0, y: from.y + uy * s0 };
  const b: Pt = { x: to.x - ux * s1, y: to.y - uy * s1 };
  const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2;
  const c: Pt = { x: mx - uy * bend * len, y: my + ux * bend * len };
  // Point on the quadratic curve at t = 0.5 (for labels and the "blocked" marker).
  const mid: Pt = { x: 0.25 * a.x + 0.5 * c.x + 0.25 * b.x, y: 0.25 * a.y + 0.5 * c.y + 0.25 * b.y };
  return { a, b, c, mid };
}

/** Badges sit top-right of a node, or top-left if they would run off the stage. */
function badgeX(x: number, rx: number, text: string, width: number) {
  const w = text.length * 6.3 + 16;
  const right = x + rx * 0.5;
  return right + w > width - 6 ? Math.max(6, x - rx * 0.5 - w) : right;
}

const pathD = (a: Pt, c: Pt, b: Pt) => `M${a.x.toFixed(1)},${a.y.toFixed(1)} Q${c.x.toFixed(1)},${c.y.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`;

export function FlowPlayer({ flow }: { flow: Flow }) {
  const [step, setStep] = useState(0);
  const [playing, setPlaying] = useState(true);
  const svgRef = useRef<SVGSVGElement>(null);
  const rootRef = useRef<HTMLElement>(null);
  const visibleRef = useRef(false);
  const total = flow.steps.length;
  const current = flow.steps[step];
  const [vw, vh] = flow.viewBox ?? [960, 540];
  const byId = useMemo(() => Object.fromEntries(flow.nodes.map((n) => [n.id, n])), [flow.nodes]);

  // Which nodes are on stage: everything added up to this step, minus removals.
  const shown = useMemo(() => {
    const s = new Set<string>();
    flow.steps.slice(0, step + 1).forEach((st) => {
      st.add?.forEach((id) => s.add(id));
      st.remove?.forEach((id) => s.delete(id));
    });
    return s;
  }, [flow.steps, step]);
  const justAdded = useMemo(() => new Set(current.add ?? []), [current]);

  // Metric values carry forward from earlier steps.
  const metrics = useMemo(() => {
    const values: Record<string, string> = {};
    flow.steps.slice(0, step + 1).forEach((st) => Object.assign(values, st.metrics));
    return values;
  }, [flow.steps, step]);

  // How far this reader got (remembered in this browser only).
  const stored = useFlowProgress(flow.id);
  const maxSeen = Math.max(step, Math.min(stored, total - 1));

  // Deep links: #walkthrough-step-5 opens the player at step 5 (used by search).
  useEffect(() => {
    const apply = () => {
      const m = window.location.hash.match(/^#walkthrough-step-(\d+)$/);
      if (!m) return;
      setStep(Math.max(0, Math.min(total - 1, Number(m[1]) - 1)));
      rootRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    };
    const raf = requestAnimationFrame(apply);
    window.addEventListener("hashchange", apply);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("hashchange", apply); };
  }, [total]);

  // Restart the packet animations on every step, and honour pause / reduced motion.
  useEffect(() => {
    const svg = svgRef.current;
    if (!svg) return;
    svg.setCurrentTime(0);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (playing && !reduce) svg.unpauseAnimations(); else svg.pauseAnimations();
  }, [step, playing]);

  const go = useCallback((n: number) => {
    const next = Math.max(0, Math.min(total - 1, n));
    setStep(next);
    if (next > stored) writeStored(flowKey(flow.id), String(next));
  }, [total, stored, flow.id]);
  const replay = useCallback(() => { svgRef.current?.setCurrentTime(0); setPlaying(true); }, []);

  // Keyboard: ← → step and R replay while the player is on screen; Space pauses when it has focus.
  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;
    // "On screen" = a good chunk of the player is visible (it can be taller than the window).
    const io = new IntersectionObserver(([e]) => {
      visibleRef.current = e.isIntersecting && e.intersectionRect.height > Math.min(320, window.innerHeight * 0.4);
    }, { threshold: [0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.8, 1] });
    io.observe(el);
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement;
      if (t.closest("input, textarea, select, [contenteditable=true]") || e.metaKey || e.ctrlKey || e.altKey) return;
      if (!visibleRef.current) return;
      if (e.key === "ArrowRight") { e.preventDefault(); go(step + 1); }
      else if (e.key === "ArrowLeft") { e.preventDefault(); go(step - 1); }
      else if (e.key === "r" || e.key === "R") replay();
      else if (e.key === " " && el.contains(document.activeElement)) { e.preventDefault(); setPlaying((p) => !p); }
    };
    window.addEventListener("keydown", onKey);
    return () => { window.removeEventListener("keydown", onKey); io.disconnect(); };
  }, [go, replay, step]);

  const activeById = new Map((current.active ?? []).map((a) => [a.id, a]));
  const focus = current.focus ? new Set(current.focus) : null;
  // A wire appears once it has carried traffic, and stays (faded) afterwards.
  const usedEdges = new Set(flow.steps.slice(0, step + 1).flatMap((s) => (s.active ?? []).map((a) => a.id)));
  const visibleEdges = flow.edges.filter((e) => usedEdges.has(e.id) && shown.has(e.from) && shown.has(e.to));

  return (
    <section ref={rootRef} className="flow-player scroll-mt-20" aria-label={`Interactive walkthrough: ${flow.title}`}>
      <div className="grid gap-4 xl:grid-cols-[minmax(0,1fr)_360px]">
        {/* ── stage ── */}
        <div className="min-w-0 space-y-4">
          <div className="panel overflow-hidden">
            {flow.metrics.length ? (
              <div className="grid grid-cols-3 gap-1.5 border-b border-[var(--line)] p-2 sm:flex sm:flex-wrap sm:gap-2 sm:p-3">
                {flow.metrics.map((m) => {
                  const changed = current.metrics && m.key in current.metrics;
                  return (
                    <div key={m.key} className={`metric ${changed ? "metric-changed" : ""}`}>
                      <div className="flex items-center gap-1.5 truncate text-[9px] font-semibold uppercase tracking-wider text-[var(--muted)] sm:text-[10px]">
                        <Icon name={m.icon} size={12} /> {m.label}
                      </div>
                      <div className="mt-0.5 truncate font-mono text-[12.5px] font-bold sm:text-[15px]">{metrics[m.key] ?? "—"}</div>
                    </div>
                  );
                })}
              </div>
            ) : null}

            <div className="stage overflow-x-auto">
              <svg ref={svgRef} viewBox={`0 0 ${vw} ${vh}`} className="block h-auto w-full min-w-[640px]" role="img"
                aria-label={`Diagram, step ${step + 1}: ${current.title}`}>
                <defs>
                  {(["request", "response", "handshake", "blocked", "idle"] as const).map((k) => (
                    <marker key={k} id={`${flow.id}-arrow-${k}`} viewBox="0 0 10 10" refX="8.5" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
                      <path d="M1,1 L9,5 L1,9 z" className={`arrow-${k}`} />
                    </marker>
                  ))}
                </defs>

                {/* idle wires first, then active ones on top */}
                {visibleEdges.filter((e) => !activeById.has(e.id)).map((e) => {
                  const g = geometry(byId[e.from], byId[e.to], e.bend);
                  return <path key={e.id} d={pathD(g.a, g.c, g.b)} className="wire wire-idle" markerEnd={`url(#${flow.id}-arrow-idle)`} />;
                })}
                {visibleEdges.filter((e) => activeById.has(e.id)).map((e, i) => {
                  const act = activeById.get(e.id) as ActiveEdge;
                  const from = act.reverse ? byId[e.to] : byId[e.from];
                  const to = act.reverse ? byId[e.from] : byId[e.to];
                  const g = geometry(from, to, act.reverse ? -(e.bend ?? 0) : e.bend);
                  const id = `${flow.id}-p-${e.id}`;
                  return (
                    <g key={`${e.id}-${step}`} className="wire-in">
                      <path id={id} d={pathD(g.a, g.c, g.b)} className={`wire wire-${act.kind}`} markerEnd={`url(#${flow.id}-arrow-${act.kind})`} />
                      <Packet kind={act.kind} href={id} delay={i * 0.35} />
                      {act.kind === "blocked" ? (
                        <g className="blocked-x">
                          <circle cx={g.mid.x} cy={g.mid.y} r={11} />
                          <path d={`M${g.mid.x - 4.5},${g.mid.y - 4.5} l9,9 M${g.mid.x + 4.5},${g.mid.y - 4.5} l-9,9`} />
                        </g>
                      ) : null}
                    </g>
                  );
                })}

                {flow.nodes.filter((n) => shown.has(n.id)).map((n) => {
                  const isFocused = !!focus?.has(n.id);
                  const dim = !!focus && !isFocused;
                  return (
                    <g key={n.id} className={`node-wrap ${justAdded.has(n.id) ? "node-enter" : ""} ${dim ? "node-dim" : ""}`}>
                      {(n.shape ?? "block") === "chip"
                        ? <IsoChip {...n} focused={isFocused} />
                        : <IsoBlock {...n} focused={isFocused} />}
                    </g>
                  );
                })}

                {/* wire labels go on top of the blocks so they're never hidden */}
                {visibleEdges.filter((e) => activeById.has(e.id)).map((e) => {
                  const act = activeById.get(e.id) as ActiveEdge;
                  const label = act.label ?? e.label;
                  if (!label) return null;
                  const g = geometry(act.reverse ? byId[e.to] : byId[e.from], act.reverse ? byId[e.from] : byId[e.to], act.reverse ? -(e.bend ?? 0) : e.bend);
                  return (
                    <g key={`label-${e.id}-${step}`} className="badge-in">
                      <Tag x={g.mid.x} y={g.mid.y + (act.kind === "blocked" ? 24 : -16)} text={label} tone={act.kind === "blocked" ? "danger" : "paper"} />
                    </g>
                  );
                })}

                {Object.entries(current.badges ?? {}).map(([id, text]) => {
                  const n = byId[id];
                  if (!n || !shown.has(id)) return null;
                  const [rx, ry] = nodeRadii(n.shape ?? "block", n.label, n.sub);
                  const danger = /✕|denied|blocked|invisible|refused|0 rows|leak/i.test(text) && !/0 leaks/i.test(text);
                  const ok = /✓/.test(text);
                  return (
                    <g key={`${id}-${step}`} className="badge-in">
                      <Tag x={badgeX(n.x, rx, text, vw)} y={Math.max(16, n.y - ry - 8)} text={text} tone={danger ? "danger" : ok ? "ok" : "paper"} anchor="start" />
                    </g>
                  );
                })}
              </svg>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--line)] px-3 py-2.5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-[var(--muted)]">
                <Legend kind="request" label="request" />
                <Legend kind="response" label="response" />
                <Legend kind="handshake" label="handshake" />
                <Legend kind="blocked" label="blocked" />
              </div>
              <div className="flex gap-2">
                <button type="button" onClick={replay} className="icon-btn" aria-label="Replay animation (R)" title="Replay (R)">
                  <ReplayGlyph />
                </button>
                <button type="button" onClick={() => setPlaying((p) => !p)} className="icon-btn" aria-label={playing ? "Pause animation" : "Play animation"} title="Pause / play (Space)">
                  {playing ? <PauseGlyph /> : <PlayGlyph />}
                </button>
              </div>
            </div>
          </div>

          {/* ── stepper ── */}
          <div className="panel px-4 py-3">
            <div className="mb-2 flex items-center justify-between text-[11px] font-semibold uppercase tracking-wider">
              <span>In this lesson</span>
              <span className="text-[var(--muted)]">Step {step + 1} of {total}</span>
            </div>
            <ol className="stepper">
              {flow.steps.map((s, i) => (
                <li key={s.title} className="stepper-item" data-state={i === step ? "current" : i <= maxSeen ? "done" : "todo"}>
                  <button type="button" onClick={() => go(i)} aria-label={`Step ${i + 1}: ${s.title}`} aria-current={i === step ? "step" : undefined}>
                    {i + 1}
                  </button>
                  <span className="stepper-label">{s.short}</span>
                </li>
              ))}
            </ol>
          </div>
        </div>

        {/* ── explanation ── */}
        <div className="space-y-4">
          <div className="panel flex flex-col p-4 xl:sticky xl:top-20" aria-live="polite">
            <div className="flex items-center justify-between">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Step {step + 1} / {total}</span>
              <span className="step-tag" data-tag={current.tag}>{TAGS[current.tag]}</span>
            </div>
            <h3 className="mt-3 font-mono text-[19px] font-bold leading-snug">{current.title}</h3>
            <div className="mt-2 space-y-2.5 text-[14.5px] leading-6 text-[var(--ink-2)]">
              {current.body.map((p) => <p key={p}><Md>{p}</Md></p>)}
            </div>
            {current.keyIdea ? (
              <div className="key-idea mt-3">
                <div className="flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-wider"><Icon name="sparkle" size={13} /> Key idea</div>
                <p className="mt-1 text-[14px] leading-6"><Md>{current.keyIdea}</Md></p>
              </div>
            ) : null}
            {current.changed?.length ? (
              <div className="mt-3">
                <div className="text-[10px] font-bold uppercase tracking-wider text-[var(--muted)]">What changed</div>
                <ul className="mt-1.5 space-y-1">
                  {current.changed.map((c) => (
                    <li key={c} className="flex gap-2 text-[13.5px] leading-5"><span className="changed-plus">+</span><span><Md>{c}</Md></span></li>
                  ))}
                </ul>
              </div>
            ) : null}
            <div className="mt-4 flex gap-2">
              <button type="button" className="btn" onClick={() => go(step - 1)} disabled={step === 0}>← Back</button>
              {step < total - 1 ? (
                <button type="button" className="btn btn-primary flex-1 justify-between" onClick={() => go(step + 1)}>
                  <span className="truncate">Next: {flow.steps[step + 1].short}</span> <span aria-hidden>→</span>
                </button>
              ) : (
                <button type="button" className="btn btn-primary flex-1 justify-between" onClick={() => go(0)}>
                  <span>Start over</span> <span aria-hidden>↺</span>
                </button>
              )}
            </div>
            <p className="mt-2 hidden text-[10.5px] text-[var(--muted)] sm:block">
              <kbd>←</kbd> <kbd>→</kbd> step · <kbd>R</kbd> replay · <kbd>Space</kbd> pause
            </p>
          </div>

          <div className="panel p-4">
            <div className="text-[11px] font-semibold uppercase tracking-wider">You&apos;ll learn</div>
            <ul className="mt-2 space-y-2">
              {flow.learn.map((l) => {
                const done = Math.max(step, maxSeen) >= l.at;
                return (
                  <li key={l.text} className="flex gap-2.5 text-[13.5px] leading-5">
                    <span className={`learn-box ${done ? "learn-done" : ""}`} aria-hidden>{done ? <Icon name="check" size={12} strokeWidth={3} /> : null}</span>
                    <span className={done ? "" : "text-[var(--muted)]"}><Md>{l.text}</Md></span>
                  </li>
                );
              })}
            </ul>
          </div>
        </div>
      </div>
    </section>
  );
}

function Packet({ kind, href, delay }: { kind: PacketKind; href: string; delay: number }) {
  const blocked = kind === "blocked";
  return (
    <circle r={kind === "handshake" ? 5 : 6} className={`packet packet-${kind}`}>
      <animateMotion dur={`${PACKET_DUR}s`} begin={`${delay}s`} repeatCount="indefinite" calcMode="linear"
        keyPoints={blocked ? "0;0.5;0.5" : "0;1"} keyTimes={blocked ? "0;0.6;1" : "0;1"} fill="freeze">
        <mpath href={`#${href}`} />
      </animateMotion>
      <animate attributeName="opacity" dur={`${PACKET_DUR}s`} begin={`${delay}s`} repeatCount="indefinite"
        values={blocked ? "0;1;1;0" : "0;1;1;0"} keyTimes={blocked ? "0;0.1;0.6;0.75" : "0;0.08;0.9;1"} />
    </circle>
  );
}

function Legend({ kind, label }: { kind: PacketKind; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <svg width="12" height="12" viewBox="0 0 12 12" aria-hidden><circle cx="6" cy="6" r="4.5" className={`packet packet-${kind}`} /></svg>
      {label}
    </span>
  );
}

const PauseGlyph = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden><rect x="6" y="5" width="4" height="14" rx="1" /><rect x="14" y="5" width="4" height="14" rx="1" /></svg>
);
const PlayGlyph = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden><path d="M7 5l12 7-12 7z" /></svg>
);
const ReplayGlyph = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden>
    <path d="M3 12a9 9 0 1 0 3-6.7" /><path d="M3 4v5h5" />
  </svg>
);
