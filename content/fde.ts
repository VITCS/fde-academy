import type { IconName, NodeKind, Tone } from "@/components/flow/types";

// What this course teaches, in one place: what a Forward Deployed Engineer is, and the
// walls between an AI demo and production that each project knocks down.

export const fde = {
  title: "What is a Forward Deployed Engineer?",
  lead: "A Forward Deployed Engineer is a software engineer who works inside a customer's company to take AI from a demo to production.",
  body: [
    "The model is the easy part. The job is everything around it: the customer's identity system, their locked-down network, their twenty-year-old data, their permission rules, their systems of record, their compliance team, and the people who have to stay accountable for what an agent does.",
    "Every project in this course is one of those walls, built for real: working code, tests that attack it, and the numbers to prove it holds.",
  ],
  traits: [
    { icon: "briefcase" as IconName, title: "On site", text: "You work inside the customer's environment and constraints, not your own." },
    { icon: "shield" as IconName, title: "Security first", text: "Every design starts from what their security team will ask." },
    { icon: "gauge" as IconName, title: "Proof, not slides", text: "You show measured results on their data and their systems." },
  ],
};

export interface Wall {
  project: number;
  name: string;
  question: string;
  demo: string;
  prod: string;
}

/** The demo version vs the production version, one wall per project. */
export const walls: Wall[] = [
  { project: 1, name: "Identity", question: "Who is this agent acting for?", demo: "One API key in a .env file", prod: "SSO login, 5-minute scoped tokens, instant revocation" },
  { project: 2, name: "Network", question: "The cluster has no internet.", demo: "Calls a public cloud API", prod: "Whole AI stack deployed offline, in one command" },
  { project: 3, name: "Legacy data", question: "The knowledge is in scans and COBOL.", demo: "Clean sample PDFs", prod: "OCR, mainframe exports, 10 years of mess, chunked" },
  { project: 4, name: "Data access", question: "Not everyone may see everything.", demo: "Everyone searches everything", prod: "Row-level permissions enforced inside retrieval" },
  { project: 5, name: "Systems of record", question: "The agent must touch SAP.", demo: "Mock JSON data", prod: "MCP server over a 2011 SOAP API, idempotent writes" },
  { project: 6, name: "Compliance", question: "No SSNs to a third-party model.", demo: "Paste anything into the prompt", prod: "PII swapped for tokens, restored per role, audited" },
  { project: 7, name: "Accountability", question: "A person must approve USD 50k.", demo: "The agent just does it", prod: "Durable Slack approval, survives crashes, one order" },
  { project: 8, name: "Data residency", question: "The data is too hot to move.", demo: "Send every ticket to a cloud model", prod: "An 8B model on their own GPU screens and triages first" },
  { project: 9, name: "Proof of value", question: "The CFO asks: is it worth it?", demo: "\"10,000 prompts this month!\"", prod: "Exact cost and measured time saved, per department" },
  { project: 10, name: "Pre-launch proof", question: "Would it have handled OUR tickets?", demo: "\"92% on a public benchmark\"", prod: "Their last 500 tickets replayed in shadow mode, gated per category" },
];

/** How each project looks across the site: a distinct shape and colour. */
export const projectLook: Record<number, { short: string; icon: IconName; tone: Tone; kind: NodeKind }> = {
  1: { short: "SSO broker", icon: "key", tone: "yellow", kind: "gate" },
  2: { short: "Air-gap", icon: "helm", tone: "violet", kind: "compute" },
  3: { short: "Legacy data", icon: "scan", tone: "orange", kind: "records" },
  4: { short: "Secure RAG", icon: "search", tone: "green", kind: "data" },
  5: { short: "ERP bridge", icon: "network", tone: "blue", kind: "service" },
  6: { short: "PII proxy", icon: "shield", tone: "rose", kind: "gate" },
  7: { short: "Approval gate", icon: "clock", tone: "mint", kind: "app" },
  8: { short: "Triage GPU", icon: "cpu", tone: "green", kind: "compute" },
  9: { short: "ROI dashboard", icon: "gauge", tone: "orange", kind: "app" },
  10: { short: "Shadow replay", icon: "archive", tone: "violet", kind: "records" },
};
export const soonLook = { short: "Coming soon", icon: "box" as IconName, tone: "slate" as Tone, kind: "service" as NodeKind };
