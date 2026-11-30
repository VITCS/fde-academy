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
  {
    number: 2,
    slug: "one-click-air-gapped-helm-deployer",
    title: "One-Click Air-Gapped Helm Deployer",
    summary:
      "Terraform/Helm scripts deploying the full AI stack (DB, Vector Store, LLM) into an isolated VPC with zero public egress.",
    shows: "You can deploy to banks, hospitals, and governments that ban public cloud APIs.",
    tags: ["Helm", "Terraform", "Kubernetes", "EKS", "Air-gap", "llama.cpp", "Qdrant"],
    status: "live",
    dir: "02-airgapped-helm-deployer",
    repo: "fde-02-airgapped-helm-deployer",
    minutes: 240,
  },
  {
    number: 3,
    slug: "unstructured-legacy-ingestor",
    title: "Unstructured Legacy Ingestor",
    summary:
      "OCR + mainframe DB connector turning 10 years of messy, scanned PDFs and COBOL exports into a clean, chunked vector store.",
    shows: "You can fuel AI with the messy, unstructured reality of enterprise data.",
    tags: ["OCR", "Tesseract", "COBOL", "EBCDIC", "DB2", "Hybrid search", "Python"],
    status: "live",
    dir: "03-legacy-ingestor",
    repo: "fde-03-legacy-ingestor",
    minutes: 300,
  },
  {
    number: 4,
    slug: "row-level-secure-rag-engine",
    title: "Row-Level Secure RAG Engine",
    summary:
      "A retrieval pipeline enforcing document-level RBAC inside PostgreSQL, so a junior employee's query physically cannot retrieve executive M&A chunks.",
    shows: "You prevent catastrophic internal data leaks at the retrieval layer.",
    tags: ["PostgreSQL RLS", "pgvector", "RBAC/ABAC", "JWT", "Red teaming", "Python"],
    status: "live",
    dir: "04-secure-rag",
    repo: "fde-04-row-level-secure-rag",
    minutes: 270,
  },
  {
    number: 5,
    slug: "raw-mcp-to-erp-bridge",
    title: "Raw MCP-to-ERP Bridge",
    summary:
      "A JSON-RPC Model Context Protocol server wrapping a 15-year-old on-prem SAP/Oracle SOAP API so agents can safely read and write records.",
    shows: "You give AI standardized hands to touch the customer's actual systems of record.",
    tags: ["MCP 2026-07-28", "JSON-RPC", "SOAP", "SAP BAPI", "Idempotency", "TypeScript"],
    status: "live",
    dir: "05-mcp-erp-bridge",
    repo: "fde-05-mcp-erp-bridge",
    minutes: 270,
  },
  {
    number: 6,
    slug: "deterministic-pii-unmasking-proxy",
    title: "Deterministic PII Unmasking Proxy",
    summary:
      "Middleware swapping SSNs and credit cards for UUIDs pre-inference and restoring them post-generation, with immutable audit logs.",
    shows: "You satisfy strict compliance teams without breaking the model's reasoning.",
    tags: ["PII", "Tokenization", "AES-GCM", "Audit chain", "Streaming", "Python"],
    status: "live",
    dir: "06-pii-proxy",
    repo: "fde-06-pii-unmasking-proxy",
    minutes: 240,
  },
  {
    number: 7,
    slug: "async-temporal-approval-gate",
    title: "Async Temporal Approval Gate",
    summary:
      "A durable workflow that pauses a high-stakes agent action (a USD 50,000 purchase order) until a human clicks Approve in Slack, surviving server crashes.",
    shows: "You build legally accountable, crash-resilient autonomous systems.",
    tags: ["Temporal", "Durable execution", "Slack", "Human in the loop", "Idempotency", "Python"],
    status: "live",
    dir: "07-approval-gate",
    repo: "fde-07-approval-gate",
    minutes: 240,
  },
  {
    number: 8,
    slug: "local-quantized-triage-node",
    title: "Local Quantized Triage Node",
    summary:
      "A 4-bit quantized 8B model on a single customer-owned GPU that screens PII and triages every ticket offline, before anything is routed to the cloud.",
    shows: "You know how to bring the model to the data when the data is too hot to move.",
    tags: ["AWQ", "vLLM", "Ollama", "Structured output", "PII", "Python"],
    status: "live",
    dir: "08-triage-node",
    repo: "fde-08-local-triage-node",
    minutes: 240,
  },
  {
    number: 9,
    slug: "department-level-finops-roi-dashboard",
    title: "Department-Level FinOps & ROI Dashboard",
    summary:
      "A telemetry pipeline attributing exact token spend, API costs and time saved to each customer team, to prove product value with numbers a CFO trusts.",
    shows: "You prevent enterprise churn by quantifying ROI in the customer's own metrics.",
    tags: ["OpenTelemetry", "FinOps", "Difference-in-differences", "Bootstrap", "Exact money", "Python"],
    status: "live",
    dir: "09-finops-roi",
    repo: "fde-09-finops-roi-dashboard",
    minutes: 240,
  },
  {
    number: 10,
    slug: "historical-shadow-replay-harness",
    title: "Historical Shadow Replay Harness",
    summary:
      "A pipeline replaying 500 real, messy past customer support tickets through the agent in shadow mode to prove accuracy before launch.",
    shows: "You prove the AI works on their data, not just on generic public benchmarks.",
    tags: ["Shadow mode", "Evaluation", "LLM-as-judge", "Statistics", "Ollama", "Python"],
    status: "live",
    dir: "10-shadow-replay",
    repo: "fde-10-shadow-replay-harness",
    minutes: 240,
  },
  ...Array.from({ length: 2 }, (_, i): ProjectMeta => ({
    number: i + 11,
    slug: `project-${i + 11}`,
    title: `Project ${i + 11}`,
    summary: "Coming soon. Each project ships with a full walkthrough and its own downloadable repo.",
    shows: "",
    tags: [],
    status: "soon",
  })),
];

export const liveProjects = projects.filter((p) => p.status === "live");
export const projectBySlug = (slug: string) => projects.find((p) => p.slug === slug);
