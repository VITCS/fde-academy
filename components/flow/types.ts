// Data model for the interactive lesson diagrams ("flows").
// A flow is a cast of components (nodes), the wires between them (edges) and a
// story told in steps. Each step reveals nodes, lights up wires with moving packets,
// and explains what changed. Content lives in content/flows/*.ts.

export type Tone = "yellow" | "blue" | "green" | "violet" | "rose" | "orange" | "mint" | "slate";

export type IconName =
  | "user" | "users" | "briefcase" | "laptop" | "server" | "database" | "shield" | "shieldCheck"
  | "key" | "lock" | "ticket" | "bot" | "file" | "cloud" | "globe" | "package" | "cpu" | "search"
  | "scan" | "layers" | "filter" | "clock" | "eye" | "ban" | "bolt" | "alert" | "sparkle"
  | "terminal" | "wall" | "mail" | "scissors" | "archive" | "table" | "hash" | "network"
  | "receipt" | "gauge" | "check" | "helm" | "bug" | "box";

/** The silhouette of a component. Inferred from the icon when not given. */
export type NodeKind = "service" | "data" | "compute" | "model" | "gate" | "records" | "app";

export interface FlowNode {
  id: string;
  label: string;
  sub?: string;
  icon: IconName;
  tone: Tone;
  x: number;
  y: number;
  /** "block" = isometric hex prism (a system component), "chip" = flat card (a person, an outside thing). */
  shape?: "block" | "chip";
  kind?: NodeKind;
}

export interface FlowEdge {
  id: string;
  from: string;
  to: string;
  label?: string;
  /** Curve: 0 = straight, positive bends left of the from→to direction. */
  bend?: number;
}

export type PacketKind = "request" | "response" | "handshake" | "blocked";

export interface ActiveEdge {
  id: string;
  kind: PacketKind;
  /** Packets travel to → from instead of from → to. */
  reverse?: boolean;
  label?: string;
}

export type StepTag = "problem" | "idea" | "technique" | "attack" | "defence" | "result";

export interface FlowStep {
  title: string;
  /** Short label under the stepper dot. */
  short: string;
  tag: StepTag;
  body: string[];
  keyIdea?: string;
  changed?: string[];
  /** Nodes that appear at this step (they stay from then on). */
  add?: string[];
  remove?: string[];
  active?: ActiveEdge[];
  /** Nodes to highlight; the others are dimmed. */
  focus?: string[];
  /** Small callouts next to nodes, for this step only. */
  badges?: Record<string, string>;
  /** Metric values that change at this step (earlier values carry forward). */
  metrics?: Record<string, string>;
}

export interface Flow {
  id: string;
  title: string;
  subtitle: string;
  viewBox?: [number, number];
  metrics: { key: string; label: string; icon: IconName }[];
  nodes: FlowNode[];
  edges: FlowEdge[];
  steps: FlowStep[];
  learn: { text: string; at: number }[];
}
