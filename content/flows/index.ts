import type { Flow } from "@/components/flow/types";
import { flow01 } from "./project-01";
import { flow02 } from "./project-02";
import { flow03 } from "./project-03";
import { flow04 } from "./project-04";

/** The interactive walkthrough for each live project, keyed by project slug. */
export const flowsBySlug: Record<string, Flow> = Object.fromEntries(
  [flow01, flow02, flow03, flow04].map((f) => [f.id, f]),
);
