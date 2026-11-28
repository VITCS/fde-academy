import type { ReactNode } from "react";
import { Icon } from "./icons";
import type { FlowNode, IconName, NodeKind, Tone } from "./types";

// Pure drawing primitives (no hooks), shared by the interactive player (client)
// and the static pages (server). Every component kind has its own silhouette, so a
// database never looks like a gateway and a model never looks like a server.

/** Hex-prism geometry: half width, half height of the top face, and side thickness. */
export const HEX = { a: 72, b: 36, t: 20 };
const CHAR = 7.3;   // approx. width of one 12px JetBrains Mono character

export function chipWidth(label: string, sub?: string) {
  const longest = Math.max(label.length * CHAR, (sub?.length ?? 0) * 5.9);
  return Math.round(longest + 46);
}

/** What a component looks like, from its icon, unless the flow says otherwise. */
const KIND_BY_ICON: Partial<Record<IconName, NodeKind>> = {
  database: "data", table: "data", hash: "data",
  server: "compute", cpu: "compute", terminal: "compute", package: "compute", box: "compute",
  sparkle: "model", cloud: "model", globe: "model", bot: "model",
  shield: "gate", shieldCheck: "gate", lock: "gate", wall: "gate", key: "gate", filter: "gate", ban: "gate",
  receipt: "records", archive: "records", file: "records", layers: "records", mail: "records", ticket: "records",
  laptop: "app", eye: "app", gauge: "app",
};

export function kindOf(n: Pick<FlowNode, "kind" | "icon" | "shape">): NodeKind | "chip" {
  if (n.shape === "chip") return "chip";
  return n.kind ?? KIND_BY_ICON[n.icon] ?? "service";
}

/** Radii used to stop arrows at a node's outline instead of its centre. */
export function nodeRadii(n: Pick<FlowNode, "kind" | "icon" | "shape" | "label" | "sub">): [number, number] {
  const k = kindOf(n);
  if (k === "chip") return [chipWidth(n.label, n.sub) / 2 + 6, n.sub ? 27 : 22];
  if (k === "app" || k === "records") return [78, 50];
  if (k === "model") return [80, 48];
  if (k === "data") return [72, 52];
  if (k === "gate") return [82, 56];
  return [HEX.a + 6, HEX.b + HEX.t / 2 + 6];
}

type P = [number, number];
const pts = (p: P[]) => p.map((q) => `${q[0].toFixed(1)},${q[1].toFixed(1)}`).join(" ");

/** A prism: any convex top polygon (listed clockwise on screen), extruded downwards by t. */
function Prism({ top, t, faceClass = "iso-top", led }: { top: P[]; t: number; faceClass?: string; led?: boolean }) {
  const sides: ReactNode[] = [];
  const cx = top.reduce((s, p) => s + p[0], 0) / top.length;
  top.forEach((p, i) => {
    const q = top[(i + 1) % top.length];
    // Outward normal of a clockwise polygon in screen space is (dy, -dx). Only front faces show.
    const nx = q[1] - p[1], ny = -(q[0] - p[0]);
    if (ny <= 0.01) return;
    const mx = (p[0] + q[0]) / 2;
    const cls = Math.abs(nx) < 0.5 * Math.abs(ny) ? "iso-side-f" : mx < cx ? "iso-side-l" : "iso-side-r";
    sides.push(<polygon key={i} points={pts([p, q, [q[0], q[1] + t], [p[0], p[1] + t]])} className={cls} />);
    if (led && cls === "iso-side-f") sides.push(<circle key={`l${i}`} cx={mx - 10} cy={(p[1] + q[1]) / 2 + t / 2} r={2.2} className="iso-led" />);
  });
  return <>{sides}<polygon points={pts(top)} className={faceClass} /></>;
}

const hexTop = (x: number, y: number, a: number, b: number): P[] =>
  [[x - a, y], [x - a / 2, y - b], [x + a / 2, y - b], [x + a, y], [x + a / 2, y + b], [x - a / 2, y + b]];
const octTop = (x: number, y: number, a: number, b: number): P[] =>
  Array.from({ length: 8 }, (_, i) => {
    const ang = Math.PI + Math.PI / 8 + (i * Math.PI) / 4;   // start left, go clockwise on screen
    return [x + a * Math.cos(ang), y + b * Math.sin(ang)] as P;
  });

interface ShapeProps {
  x: number; y: number; label: string; sub?: string; icon: IconName; tone: Tone;
  focused?: boolean; scale?: number; kind?: NodeKind;
}

