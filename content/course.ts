// The course index (projects + their sections), used by the drawer and the search palette.
import { flowsBySlug } from "./flows";
import { projects } from "./projects";
import { toc as toc01 } from "./tutorials/project-01";
import { toc as toc02 } from "./tutorials/project-02";
import { toc as toc03 } from "./tutorials/project-03";
import { toc as toc04 } from "./tutorials/project-04";
import { toc as toc05 } from "./tutorials/project-05";
import { toc as toc06 } from "./tutorials/project-06";
import { toc as toc07 } from "./tutorials/project-07";
import { toc as toc08 } from "./tutorials/project-08";
import { toc as toc09 } from "./tutorials/project-09";
import { toc as toc10 } from "./tutorials/project-10";

const tocs: Record<string, { id: string; label: string }[]> = {
  "enterprise-sso-agent-delegation-broker": toc01,
  "one-click-air-gapped-helm-deployer": toc02,
  "unstructured-legacy-ingestor": toc03,
  "row-level-secure-rag-engine": toc04,
  "raw-mcp-to-erp-bridge": toc05,
  "deterministic-pii-unmasking-proxy": toc06,
  "async-temporal-approval-gate": toc07,
  "local-quantized-triage-node": toc08,
  "department-level-finops-roi-dashboard": toc09,
  "historical-shadow-replay-harness": toc10,
};

export interface CourseEntry {
  number: number;
  slug: string;
  title: string;
  summary: string;
  live: boolean;
  sections: { id: string; label: string }[];
  /** Titles of the interactive walkthrough's steps (searchable). */
  steps: string[];
}

export const course: CourseEntry[] = projects.map((p) => ({
  number: p.number,
  slug: p.slug,
  title: p.title,
  summary: p.summary,
  live: p.status === "live",
  sections: (tocs[p.slug] ?? []).map(({ id, label }) => ({ id, label })),
  steps: (flowsBySlug[p.slug]?.steps ?? []).map((s) => `${s.title}. ${s.body.join(" ")}`),
}));
