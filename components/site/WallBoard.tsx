"use client";

import Link from "next/link";
import { useState } from "react";
import { IsoBlock } from "@/components/flow/iso";
import { projectLook, walls } from "@/content/fde";

/** Demo vs production, one card per wall. A switch flips the whole board. */
export function WallBoard({ slugs }: { slugs: Record<number, string> }) {
  const [prod, setProd] = useState(true);
  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h3 className="font-mono text-[17px] font-bold">The walls between a demo and production</h3>
        <div className="seg" role="radiogroup" aria-label="Show the demo or the production version">
          <button type="button" role="radio" aria-checked={!prod} data-on={!prod || undefined} onClick={() => setProd(false)}>Demo</button>
          <button type="button" role="radio" aria-checked={prod} data-on={prod || undefined} onClick={() => setProd(true)}>Production</button>
        </div>
      </div>
      <ol className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {walls.map((w, i) => {
          const look = projectLook[w.project];
          return (
            <li key={w.name} className="wall-card" data-tone={look.tone} data-prod={prod || undefined} style={{ animationDelay: `${i * 40}ms` }}>
              <Link href={`/projects/${slugs[w.project]}`} className="flex h-full flex-col">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">Wall {String(i + 1).padStart(2, "0")}</div>
                    <div className="font-mono text-[16px] font-bold">{w.name}</div>
                  </div>
                  <svg viewBox="0 0 120 92" className="-mr-1 -mt-1 h-[62px] w-[80px] flex-none" aria-hidden>
                    <IsoBlock x={60} y={42} label="" icon={look.icon} tone={look.tone} kind={look.kind} scale={0.6} />
                  </svg>
                </div>
                <p className="mt-1 text-[13.5px] italic leading-5 text-[var(--muted)]">“{w.question}”</p>
                <div className="mt-3 flex-1 rounded-lg border border-dashed border-[var(--line-strong)] px-3 py-2">
                  <div className="font-mono text-[10px] font-bold uppercase tracking-wider">{prod ? "Production" : "Demo"}</div>
                  <p key={String(prod)} className={`wall-flip mt-0.5 text-[13.5px] leading-5 ${prod ? "" : "text-[var(--rust)] line-through decoration-1"}`}>{prod ? w.prod : w.demo}</p>
                </div>
                <div className="mt-3 font-mono text-[12px] font-semibold">Project {String(w.project).padStart(2, "0")} →</div>
              </Link>
            </li>
          );
        })}
        <li className="wall-card wall-soon">
          <div className="font-mono text-[11px] font-bold uppercase tracking-wider text-[var(--muted)]">Walls {String(walls.length + 1).padStart(2, "0")}–12</div>
          <div className="font-mono text-[16px] font-bold">Coming next</div>
          <p className="mt-1 text-[13.5px] leading-5 text-[var(--muted)]">{12 - walls.length} more projects, each a wall real customers hit after the first launch.</p>
        </li>
      </ol>
    </div>
  );
}
