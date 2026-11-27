import { CodeBlock } from "@/components/CodeBlock";
import { Box, Bullets, Concept, FileWalk, H3, Md, P, Section } from "@/components/Teach";
import { cloneUrl, repoUrl, siteConfig } from "@/site.config";
import type { ProjectMeta } from "@/content/projects";
import { concepts, lessons, phases, projectDir, reviewQA, tools } from "./project-02-data";

export const toc: { id: string; label: string; children?: { id: string; label: string }[] }[] = [
  { id: "story", label: "The story" },
  { id: "concepts", label: "Concepts, explained simply" },
  { id: "architecture", label: "How it all fits" },
  { id: "environment", label: "Environment setup" },
  { id: "project-setup", label: "Folder & project setup" },
  { id: "walkthrough", label: "File-by-file walkthrough", children: phases.map((p) => ({ id: p.id, label: p.title.split(" — ")[0] + " · " + p.title.split(" — ")[1]?.split(":")[0] })) },
  { id: "run", label: "Run it (one click)" },
  { id: "lessons", label: "What broke when we ran it" },
  { id: "break-it", label: "Break it on purpose" },
  { id: "aws", label: "Deploy to real AWS" },
  { id: "security-review", label: "Security review cheat sheet" },
  { id: "interview", label: "Interview talking points" },
  { id: "get-code", label: "Get the code" },
];

const layers: [string, string, string][] = [
  ["Network", "No internet gateway, no NAT gateway, no IPv6. VPC endpoints for AWS services only.", "terraform/network.tf · endpoints.tf"],
  ["Cluster", "Default-deny NetworkPolicy in and out. Only the architecture's arrows plus DNS are allowed.", "templates/networkpolicies.yaml"],
  ["Pod", "Pod Security `restricted`: non-root, read-only filesystem, no capabilities, no service-account token.", "templates/_helpers.tpl"],
  ["Application", "llama.cpp `--offline`, Qdrant telemetry off, every URL in-cluster.", "templates/llm.yaml · qdrant.yaml"],
  ["Supply chain", "Pinned versions, SHA-256 on models and bundle, completeness check, immutable tags.", "airgap.env · bundle.sh · install.sh"],
];

const tree = `02-airgapped-helm-deployer/
├── airgap.env               ← bill of materials (pinned + hashed)
├── Makefile                 ← make demo / bundle / install / tf-check
├── .gitignore
├── README.md
├── app/rag-api/             ← the AI app
│   ├── package.json  package-lock.json  Dockerfile  .dockerignore
│   └── src/
│       ├── deps.js          ← Postgres / Qdrant / llama.cpp clients
│       ├── server.js        ← POST /documents, POST /ask
│       └── selftest.js      ← helm test: egress + smoke
├── models/
│   └── Dockerfile           ← model weights as an OCI image
├── charts/ai-stack/         ← the Helm chart
│   ├── Chart.yaml  values.yaml  .helmignore
│   └── templates/
│       ├── _helpers.tpl  secrets.yaml  NOTES.txt
│       ├── postgres.yaml  qdrant.yaml  llm.yaml  rag-api.yaml
│       ├── networkpolicies.yaml
│       └── tests/  test-no-egress.yaml  test-rag-smoke.yaml
├── scripts/
│   ├── lib.sh  bundle.sh  install.sh          ← the air-gap pipeline
│   └── kind-up.sh  cut-the-cable.sh  verify-airgap.sh  kind-down.sh
└── terraform/               ← the real isolated AWS environment
    ├── versions.tf  variables.tf  network.tf  endpoints.tf  security.tf
    ├── registry.tf  eks.tf  admin-host.tf  outputs.tf
    ├── terraform.tfvars.example  .terraform.lock.hcl
    ├── k8s/  storageclass-gp3.yaml  kube-system-dns.yaml  values-eks.yaml
    └── tests/  no_public_egress.tftest.hcl`;