/** Icon + label + sub, centred at (x, y). */
function Ink({ x, y, label, sub, icon, s, iconDy = 21 }: {
  x: number; y: number; label: string; sub?: string; icon: IconName; s: number; iconDy?: number;
}) {
  return (
    <g>
      <Icon name={icon} size={18 * s} x={x - 9 * s} y={y - (sub ? iconDy + 6 : iconDy) * s} className="iso-ink" />
      <text x={x} y={y + (sub ? 3 : 9) * s} textAnchor="middle" className="iso-label" style={{ fontSize: 12.5 * s }}>{label}</text>
      {sub ? <text x={x} y={y + 16 * s} textAnchor="middle" className="iso-sub" style={{ fontSize: 9.2 * s }}>{sub}</text> : null}
    </g>
  );
}

/** A system component. The silhouette depends on `kind`. */
export function IsoBlock(props: ShapeProps) {
  const { tone, focused = false, scale: s = 1 } = props;
  const kind = props.kind ?? KIND_BY_ICON[props.icon] ?? "service";
  return (
    <g className="iso-node" data-tone={tone} data-kind={kind} data-focused={focused || undefined}>
      {kind === "data" ? <Cylinder {...props} s={s} />
        : kind === "compute" ? <Rack {...props} s={s} />
        : kind === "model" ? <Cloud {...props} s={s} />
        : kind === "gate" ? <Gate {...props} s={s} />
        : kind === "records" ? <Records {...props} s={s} />
        : kind === "app" ? <Screen {...props} s={s} />
        : <Hex {...props} s={s} />}
    </g>
  );
}

type Inner = ShapeProps & { s: number };

/** Service: the classic hex prism. */
function Hex({ x, y, s, label, sub, icon }: Inner) {
  const { a, b, t } = { a: HEX.a * s, b: HEX.b * s, t: HEX.t * s };
  const top = hexTop(x, y, a, b);
  return (
    <>
      <polygon points={pts([...top.slice(0, 4), [x + a, y + t], [x + a / 2, y + b + t], [x - a / 2, y + b + t], [x - a, y + t]])} transform="translate(2.5 3.5)" className="iso-drop" />
      <Prism top={top} t={t} />
      <Ink x={x} y={y} s={s} label={label} sub={sub} icon={icon} />
    </>
  );
}

/** Data: a cylinder with a ring, the universal "database" glyph. */
function Cylinder({ x, y, s, label, sub, icon }: Inner) {
  const rx = 64 * s, ry = 25 * s, h = 34 * s;
  const top = y - 6 * s;
  const body = `M${x - rx},${top} L${x - rx},${top + h} A${rx},${ry} 0 0 0 ${x + rx},${top + h} L${x + rx},${top} Z`;
  return (
    <>
      <path d={body} transform="translate(2.5 3.5)" className="iso-drop" />
      <path d={body} className="iso-side-l" />
      <path d={`M${x - rx},${top + h * 0.5} A${rx},${ry} 0 0 0 ${x + rx},${top + h * 0.5}`} className="iso-ring" />
      <path d={body} className="iso-outline" />
      <ellipse cx={x} cy={top} rx={rx} ry={ry} className="iso-top" />
      <Ink x={x} y={top + 2 * s} s={s} iconDy={19} label={label} sub={sub} icon={icon} />
    </>
  );
}

/** Compute: three stacked slabs with status lights, like a rack of servers. */
function Rack({ x, y, s, label, sub, icon }: Inner) {
  const a = 68 * s, b = 32 * s, t = 9 * s, gap = 13 * s;
  return (
    <>
      <polygon points={pts(hexTop(x, y + 2 * gap, a, b).map(([px, py]) => [px, py + t] as P))} transform="translate(2.5 3.5)" className="iso-drop" />
      {[2, 1, 0].map((i) => <Prism key={i} top={hexTop(x, y + i * gap - gap, a, b)} t={t} led />)}
      <Ink x={x} y={y - gap} s={s} iconDy={20} label={label} sub={sub} icon={icon} />
    </>
  );
}

/** Model / outside service: a cloud with depth. */
function Cloud({ x, y, s, label, sub, icon }: Inner) {
  const c: [number, number, number][] = [[-46, 6, 23], [-18, -12, 30], [18, -9, 28], [48, 6, 22]];
  const base = { x: x - 46 * s, y: y + 4 * s, w: 94 * s, h: 25 * s };
  const layer = (dy: number, cls: string, stroke: boolean) => (
    <g className={cls} transform={`translate(0 ${dy})`}>
      {c.map(([cx, cy, r]) => <circle key={`${cx}`} cx={x + cx * s} cy={y + cy * s} r={r * s} className={stroke ? "cloud-edge" : undefined} />)}
      <rect x={base.x} y={base.y} width={base.w} height={base.h} className={stroke ? "cloud-edge" : undefined} />
    </g>
  );
  return (
    <>
      {layer(16 * s, "cloud-drop", true)}
      {layer(12 * s, "cloud-side", true)}
      {layer(12 * s, "cloud-side cloud-fill", false)}
      {layer(0, "cloud-top", true)}
      {layer(0, "cloud-top cloud-fill", false)}
      <Ink x={x} y={y + 6 * s} s={s} iconDy={24} label={label} sub={sub} icon={icon} />
    </>
  );
}

