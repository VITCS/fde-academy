export interface ProjectMeta {
  number: number;
  slug: string;
  title: string;
  summary: string;
  shows: string;
  tags: string[];
  status: "live" | "soon";
  /** Folder under /projects and name of the standalone GitHub repo. */
  dir?: string;
  repo?: string;
  minutes?: number;
}

export const projects: ProjectMeta[] = [
  {
    number: 1,
    slug: "enterprise-sso-agent-delegation-broker",
    title: "Enterprise SSO & Agent Delegation Broker",
    summary:
      "An OIDC/SAML bridge that issues 5-minute, strictly scoped JWTs to AI agents acting on a user's behalf, with automatic revocation.",
    shows: "You can pass enterprise security reviews and manage non-human identities.",
    tags: ["OIDC", "SAML", "JWT", "RFC 8693", "Zero Trust", "TypeScript"],
    status: "live",
    dir: "01-sso-agent-broker",
    repo: "fde-01-sso-agent-broker",
    minutes: 150,
  },
  ...Array.from({ length: 11 }, (_, i): ProjectMeta => ({
    number: i + 2,
    slug: `project-${i + 2}`,
    title: `Project ${i + 2}`,
    summary: "Coming soon. Each project ships with a full walkthrough and its own downloadable repo.",
    shows: "",
    tags: [],
    status: "soon",
  })),
];

export const liveProjects = projects.filter((p) => p.status === "live");
export const projectBySlug = (slug: string) => projects.find((p) => p.slug === slug);