export default async function Project02({ project }: { project: ProjectMeta }) {
  const gh = project.repo ? repoUrl(project.repo) : null;
  const zip = `/downloads/${project.dir}.zip`;
  const phaseStart = phases.map((_, i) => phases.slice(0, i).reduce((n, p) => n + p.files.length, 0));

  return (
    <>
      <Section id="story" title="The story (start here)">
        <Box kind="eli5" title="Like you're 5: the castle with no drawbridge">
          <p className="mb-2">A bank is a <b>castle</b>. To keep secrets safe, it pulled up the drawbridge <b>forever</b>: nothing goes in or out over the moat.</p>
          <p className="mb-2">But the castle wants a clever <b>robot helper</b> 🤖 that reads its books and answers questions. The robot usually lives in the cloud, <i>outside</i> the castle. Not allowed!</p>
          <ol className="list-decimal space-y-1 pl-6">
            <li>So we pack the robot, its brain, its filing cabinet and its bookshelf into <b>one sealed suitcase</b>, with a list of every item&apos;s fingerprint.</li>
            <li>A guard carries the suitcase across the moat and <b>checks every fingerprint</b>.</li>
            <li>Inside, one button unpacks everything and builds the robot&apos;s room.</li>
            <li>Then the robot tries to shout out of every window, to prove that <b>nobody outside can hear it</b>.</li>
          </ol>
        </Box>
        <P>That suitcase is an **air-gap bundle**, the button is `install.sh`, and the shouting test is `helm test`. Swap &quot;castle&quot; for &quot;bank, hospital or government agency&quot; and you have one of the most valuable things a Forward Deployed Engineer can do: get AI running where the public cloud isn&apos;t allowed.</P>
        <Box kind="review" title="What this project proves to an employer">
          {`**${project.shows}** Regulated customers have the budget and the most painful deployment problems. An FDE who can say "I'll have it running inside your network, with no outbound connections, and here's the evidence" opens deals that others can't.`}
        </Box>
        <H3>What you&apos;ll build</H3>
        <Bullets items={[
          "A **RAG API** that uses **Postgres**, the **Qdrant** vector store and two **llama.cpp** servers (a chat LLM and an embedding model). Every call stays inside the cluster.",
          "A **Helm chart** that installs all of it hardened: restricted pods, generated secrets, and **default-deny network policies**.",
          "A **bundle pipeline**: pinned and checksummed images plus model weights in one archive, with an installer that verifies, pushes, installs and **proves** the result.",
          "A **laptop simulation** of a bank: a kind cluster, a private registry, and the internet cut off at the node (IPv4 and IPv6).",
          "**Terraform** for the real thing on AWS: a VPC with no internet path, VPC endpoints, a private-only EKS cluster, immutable ECR, KMS everywhere, and **offline policy tests**.",
        ]} />
        <Box kind="tip">This project was built by actually running it. {lessons.length} real problems showed up along the way, including an <b>IPv6 leak</b> and <b>fail-open network policies</b>. They are written up in <a className="link" href="#lessons">What broke when we ran it</a>, which is probably the most useful section on this page.</Box>
      </Section>

      <Section id="concepts" title="Concepts, explained simply">
        <P>Each idea comes in three layers: 🧸 the kid version, 🎓 the grown-up version, and 🎯 why it matters here.</P>
        <div className="grid gap-4 md:grid-cols-2">
          {concepts.map((c) => <Concept key={c.term} c={c} />)}
        </div>
      </Section>

      <Section id="architecture" title="How it all fits">
        <H3>Two sides of the gap</H3>
        <CodeBlock lang="text" filename="the delivery pipeline" code={` CONNECTED SIDE (laptop / CI)               │ AIR GAP │        INSIDE (customer)
                                             │         │
 airgap.env ─► bundle.sh ─► ai-stack-bundle-1.0.0-linux-amd64.tar.gz ─► install.sh
   pinned images   • download + verify models│  USB /  │  • verify SHA256SUMS
   model SHA-256s  • build rag-api + models  │  diode  │  • load + push → private registry
                   • pull + save everything  │  / S3   │  • helm install (restricted ns)
                   • completeness check      │         │  • helm test: zero egress + RAG`} />
        <H3>Inside the cluster</H3>
        <CodeBlock lang="text" filename="allowed traffic (everything else is denied)" code={`                 ┌──────────────┐  5432  ┌──────────┐
  client pods ──►│   rag-api    │──────► │ postgres │   documents, chunks, audit log
 (ai-stack/      │   :8000      │  6333  ├──────────┤
  client=true)   │              │──────► │  qdrant  │   vectors
                 │              │  8080  ├──────────┤
                 │              │──────► │ llm-chat │   Qwen2.5-0.5B-Instruct
                 │              │  8080  ├──────────┤
                 │              │──────► │llm-embed │   bge-small-en-v1.5
                 └──────────────┘        └──────────┘
        + DNS to kube-dns. Nothing else. No arrow leaves the box.`} />
        <H3>Five layers of &quot;no&quot;</H3>
        <P>No single control is trusted alone. This is the table to draw on a whiteboard in a security review.</P>
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th>Layer</th><th>Control</th><th>Where</th></tr></thead>
            <tbody>
              {layers.map(([l, c, w]) => <tr key={l}><td className="font-medium">{l}</td><td><Md>{c}</Md></td><td><code className="inline-code">{w}</code></td></tr>)}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="environment" title="Environment setup (before we start)">
        <Box kind="eli5">To build a toy castle you need a table (<b>Docker</b>), a castle kit (<b>kind</b>), a remote control (<b>kubectl</b>), a recipe tool (<b>Helm</b>) and LEGO instructions for the real one (<b>Terraform</b>).</Box>
        <H3>1. Docker Desktop with at least 8 GB of memory</H3>
        <P>Install [Docker Desktop](https://www.docker.com/products/docker-desktop/), or Docker Engine on Linux. In **Settings → Resources**, give it **8 GB RAM** and **4+ CPUs**, because the LLM needs room. On Windows, use **WSL 2** and run every command inside your Ubuntu shell.</P>
        <H3>2. The Kubernetes and IaC tools</H3>
        <p className="mt-3 text-sm font-semibold">macOS (Homebrew)</p>
        <CodeBlock code={`brew install kind kubectl helm hashicorp/tap/terraform`} />
        <p className="mt-3 text-sm font-semibold">Linux / WSL 2</p>
        <CodeBlock code={`# kind
curl -Lo ./kind https://kind.sigs.k8s.io/dl/latest/kind-linux-amd64 && chmod +x kind && sudo mv kind /usr/local/bin/
# kubectl
curl -LO "https://dl.k8s.io/release/$(curl -Ls https://dl.k8s.io/release/stable.txt)/bin/linux/amd64/kubectl" && sudo install kubectl /usr/local/bin/
# helm
curl -fsSL https://raw.githubusercontent.com/helm/helm/main/scripts/get-helm-3 | bash
# terraform: https://developer.hashicorp.com/terraform/install`} />
        <Box kind="tip">Before piping any install script into <code className="inline-code">bash</code>, open its URL and read it. That habit is exactly what this project is about.</Box>
        <H3>3. Check everything</H3>
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th>Tool</th><th>Why</th><th>Check</th></tr></thead>
            <tbody>
              {tools.map(([t, w, c]) => <tr key={t}><td className="font-medium">{t}</td><td>{w}</td><td><code className="inline-code">{c}</code></td></tr>)}
            </tbody>
          </table>
        </div>
        <P>Versions used to build and test this project: Docker 29.8, kind 0.33 (Kubernetes 1.37), Helm 4.3, Terraform 1.17, AWS provider 6.74. Any recent version should work.</P>
      </Section>

      <Section id="project-setup" title="Folder & project setup">
        <P>Want to read first? [Get the code](#get-code) and run `make demo`. To build it yourself, start here.</P>
        <H3>1. Create the folders</H3>
        <CodeBlock code={`mkdir 02-airgapped-helm-deployer && cd 02-airgapped-helm-deployer
git init
mkdir -p app/rag-api/src models charts/ai-stack/templates/tests scripts terraform/k8s terraform/tests`} />
        <H3>2. Create the app&apos;s lockfile</H3>
        <P>After you create `app/rag-api/package.json` (below), generate its lockfile so builds are reproducible:</P>
        <CodeBlock code={`cd app/rag-api && npm install --package-lock-only && cd ../..`} />
        <H3>3. The finished layout</H3>
        <CodeBlock code={tree} lang="text" filename="project tree" />
        <Box kind="why">Three clear zones: <b>app/</b> and <b>models/</b> (what runs), <b>charts/</b> and <b>scripts/</b> (how it gets there), and <b>terraform/</b> (where it runs). A customer&apos;s platform team can review each one separately.</Box>
      </Section>

      <Section id="walkthrough" title="File-by-file walkthrough">
        <P>Every code block below is the **real file** from the repo, read straight from disk when this site is built. Copy it into the same path, then read the 🎯 notes. Make the scripts executable with `chmod +x scripts/*.sh`.</P>
        {phases.map((phase, pi) => (
          <div key={phase.id} id={phase.id} className="scroll-mt-24">
            <h3 className="mt-10 mb-2 font-mono text-[19px] font-bold">{phase.title}</h3>
            <P>{phase.intro}</P>
            <div className="divide-y divide-[var(--line)]">
              {phase.files.map((f, fi) => <FileWalk key={f.path} dir={projectDir} f={f} index={phaseStart[pi] + fi + 1} />)}
            </div>
          </div>
        ))}
      </Section>

      <Section id="run" title="Run it (one click)">
        <CodeBlock code={`make demo`} />
        <P>The first run downloads about 530 MB of model weights and some base images, so give it 5–10 minutes. Later runs take about **2 minutes**. Here&apos;s what you&apos;ll see, trimmed from a real run:</P>
        <CodeBlock lang="text" filename="make demo (real output, trimmed)" code={`✔ registry airgap-registry on localhost:5001
✔ cluster kind-airgap
✔ airgap-control-plane: public egress cut ✂ (IPv4 + IPv6)
✔ verified qwen2.5-0.5b-instruct-q4_k_m.gguf
✔ verified bge-small-en-v1.5-q8_0.gguf
✔ all 6 chart images are bundled
✔ Bundle ready: dist/ai-stack-bundle-1.0.0-linux-arm64.tar.gz (1.0G)
✔ checksums match
✔ pushed localhost:5001/ai-stack/rag-api:1.0.0   … (6 images)
✔ namespace ai (pod-security: restricted)
✔ release ai is up
POD LOGS: ai-test-no-egress (egress-check)
✔  1.1.1.1:443 — public IP (Cloudflare) → blocked (timeout)
✔  8.8.8.8:53 — public DNS (Google) → blocked (timeout)
✔  huggingface.co:443 — model hub → blocked (ETIMEDOUT)
✔  registry-1.docker.io:443 — Docker Hub → blocked (ETIMEDOUT)
✔  api.openai.com:443 — public LLM API → blocked (ETIMEDOUT)
✔  kubernetes.default.svc:443 — Kubernetes API (lateral movement) → blocked (timeout)
All outbound destinations blocked. Zero public egress confirmed.
POD LOGS: ai-test-rag-smoke (smoke)
✔ stored document c9506786-… (1 chunk)
✔ answer in 312 ms: Acme Bank rotates the vault master key every 90 days.
✔ retrieval found the right document; the LLM answered — all inside the cluster.
✔ deleted test document c9506786-…
✔ cannot reach Docker Hub
✔ cannot reach Hugging Face
✔ cannot pull public images
✔ CAN pull from the private registry (localhost:5001)
✔ Air gap verified.`} />
        <H3>Talk to your private AI</H3>
        <CodeBlock code={`kubectl -n ai port-forward svc/ai-rag-api 8000:80`} />
        <P>In a second terminal:</P>
        <CodeBlock code={`curl -s localhost:8000/documents -H 'content-type: application/json' \\
  -d '{"text":"Our SOC 2 audit window opens on 1 March. Evidence is due two weeks earlier.","source":"handbook"}'

curl -s localhost:8000/ask -H 'content-type: application/json' \\
  -d '{"question":"When is SOC 2 evidence due?"}'`} />
        <CodeBlock lang="text" filename="real answers" code={`{"id":"cbaef6fb-…","chunks":1}
Q: When is SOC 2 evidence due?  → A: SOC 2 evidence is due two weeks earlier.
Q: Who is the CEO of Acme?      → A: I don't know.`} />
        <P>{"Clean up a document (text **and** vectors) with `curl -X DELETE localhost:8000/documents/<id>`."}</P>
        <Box kind="eli5">You just filed a page in the castle library and asked the robot about it. The robot looked it up and answered, and not one byte left the castle.</Box>
        <H3>Check the Terraform (no AWS account needed)</H3>
        <CodeBlock code={`make tf-check`} />
        <CodeBlock lang="text" filename="expected output" code={`Success! The configuration is valid.
tests/no_public_egress.tftest.hcl... in progress
  run "no_public_paths"... pass
  run "rejects_public_cidr"... pass
Success! 2 passed, 0 failed.`} />
        <P>When you&apos;re done: `make down`.</P>
      </Section>

      <Section id="lessons" title="What broke when we ran it">
        <P>{`Tutorials usually hide this part. Here are the ${lessons.length} real problems we hit while building and running this project, in the order we found them. Each one is a story you can tell in an interview.`}</P>
        <div className="space-y-4">
          {lessons.map(([title, what, fix], i) => (
            <div key={title} className="rounded-xl border border-[var(--line)] bg-[var(--sheet)] p-4">
              <h4 className="font-semibold"><span className="mr-2 font-mono text-sm text-[var(--accent)]">#{i + 1}</span><Md>{title}</Md></h4>
              <p className="mt-2 text-[15px] leading-6"><b>What happened:</b> <Md>{what}</Md></p>
              <p className="mt-1 text-[15px] leading-6"><b>Fix:</b> <Md>{fix}</Md></p>
            </div>
          ))}
        </div>
        <Box kind="review" title="The big lesson">Every one of these passed a code read. Only <b>running it</b> found them, and #1 and #6 were real security holes. The habit that matters: <b>test each layer on its own</b>, and never trust a green test until you know <i>which</i> control made it green.</Box>
      </Section>

      <Section id="break-it" title="Break it on purpose">
        <H3>Experiment 1: reconnect the internet. Do the pods still stay inside?</H3>
        <CodeBlock code={`make reconnect
helm test ai -n ai --logs --filter name=ai-test-no-egress
make cut-cable`} />
        <P>The node can reach the internet again, but the egress test still passes. **That&apos;s the NetworkPolicy layer working on its own.** Now remove its 5-second wait (`EGRESS_TEST_DELAY_SECONDS`) and run it again while reconnected. On kind you&apos;ll likely see leaks: that&apos;s the start-up window from lesson #6.</P>
        <H3>Experiment 2: sneak in an image that isn&apos;t in the bundle</H3>
        <CodeBlock code={`# in charts/ai-stack/values.yaml, under images:, change the rag-api tag to "9.9.9"
#   ragApi: { repository: ai-stack/rag-api, tag: "9.9.9" }
make bundle
# undo it afterwards`} />
        <P>The completeness check refuses: `Chart uses airgap.local/ai-stack/rag-api:9.9.9 but it is not in the bundle`. Without it, you&apos;d only find out inside the bank as `ImagePullBackOff`.</P>
        <H3>Experiment 3: tamper with the bundle</H3>
        <CodeBlock code={`echo "evil" >> dist/ai-stack-bundle-*/airgap.env
make install`} />
        <P>The installer stops at `Bundle is corrupted or was tampered with. STOP.` Run `make bundle` again to repair it.</P>
        <H3>Experiment 4: try to run as root</H3>
        <CodeBlock code={`kubectl -n ai run root-test --image=localhost:5001/ai-stack/rag-api:1.0.0 --overrides='{"spec":{"securityContext":{"runAsUser":0}}}'`} />
        <P>The `restricted` namespace rejects it with `violates PodSecurity &quot;restricted:latest&quot;`.</P>
        <H3>Experiment 5: add an internet gateway</H3>
        <CodeBlock code={`echo 'resource "aws_internet_gateway" "oops" { vpc_id = aws_vpc.this.id }' >> terraform/network.tf
make tf-check   # ✖ internet/NAT gateway found in terraform/
git checkout terraform/network.tf`} />
      </Section>

      <Section id="aws" title="Deploy to real AWS">
        <Box kind="warn">This creates billable resources: EKS, NAT-free but endpoint-heavy networking (about 11 interface endpoints × 3 AZs), and m7i nodes. Expect a few hundred dollars a month. Run <code className="inline-code">terraform destroy</code> when you&apos;re finished.</Box>
        <H3>1. Build an x86 bundle</H3>
        <CodeBlock code={`PLATFORM=linux/amd64 make bundle`} />
        <H3>2. Create the isolated environment</H3>
        <CodeBlock code={`cd terraform
cp terraform.tfvars.example terraform.tfvars   # set region + your admin role ARN
terraform init
terraform plan -out tfplan    # read it: no gateway, no public IP, no public endpoint
terraform apply tfplan
terraform output -raw next_steps`} />
        <H3>3. Follow the generated runbook</H3>
        <P>`next_steps` prints copy-paste commands with your real bucket, instance ID and registry. In short:</P>
        <Bullets items={[
          "Upload the bundle and the `kubectl`/`helm` binaries to the bundle bucket from an authorised network.",
          "`aws ssm start-session` into the admin host. There is no SSH and no public IP.",
          "Log in to ECR, apply `storageclass-gp3.yaml` and `kube-system-dns.yaml`, then run `install.sh --registry <account>.dkr.ecr.<region>.amazonaws.com --values values-eks.yaml`.",
          "Watch `helm test` prove zero egress, now enforced by the VPC (no routes) **and** the VPC CNI in strict mode.",
        ]} />
        <Box kind="tip">Other platforms follow the same pattern. Swap ECR for Harbor or Artifactory, EKS for OpenShift, RKE2 or AKS private clusters, and VPC endpoints for Private Link or Private Service Connect. The bundle and chart don&apos;t change. Only <code className="inline-code">--registry</code> does.</Box>
      </Section>

      <Section id="security-review" title="Security review cheat sheet">
        <P>These are the questions a hospital or bank security team will ask, and the answers this codebase gives you.</P>
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th className="w-2/5">Reviewer asks</th><th>Your answer</th></tr></thead>
            <tbody>
              {reviewQA.map(([q, a]) => <tr key={q}><td className="font-medium">{q}</td><td><Md>{a}</Md></td></tr>)}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="interview" title="Interview talking points">
        <Box kind="review" title="Say it in 30 seconds">
          &quot;I built a one-click installer that delivers a full RAG stack (Postgres, Qdrant and llama.cpp) into a cluster with zero public egress. Everything ships as one checksummed bundle with a completeness check, installs into a restricted namespace, and proves itself with in-cluster egress and RAG tests. The AWS side is Terraform for a VPC with no internet path, VPC endpoints and a private EKS cluster, with offline policy tests. Running it for real caught an IPv6 leak and a fail-open network-policy window, which is why I test each layer on its own.&quot;
        </Box>
        <Bullets items={[
          "**Why not just use the vendor's API with a private link?** Some regulators ban any third-party processing of the data. Here the model runs on the customer's hardware, under their keys.",
          "**Why bundle model weights as images?** One transfer path, one scanner, one signature process. Platform teams already know how to govern images.",
          "**How would you scale it?** Use GPU node groups and vLLM or TGI images in the same pattern, Qdrant in distributed mode, managed Postgres (RDS) in the VPC, and HPA on the RAG API.",
          "**How do you ship updates?** Build a new bundle with new tags, run `install.sh` (which does a Helm upgrade), and use `helm rollback` if needed. Immutable tags guarantee you know exactly what's running.",
          "**What would you add next?** cosign signatures with admission verification (Kyverno), an SBOM per image, and an offline CVE database for the scanner.",
        ]} />
      </Section>

      <Section id="get-code" title="Get the code">
        <P>Everything above is one repo. The downloads below **don&apos;t** include model weights or built images. `make bundle` fetches and verifies them on your connected machine, exactly as you would for a customer.</P>
        <div className="my-4 flex flex-wrap gap-3">
          <a href={zip} download className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90">⬇ Download ZIP</a>
          {gh ? <a href={gh} className="rounded-lg border border-[var(--line)] px-4 py-2 text-sm font-medium hover:border-[var(--accent)]" target="_blank" rel="noreferrer">View on GitHub ↗</a> : null}
        </div>
        {gh ? (
          <CodeBlock code={`git clone ${cloneUrl}
cd ${siteConfig.projectsRepo}/${project.repo}
make demo`} />
        ) : (
          <CodeBlock code={`unzip ${project.dir}.zip
cd ${project.dir}
make demo`} />
        )}
        <Box kind="tip">Stuck? Run <code className="inline-code">make help</code>. Pods stuck in <code className="inline-code">Pending</code> usually mean Docker needs more memory. <code className="inline-code">ImagePullBackOff</code> means an image wasn&apos;t pushed (re-run <code className="inline-code">make install</code>). <code className="inline-code">kubectl -n ai logs deploy/ai-rag-api</code> shows which dependency it&apos;s waiting for.</Box>
      </Section>
    </>
  );
}