/** Gate: a tall octagonal pillar with a band, the checkpoint everything passes through. */
function Gate({ x, y, s, label, sub, icon }: Inner) {
  const a = 76 * s, b = 38 * s, t = 30 * s;
  const top = octTop(x, y - 4 * s, a, b);
  return (
    <>
      <polygon points={pts(octTop(x, y - 4 * s + t, a, b))} transform="translate(2.5 3.5)" className="iso-drop" />
      <Prism top={top} t={t} />
      <polyline points={pts(octTop(x, y - 4 * s + t * 0.45, a, b).slice(0, 5))} className="iso-ring" />
      <polygon points={pts(octTop(x, y - 4 * s, a * 0.82, b * 0.82))} className="iso-inset" />
      <Ink x={x} y={y - 4 * s} s={s} label={label} sub={sub} icon={icon} />
    </>
  );
}

/** Records: a stack of pages with a folded corner (logs, documents, orders, history). */
function Records({ x, y, s, label, sub, icon }: Inner) {
  const w = 132 * s, h = 64 * s, f = 14 * s;
  const sheet = (dx: number, dy: number, cls: string, key: string) => {
    const l = x - w / 2 + dx, tp = y - h / 2 + dy;
    return (
      <g key={key}>
        <polygon points={pts([[l, tp], [l + w - f, tp], [l + w, tp + f], [l + w, tp + h], [l, tp + h]])} className={cls} />
        <polygon points={pts([[l + w - f, tp], [l + w - f, tp + f], [l + w, tp + f]])} className="iso-side-r" />
      </g>
    );
  };
  return (
    <>
      <rect x={x - w / 2 + 14 * s} y={y - h / 2 + 14 * s} width={w} height={h} className="iso-drop" />
      {sheet(10 * s, 10 * s, "iso-side-r", "c")}
      {sheet(5 * s, 5 * s, "iso-side-l", "b")}
      {sheet(0, 0, "iso-top", "a")}
      {[0, 1, 2].map((i) => <line key={i} x1={x - w / 2 + 10 * s} x2={x - w / 2 + 26 * s} y1={y - h / 2 + (14 + i * 7) * s} y2={y - h / 2 + (14 + i * 7) * s} className="iso-ring" />)}
      <Ink x={x + 6 * s} y={y + 2 * s} s={s} iconDy={19} label={label} sub={sub} icon={icon} />
    </>
  );
}

/** App: a screen on a stand, for anything people look at. */
function Screen({ x, y, s, label, sub, icon }: Inner) {
  const w = 136 * s, h = 66 * s, d = 7 * s;
  const l = x - w / 2, tp = y - h / 2 - 8 * s;
  return (
    <>
      <ellipse cx={x + 2} cy={y + h / 2 + 12 * s} rx={34 * s} ry={9 * s} className="iso-drop" />
      <ellipse cx={x} cy={y + h / 2 + 8 * s} rx={34 * s} ry={9 * s} className="iso-side-l" />
      <rect x={x - 5 * s} y={tp + h} width={10 * s} height={16 * s} className="iso-side-r" />
      <rect x={l + d + 2} y={tp + d + 2} width={w} height={h} rx={8 * s} className="iso-drop" />
      <rect x={l + d} y={tp + d} width={w} height={h} rx={8 * s} className="iso-side-r" />
      <rect x={l} y={tp} width={w} height={h} rx={8 * s} className="iso-top" />
      <rect x={l + 6 * s} y={tp + 6 * s} width={w - 12 * s} height={h - 12 * s} rx={4 * s} className="iso-inset" />
      <Ink x={x} y={tp + h / 2 + 2 * s} s={s} iconDy={19} label={label} sub={sub} icon={icon} />
    </>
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

/** Any node, chip or block. */
export function IsoNode({ n, focused = false }: { n: FlowNode; focused?: boolean }) {
  return kindOf(n) === "chip" ? <IsoChip {...n} focused={focused} /> : <IsoBlock {...n} kind={n.kind} focused={focused} />;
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

// ── wire geometry (shared by the player and the home-page scene) ──
export type Pt = { x: number; y: number };

export function geometry(from: FlowNode, to: FlowNode, bend = 0) {
  const dx = to.x - from.x, dy = to.y - from.y;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len, uy = dy / len;
  const trim = (n: FlowNode, sx: number, sy: number) => {
    const [rx, ry] = nodeRadii(n);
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

export const pathD = (a: Pt, c: Pt, b: Pt) =>
  `M${a.x.toFixed(1)},${a.y.toFixed(1)} Q${c.x.toFixed(1)},${c.y.toFixed(1)} ${b.x.toFixed(1)},${b.y.toFixed(1)}`;
