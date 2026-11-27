import { Icon } from "./icons";
import type { IconName, Tone } from "./types";

// Pure drawing primitives (no hooks), shared by the interactive player (client)
// and the static course map (server).

/** Hex-prism geometry: half width, half height of the top face, and side thickness. */
export const HEX = { a: 72, b: 36, t: 20 };
const CHAR = 7.3;   // approx. width of one 12px JetBrains Mono character

export function chipWidth(label: string, sub?: string) {
  const longest = Math.max(label.length * CHAR, (sub?.length ?? 0) * 5.9);
  return Math.round(longest + 46);
}

/** Radii used to stop arrows at a node's outline instead of its centre. */
export function nodeRadii(shape: "block" | "chip", label: string, sub?: string): [number, number] {
  if (shape === "chip") return [chipWidth(label, sub) / 2 + 6, sub ? 27 : 22];
  return [HEX.a + 6, HEX.b + HEX.t / 2 + 6];
}

const hex = (x: number, y: number, a: number, b: number) =>
  `${x - a},${y} ${x - a / 2},${y - b} ${x + a / 2},${y - b} ${x + a},${y} ${x + a / 2},${y + b} ${x - a / 2},${y + b}`;

export function IsoBlock({ x, y, label, sub, icon, tone, focused = false, scale = 1 }: {
  x: number; y: number; label: string; sub?: string; icon: IconName; tone: Tone; focused?: boolean; scale?: number;
}) {
  const { a, b, t } = { a: HEX.a * scale, b: HEX.b * scale, t: HEX.t * scale };
  const side = (pts: [number, number][]) => pts.map((p) => p.join(",")).join(" ");
  const silhouette = side([[x - a, y], [x - a / 2, y - b], [x + a / 2, y - b], [x + a, y], [x + a, y + t],
    [x + a / 2, y + b + t], [x - a / 2, y + b + t], [x - a, y + t]]);
  return (
    <g className="iso-node" data-tone={tone} data-focused={focused || undefined}>
      <polygon points={silhouette} transform="translate(2.5 3.5)" className="iso-drop" />
      <polygon points={side([[x - a, y], [x - a / 2, y + b], [x - a / 2, y + b + t], [x - a, y + t]])} className="iso-side-l" />
      <polygon points={side([[x - a / 2, y + b], [x + a / 2, y + b], [x + a / 2, y + b + t], [x - a / 2, y + b + t]])} className="iso-side-f" />
      <polygon points={side([[x + a / 2, y + b], [x + a, y], [x + a, y + t], [x + a / 2, y + b + t]])} className="iso-side-r" />
      <polygon points={hex(x, y, a, b)} className="iso-top" />
      <Icon name={icon} size={18 * scale} x={x - 9 * scale} y={y - (sub ? 27 : 21) * scale} className="iso-ink" />
      <text x={x} y={y + (sub ? 3 : 9) * scale} textAnchor="middle" className="iso-label" style={{ fontSize: 12.5 * scale }}>{label}</text>
      {sub ? <text x={x} y={y + 16 * scale} textAnchor="middle" className="iso-sub" style={{ fontSize: 9.2 * scale }}>{sub}</text> : null}
    </g>
  );
}

export function IsoChip({ x, y, label, sub, icon, tone, focused = false }: {
  x: number; y: number; label: string; sub?: string; icon: IconName; tone: Tone; focused?: boolean;
}) {
  const w = chipWidth(label, sub);
  const h = sub ? 44 : 34;
  return (
    <g className="iso-node iso-chip" data-tone={tone} data-focused={focused || undefined}>
      <rect x={x - w / 2 + 2} y={y - h / 2 + 3} width={w} height={h} rx={h / 2} className="iso-drop" />
      <rect x={x - w / 2} y={y - h / 2} width={w} height={h} rx={h / 2} className="iso-chip-body" />
      <Icon name={icon} size={16} x={x - w / 2 + 13} y={y - 8} className="iso-ink" />
      <text x={x - w / 2 + 36} y={y + (sub ? -1 : 4.5)} className="iso-label" style={{ fontSize: 12 }}>{label}</text>
      {sub ? <text x={x - w / 2 + 36} y={y + 12} className="iso-sub" style={{ fontSize: 9.5 }}>{sub}</text> : null}
    </g>
  );
}

/** A small rounded callout (badges, edge labels). */
export function Tag({ x, y, text, tone = "paper", anchor = "middle" }: {
  x: number; y: number; text: string; tone?: "paper" | "danger" | "ok"; anchor?: "middle" | "start";
}) {
  const w = text.length * 6.3 + 16;
  const left = anchor === "middle" ? x - w / 2 : x;
  return (
    <g className="iso-tag" data-tone={tone}>
      <rect x={left + 1.5} y={y - 11 + 2} width={w} height={22} rx={11} className="iso-drop" />
      <rect x={left} y={y - 11} width={w} height={22} rx={11} className="iso-tag-body" />
      <text x={left + w / 2} y={y + 3.8} textAnchor="middle" className="iso-tag-text">{text}</text>
    </g>
  );
}
