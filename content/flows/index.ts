import type { Flow } from "@/components/flow/types";
import { flow01 } from "./project-01";
import { flow02 } from "./project-02";
import { flow03 } from "./project-03";
import { flow04 } from "./project-04";
import { flow05 } from "./project-05";
import { flow06 } from "./project-06";
import { flow07 } from "./project-07";
import { flow08 } from "./project-08";
import { flow09 } from "./project-09";
import { flow10 } from "./project-10";

/** The interactive walkthrough for each live project, keyed by project slug. */
export const flowsBySlug: Record<string, Flow> = Object.fromEntries(
  [flow01, flow02, flow03, flow04, flow05, flow06, flow07, flow08, flow09, flow10].map((f) => [f.id, f]),
);
