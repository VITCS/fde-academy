import type { ConceptDef, FileEntry } from "@/components/Teach";

export const projectDir = "02-airgapped-helm-deployer";

export const concepts: ConceptDef[] = [
  {
    term: "Air gap",
    eli5: "A toy castle with the drawbridge **pulled up for good**. Nothing comes in or goes out over the moat. If you want a new toy inside, you carry it in by hand, and the guard checks it first.",
    grown: "A network with no route to the public internet. Software arrives as a **bundle** that is transferred by an approved path (USB, data diode, scanned S3 drop) and verified on arrival.",
    why: "Banks, hospitals, defence and governments run regulated workloads this way. If your install does `docker pull` or `pip install` at runtime, it simply fails there.",
  },
  {
    term: "Egress (and why \"zero public egress\" matters)",
    eli5: "Egress means **going out**. Zero public egress means no toy, letter or whisper can leave the castle, even if a spy is hiding inside.",
    grown: "Outbound network traffic. Blocking it stops data exfiltration, telemetry phone-home, supply-chain malware fetching payloads, and LLM calls to public APIs.",
    why: "The question every regulated buyer asks is: \"Can this system send our data anywhere?\" The answer must be **no**, with evidence.",
  },
  {
    term: "VPC, subnet & route table",
    eli5: "A **VPC** is your own fenced garden in the cloud. **Subnets** are flower beds inside it. The **route table** is the signpost that says which gate each path leads to.",
    grown: "A VPC is an isolated virtual network with a private CIDR (e.g. `10.42.0.0/16`). Subnets live in one availability zone. Route tables decide where packets go. Ours only knows \"inside the VPC\".",
    why: "No route to `0.0.0.0/0` (anywhere) means packets for the internet have nowhere to go. That is the network-level air gap.",
  },
  {
    term: "Internet gateway & NAT gateway",
    eli5: "The **front door** (internet gateway) and the **mail slot** (NAT gateway, so you can send letters out without people seeing your house). We build a house with **neither**.",
    grown: "An IGW gives public IPs two-way internet access. A NAT gateway lets private instances reach out. An **egress-only IGW** does the same for IPv6.",
    why: "Our Terraform contains none of them, and `make tf-check` fails the build if anyone adds one.",
  },
  {
    term: "VPC endpoints (PrivateLink)",
    eli5: "Secret **underground tunnels** from your garden straight to the few shops you really need (the image shop, the key shop), so you never walk on the public street.",
    grown: "Interface endpoints put a private IP for an AWS service (ECR, STS, EKS…) inside your subnets. A gateway endpoint (S3) adds a route to S3 only, and endpoint policies restrict which buckets are reachable.",
    why: "EKS nodes must still pull images, get credentials and register. Endpoints make that work **without internet**.",
  },
  {
    term: "Container images & registries",
    eli5: "An image is a **lunchbox** with an app and everything it needs packed inside. A registry is the **fridge** where lunchboxes are kept until someone takes one out.",
    grown: "OCI images are layered, content-addressed filesystems. Registries (Docker Hub, ECR, Harbor, Artifactory) store and serve them. Kubernetes pulls them by reference (`registry/repo:tag`).",
    why: "In an air gap the cluster can only use the customer's **private** registry, so every image must be re-tagged and pushed there.",
  },
  {
    term: "Model weights as an OCI image",
    eli5: "Instead of carrying the robot's brain in a separate bag, we put it in a **lunchbox too**, so it goes through the same fridge and the same checks.",
    grown: "We `COPY` the `.gguf` file into a tiny busybox image. An init container copies it into a shared volume for llama.cpp. The weights get the same registry, scanning, signing and audit trail as code.",
    why: "One transfer path is easier to approve than two. Security teams already know how to govern images.",
  },
  {
    term: "Kubernetes in five words each",
    eli5: "**Pod**: a lunch table for containers. **Deployment**: keep N tables set. **StatefulSet**: tables with name cards and their own cupboards (disks). **Service**: a fixed phone number for a group of tables.",
    grown: "Pods run containers. Deployments manage stateless replicas. StatefulSets give stable identity plus PersistentVolumeClaims. Services give stable DNS names and virtual IPs.",
    why: "The chart uses all four: StatefulSets for Postgres/Qdrant, Deployments for the LLMs and API, Services so they can find each other.",
  },
  {
    term: "Helm, charts & values",
    eli5: "A **recipe card** with blanks: \"bake ___ cupcakes with ___ icing\". The chart is the card, `values.yaml` fills the blanks, and Helm bakes it into the cluster.",
    grown: "Helm renders Go-templated Kubernetes YAML with values, installs it as a versioned **release**, and supports upgrade, rollback and `helm test` hooks.",
    why: "One packaged `.tgz` installs the whole stack identically at every customer. Only `global.imageRegistry` changes.",
  },
  {
    term: "NetworkPolicy (default-deny)",
    eli5: "Every lunch table gets a **\"no talking\" sign**. Then we add a few notes: \"table A may talk to table B\". Nobody may talk to anyone outside the room.",
    grown: "Namespaced firewall rules enforced by the CNI. Selecting a pod with a policy that has no rules denies everything. Extra policies add specific allowed flows.",
    why: "**Defence in depth.** Once a pod's policies are programmed, it can't reach the internet even with a misconfigured VPC. We measured this with the node's internet switched back on. We also measured a gap: brand-new pods were unrestricted for a moment on kind. That's why you need both layers.",
  },
  {
    term: "Pod Security Standards (restricted)",
    eli5: "House rules for every container: no being the boss (root), no superpowers, and you can't scribble on the walls (read-only filesystem).",
    grown: "The `restricted` profile requires non-root users, no privilege escalation, dropped capabilities, and the seccomp RuntimeDefault profile. It's enforced per namespace by a label.",
    why: "Reviewers check this box first. Our namespace **enforces** it, so a non-compliant pod is rejected, not just warned about.",
  },
  {
    term: "Terraform (Infrastructure as Code)",
    eli5: "A **LEGO instruction booklet** for the cloud. You write what the castle should look like, and Terraform builds it exactly the same every time.",
    grown: "Declarative HCL files describe resources. `terraform plan` shows the diff, `apply` makes it so, and state tracks what exists. `terraform test` can assert properties, even against a mock provider.",
    why: "Customers' change boards approve **code**, not clicks. Policy tests turn \"no internet gateway\" into a build failure, not a hope.",
  },
  {
    term: "Checksums & supply-chain integrity",
    eli5: "Counting the sweets in the bag **before** and **after** the trip. If the number changes, someone opened the bag.",
    grown: "SHA-256 digests pin model downloads (`airgap.env`) and every bundle file (`SHA256SUMS`). The installer refuses a mismatched bundle. Production adds signatures (cosign) and SBOMs.",
    why: "\"How do you know what you deployed is what you built?\" is a standard question in regulated security reviews.",
  },
  {
    term: "RAG (Retrieval-Augmented Generation)",
    eli5: "Before answering, the robot **looks in your notebook** for the right page, then answers using that page instead of guessing.",
    grown: "Text is split into chunks and embedded into vectors (Qdrant). A question is embedded too, the nearest chunks are retrieved, and the LLM answers using only them.",
    why: "It's the most common enterprise AI workload, and here every piece of it runs **inside** the customer's walls.",
  },
];

export const tools: [string, string, string][] = [
  ["Docker Desktop", "Builds and runs containers; also runs kind's nodes.", "docker version"],
  ["kind", "Kubernetes-in-Docker: a real cluster on your laptop.", "kind version"],
  ["kubectl", "The Kubernetes command line.", "kubectl version --client"],
  ["Helm", "Packages and installs the chart.", "helm version --short"],
  ["Terraform", "Builds the AWS network and cluster; runs the policy tests offline.", "terraform version"],
  ["AWS CLI (optional)", "Only for the real AWS deployment.", "aws --version"],
];

export interface FilePhase {
  id: string;
  title: string;
  intro: string;
  files: FileEntry[];
}

export const phases: FilePhase[] = [
  {
    id: "p2-bom",
    title: "Phase A — The bill of materials and the one-click entry point",
    intro: "Before writing any code, decide **exactly** what will travel across the air gap. Everything is pinned, everything has a checksum, and one `make` command drives the rest.",
    files: [
      {
        path: "airgap.env",
        role: "The bill of materials: pinned third-party images, base images, and model URLs with SHA-256 checksums.",
        eli5: "The packing list for the trip. Every item has an exact name and a fingerprint, so nobody can swap one for a look-alike.",
        why: [
          "**Pinned tags** (`17.12-alpine3.24`, `server-b12767`), never `latest`. Inside a bank you can't go back and re-download when something changes.",
          "Model downloads have **SHA-256 checksums**. `bundle.sh` refuses to build if a byte differs.",
          "`BUNDLE_REGISTRY=airgap.local` is a neutral name. The customer's registry name is only known at install time.",
          "It's plain `KEY=value` shell syntax, so any script can `source` it with no parser needed.",
        ],
      },
      {
        path: ".gitignore",
        role: "Keeps gigabytes of bundles, cached models and Terraform state out of git.",
        eli5: "A \"don't pack\" list: the giant suitcase (`dist/`) and the secret diary (`tfstate`) stay out.",
        why: [
          "`terraform.tfstate` can contain secrets and resource IDs. It belongs in an encrypted remote backend, never in git.",
          "`.terraform.lock.hcl` **is** committed, which pins the exact AWS provider version for everyone.",
        ],
      },
      {
        path: "Makefile",
        role: "The \"one click\": `make demo`, `make bundle`, `make install`, `make tf-check`, …",
        eli5: "A remote control with labelled buttons. `make demo` presses five buttons in the right order for you.",
        why: [
          "`make help` lists every target from its `##` comment. That's documentation you can't forget to update.",
          "`demo` chains `kind-up → cut-cable → bundle → install → verify`, the whole story with one command.",
          "`tf-check` greps for forbidden resource types (`aws_internet_gateway`, `aws_nat_gateway`, …) **before** running the Terraform tests.",
          "Variables like `REGISTRY ?= localhost:5001` can be overridden: `make install REGISTRY=harbor.bank.internal`.",
        ],
      },
    ],
  },
  {
    id: "p2-app",
    title: "Phase B — The AI application and the model images",
    intro: "A small RAG service that uses all three backends. The key property: **every URL it calls is inside the cluster.** It also carries the self-tests that `helm test` runs.",
    files: [
      {
        path: "app/rag-api/package.json",
        role: "One runtime dependency: `pg` (the Postgres driver).",
        eli5: "The ingredients list. Short lists are easier to check for bad ingredients.",
        why: [
          "We use Node's built-in `fetch` and `http` instead of Express/axios. Fewer dependencies means a smaller CVE surface to explain to the customer.",
          "`package-lock.json` pins the exact versions. The Dockerfile uses `npm ci` so builds are reproducible.",
        ],
      },
      {
        path: "app/rag-api/src/deps.js",
        role: "Clients for Postgres, Qdrant and the two llama.cpp servers, plus a dependency health check.",
        eli5: "The phone book. Every number in it is an **inside** number: no calls to the outside world.",
        why: [
          "llama.cpp exposes **OpenAI-compatible** endpoints (`/v1/chat/completions`, `/v1/embeddings`), so code written for OpenAI ports over by changing one URL.",
          "Every request has a timeout (`AbortSignal.timeout`). A hung dependency must never hang the API forever.",
          "Postgres is the **system of record** (documents, chunks, audit log). Qdrant only holds vectors and IDs.",
          "The helper checks `content-type` before parsing JSON. Qdrant's `/readyz` answers in plain text, a bug we caught by actually running it.",
          "The four health checks run in parallel with `Promise.all`, so the readiness probe answers fast.",
        ],
      },
      {
        path: "app/rag-api/src/server.js",
        role: "The HTTP API: `POST /documents`, `POST /ask`, `DELETE /documents/<id>`, `/healthz`, `/readyz`.",
        eli5: "The librarian. You hand it pages to file away. When you ask a question, it finds the best pages and asks the robot to answer **only from those**.",
        why: [
          "Chunking on paragraph boundaries (~800 characters) keeps each chunk meaningful for retrieval.",
          "Writes happen in a **database transaction**. If the Qdrant upsert fails, the Postgres rows roll back, so the two stores never disagree.",
          "The embedding size is **learned from the model** (`dimension probe`), so swapping embedding models doesn't need a code change.",
          "Every question, answer and set of chunks used is written to a `queries` table. Regulated customers need that audit trail.",
          "`DELETE /documents/<id>` erases the text **and** its vectors. Regulated customers will ask about the \"right to erasure\" (GDPR, HIPAA amendments).",
          "The prompt gives plain passages with **no** `[1]` labels and asks for one complete sentence or exactly \"I don't know\". With numbered context, the 0.5B model sometimes answered just `[1]`.",
          "`init()` retries with backoff while models load. `/readyz` stays 503 until everything is up, so Kubernetes won't send traffic too early.",
          "On `SIGTERM` it closes cleanly, which keeps rolling upgrades free of dropped requests.",
        ],
      },
      {
        path: "app/rag-api/src/selftest.js",
        role: "The in-cluster proofs: `egress` (nothing outside is reachable) and `smoke` (RAG works end to end).",
        eli5: "Two tests the robot does on itself: \"try to shout outside, and make sure nobody hears\", then \"answer a question from a page I just filed\".",
        why: [
          "It tries **real TCP connections** to public IPs, Hugging Face, Docker Hub, OpenAI **and the Kubernetes API**. Lateral movement counts as egress too.",
          "A DNS failure, a refusal or a timeout all count as \"blocked\". Only a successful connect is a leak.",
          "`EGRESS_TEST_DELAY_SECONDS` (5 in the chart) waits until the policy engine has programmed the pod, so the test measures the policy rather than the start-up race.",
          "The smoke test checks that retrieval returned **the document we just stored** (in the top 3), which is deterministic even with a small, imperfect LLM.",
          "It **deletes** its test document in a `finally` block. Without that, every rerun added another copy of the same fact, and older copies started winning the search.",
          "Shipping tests inside the app image means no extra test image in the bundle.",
        ],
      },
      {
        path: "app/rag-api/Dockerfile",
        role: "Builds the API image on the connected side.",
        eli5: "The lunchbox-packing instructions. All the shopping (`npm`) happens **before** the trip.",
        why: [
          "`npm ci --omit=dev` installs exactly the lockfile, with no dev tools in production.",
          "`USER 1000` means it never runs as root, which the restricted Pod Security profile requires anyway.",
          "The base image is passed in as `NODE_BASE`, so it's pinned in `airgap.env`, not hidden in the Dockerfile.",
        ],
      },
      {
        path: "models/Dockerfile",
        role: "Packages a `.gguf` model file as a tiny OCI image.",
        eli5: "Putting the robot's brain in its own lunchbox, with a lid that says \"read only\".",
        why: [
          "`WORKDIR /models` first, then `COPY --chmod=0444`. Without the WORKDIR, `--chmod` also made the **folder** unreadable. We hit this for real: `cp: can't stat … Permission denied`.",
          "`--chmod` in the same layer instead of a separate `RUN chmod`. The separate step duplicated the 491 MB file and doubled the image size.",
          "`USER 65534` (nobody): the image only ever has files read from it.",
        ],
      },
    ],
  },
  {
    id: "p2-chart",
    title: "Phase C — The Helm chart: the whole stack in one package",
    intro: "One chart, no sub-chart dependencies, every image from `global.imageRegistry`, every pod hardened, and the network locked by default.",
    files: [
      {
        path: "charts/ai-stack/Chart.yaml",
        role: "The chart's identity card.",
        eli5: "The label on the recipe box: its name, its version, and which ovens (Kubernetes versions) it works in.",
        why: [
          "**No `dependencies:`.** Sub-charts are downloaded from the internet at package time, and they often bring images you didn't plan to bundle.",
          "`kubeVersion: \">=1.29.0-0\"` fails fast on clusters that are too old.",
        ],
      },
      {
        path: "charts/ai-stack/values.yaml",
        role: "Every setting with a safe default: images, sizes, model files, network policy.",
        eli5: "The blanks on the recipe card, already filled with sensible answers you can change.",
        why: [
          "`global.imageRegistry` is the **only** place images come from. `install.sh` sets it per customer.",
          "`imagePullPolicy: IfNotPresent`: don't contact the registry if the node already has the image.",
          "Resource requests and limits on everything. The LLM gets the most memory.",
          "The embed server gets `--embedding --pooling cls` because BGE models use the [CLS] token.",
        ],
      },
      {
        path: "charts/ai-stack/templates/_helpers.tpl",
        role: "Reusable snippets: names, labels, image references, and the security contexts.",
        eli5: "Rubber stamps. Instead of writing the same safety rules on every page, we stamp them on.",
        why: [
          "`ai-stack.image` builds `registry/ai-stack/name:tag`. One function decides where **every** image comes from.",
          "`ai-stack.podSecurity` applies non-root, a fixed UID/GID, fsGroup and the seccomp RuntimeDefault profile, and turns off service-account tokens (pods don't need the Kubernetes API).",
          "`ai-stack.containerSecurity` sets no privilege escalation, a read-only root filesystem and `drop: [ALL]` capabilities.",
          "The `selectorLabels` are what NetworkPolicies match on, so they must be consistent.",
        ],
      },
      {
        path: "charts/ai-stack/templates/secrets.yaml",
        role: "Generates the Postgres password and Qdrant API key inside the cluster.",
        eli5: "The cluster makes up its own secret passwords and remembers them. Nobody ever writes them down in the recipe.",
        why: [
          "`randAlphaNum` on first install, then `lookup` reuses the existing Secret on upgrades, so passwords don't change on every `helm upgrade`.",
          "`helm.sh/resource-policy: keep`: uninstalling must not destroy the key to the customer's data.",
        ],
      },
      {
        path: "charts/ai-stack/templates/postgres.yaml",
        role: "Postgres as a StatefulSet with a persistent volume.",
        eli5: "The filing cabinet. It has its own drawer (disk) that stays even if the cabinet is replaced.",
        why: [
          "Runs as UID 70 (the image's `postgres` user) with a read-only root filesystem. Writable `emptyDir`s go only where Postgres needs them.",
          "`PGDATA` is a sub-folder, because fresh volumes can contain `lost+found`, which makes `initdb` refuse to run.",
          "The `pg_isready` readiness probe means traffic only flows once the database accepts connections.",
        ],
      },
      {
        path: "charts/ai-stack/templates/qdrant.yaml",
        role: "Qdrant vector store, with telemetry switched off and API-key auth.",
        eli5: "The \"things that mean the same\" finder. We also unplug its habit of phoning home.",
        why: [
          "`QDRANT__TELEMETRY_DISABLED=true`. Many tools phone home by default. In an air gap that's a blocked connection at best and a finding at worst. **Always check.**",
          "The `-unprivileged` image variant runs as UID 1000.",
          "An API key from the generated Secret adds defence in depth on top of the NetworkPolicy.",
        ],
      },
      {
        path: "charts/ai-stack/templates/llm.yaml",
        role: "Two llama.cpp servers (chat + embeddings) from one template. Weights come from model images via an init container.",
        eli5: "The robot's brain. First a helper unpacks the brain from its lunchbox into a shared tray. Then the robot reads it and starts thinking.",
        why: [
          "`range` over `chat` and `embed` gives one template with two Deployments, so nothing is duplicated.",
          "`--offline` stops llama.cpp from ever fetching models from the network. `--no-webui` means no browser UI to secure.",
          "The `startupProbe` gives the model up to 5 minutes to load before liveness rules apply.",
          "The models volume is mounted `readOnly` into the server.",
        ],
      },
      {
        path: "charts/ai-stack/templates/rag-api.yaml",
        role: "The API Deployment, wired to every backend by Service DNS names.",
        eli5: "The librarian's desk, with the phone numbers of the cabinet, the finder and the robot written on it.",
        why: [
          "Service names come from the same helper, so they can't drift from the real Service names.",
          "Secrets come in through `secretKeyRef`, never as plain values.",
          "`timeoutSeconds: 5` on the readiness probe. The default 1-second timeout made the pod flap as not-ready while it checked four dependencies.",
        ],
      },
      {
        path: "charts/ai-stack/templates/networkpolicies.yaml",
        role: "Default-deny in and out, allow DNS, then allow exactly the arrows of the architecture.",
        eli5: "\"No talking\" signs on every table, then little notes saying who may talk to whom. No note says \"talk to the outside world\".",
        why: [
          "The `default-deny` policy with empty rules selects every pod of the release and blocks **both directions**.",
          "DNS is allowed only to `kube-dns` in `kube-system`.",
          "The rag-api may reach postgres:5432, qdrant:6333 and the LLMs on 8080. Each backend accepts **only** the rag-api.",
          "There is no `ipBlock` and no `0.0.0.0/0` anywhere, so a programmed pod can never reach the internet.",
          "**Measured caveat:** kindnet's policy engine leaves a **brand-new** pod unrestricted for its first moments (fail-open). Our first `helm test` passed only because the node firewall caught it. With the node online, an instant-start probe connected everywhere, while a probe that waited 10 seconds was blocked.",
          "On EKS this needs VPC CNI network-policy mode in **strict** enforcing mode (new pods start default-deny), which our Terraform turns on.",
        ],
      },
      {
        path: "charts/ai-stack/templates/tests/test-no-egress.yaml",
        role: "`helm test` pod #1: tries to reach the internet, and must fail everywhere.",
        eli5: "A volunteer who tries every door and window to get out, and reports that they're all locked.",
        why: [
          "It carries the release's labels, so the **same** default-deny policy applies to it as to real workloads.",
          "`hook-delete-policy: before-hook-creation` keeps the finished pod, so you can read its logs as evidence.",
        ],
      },
      {
        path: "charts/ai-stack/templates/tests/test-rag-smoke.yaml",
        role: "`helm test` pod #2: stores a fact, asks about it, and checks the answer used it.",
        eli5: "A volunteer who writes a note, files it, then asks the librarian about it.",
        why: [
          "The label `ai-stack/client: \"true\"` is the **only** reason it may talk to the API. That's the same mechanism real clients use.",
        ],
      },
      {
        path: "charts/ai-stack/templates/NOTES.txt",
        role: "What Helm prints after install: next steps for the operator.",
        eli5: "The \"what to do now\" card that comes with a new toy.",
        why: ["Operators in an air gap can't google your docs. Put the next three commands right in front of them."],
      },
    ],
  },
  {
    id: "p2-pipeline",
    title: "Phase D — The air-gap pipeline: bundle out, install in",
    intro: "Two scripts, one on each side of the gap. The bundle carries its own installer and its own checksums.",
    files: [
      {
        path: "scripts/lib.sh",
        role: "Shared helpers: coloured logs, tool checks, a portable sha256, platform detection.",
        eli5: "The shared toolbox both scripts take tools from.",
        why: [
          "`set -euo pipefail`: stop at the first error, treat unset variables as errors, and don't hide failures inside pipes.",
          "`sha256` works on macOS (`shasum`) **and** Linux (`sha256sum`). The inside machine is often RHEL.",
          "`detect_platform` picks `linux/arm64` or `linux/amd64`. A bundle built on a Mac won't run on x86 servers unless you set `PLATFORM=linux/amd64`.",
        ],
      },
      {
        path: "scripts/bundle.sh",
        role: "Connected side: verify models, build images, pull images, check completeness, save everything, checksum it, tar it.",
        eli5: "Packing the suitcase: check every item's fingerprint, pack it, then make a list of fingerprints for the guard at the other end.",
        why: [
          "Model checksums are verified **before** building. A mismatch stops everything.",
          "**Completeness check:** it renders the chart with `helm template` and fails if any `image:` isn't in the bundle. That turns an `ImagePullBackOff` inside a bank into a build error on your laptop.",
          "`docker save --platform` writes all images into one `images.tar` that works without a registry.",
          "The installer, `lib.sh` and `airgap.env` travel **inside** the bundle, so nothing needs downloading on the inside.",
          "It's written for macOS's bash 3.2 (no `mapfile`, and empty arrays guarded under `set -u`). We found this by running it.",
        ],
      },
      {
        path: "scripts/install.sh",
        role: "Inside the gap: verify checksums, load and push images, create a restricted namespace, `helm install`, `helm test`.",
        eli5: "Unpacking at the castle. The guard checks every fingerprint, puts things in the castle fridge, builds the stack, then runs the two tests.",
        why: [
          "`sha256 -c SHA256SUMS` runs first. A corrupted or tampered bundle is a hard **STOP**.",
          "Images are re-tagged from `airgap.local/…` to the customer's registry, so the same bundle works with Harbor, Artifactory or ECR.",
          "The namespace is labelled `pod-security.kubernetes.io/enforce: restricted`.",
          "`helm upgrade --install --wait` is idempotent: rerun it to upgrade.",
          "It ends with `helm test --logs`, so the operator leaves with evidence, not hope.",
        ],
      },
    ],
  },
  {
    id: "p2-sim",
    title: "Phase E — Simulating a bank on your laptop",
    intro: "kind gives us a real Kubernetes cluster. We add a private registry and then **cut the internet** from the nodes, so you can practise the real thing for free.",
    files: [
      {
        path: "scripts/kind-up.sh",
        role: "Creates the kind cluster and a private registry, and points containerd at it.",
        eli5: "Building a toy castle on your desk, with its own little fridge for lunchboxes.",
        why: [
          "`registry:3.1.2` stands in for the customer's Harbor or Artifactory.",
          "containerd's `certs.d/localhost:5001/hosts.toml` maps the name the pods use to the registry container on the kind network.",
          "It's idempotent: run it twice and nothing breaks.",
        ],
      },
      {
        path: "scripts/cut-the-cable.sh",
        role: "Firewalls every node: private ranges allowed, everything else rejected, for **IPv4 and IPv6**.",
        eli5: "Pulling up the drawbridge, and remembering the back gate too.",
        why: [
          "The `AIRGAP` chain is hooked into `OUTPUT` (the node itself, including image pulls) and `FORWARD` (every pod).",
          "**IPv6 matters.** Our first version only blocked IPv4, and the node reached Docker Hub over IPv6 anyway. Dual-stack leaks are a classic real-world air-gap failure.",
          "`ESTABLISHED,RELATED` keeps replies working, so kubectl from your laptop still works.",
          "`--undo` reconnects the node.",
        ],
      },
      {
        path: "scripts/verify-airgap.sh",
        role: "Node-level evidence: can't reach Docker Hub or Hugging Face, can't pull public images, can pull from the private registry.",
        eli5: "Checking the drawbridge from the outside **and** making sure the castle fridge still works.",
        why: [
          "A positive check (the private pull works) is as important as the negative ones. An air gap that breaks your own registry isn't a success.",
          "It complements `helm test`, which proves the same thing at the pod level.",
        ],
      },
      {
        path: "scripts/kind-down.sh",
        role: "Deletes the cluster and the registry.",
        eli5: "Putting the toy castle back in its box.",
        why: ["Leave no running containers behind on a learner's laptop."],
      },
    ],
  },
  {
    id: "p2-terraform",
    title: "Phase F — Terraform: the real isolated VPC and private EKS",
    intro: "The same story on AWS: a VPC that **cannot** reach the internet, private doors to only the AWS services we need, a cluster whose API isn't public, and policy tests that keep it that way.",
    files: [
      {
        path: "terraform/versions.tf",
        role: "Terraform and AWS provider versions, plus tags on every resource.",
        eli5: "Saying which LEGO set version the instructions are for, and putting a name sticker on every brick.",
        why: [
          "`~> 6.0` means any 6.x provider. The committed lockfile pins the exact one (6.74.0 when this was written).",
          "`default_tags` tags every resource. Auditors and cost reports rely on them.",
          "There's a commented S3 backend: real state lives encrypted, with locking.",
        ],
      },
      {
        path: "terraform/variables.tf",
        role: "Inputs, including a validation that rejects non-private CIDRs.",
        eli5: "The blanks you fill in, with a rule that stops you choosing an address on the public street.",
        why: [
          "The `vpc_cidr` validation only accepts RFC 1918 ranges, and a test proves it rejects `8.8.0.0/16`.",
          "The default instance is `m7i.2xlarge`, because CPU LLMs want memory. Switch to `g6` GPU types for bigger models.",
        ],
      },
      {
        path: "terraform/network.tf",
        role: "VPC, private subnets, a route table with no routes, a locked default security group, and Flow Logs.",
        eli5: "The fenced garden with flower beds and signposts that only point **inside** the garden. A camera records every path anyone tries.",
        why: [
          "**What's missing is the point:** no internet gateway, no NAT gateway, no egress-only gateway.",
          "`enable_dns_hostnames` + `enable_dns_support` are required for private DNS on interface endpoints.",
          "`assign_generated_ipv6_cidr_block = false`, after the IPv6 leak we saw locally.",
          "`aws_default_security_group` with no rules neutralises AWS's \"allow all outbound\" default (CIS benchmark).",
          "VPC Flow Logs (`ALL` traffic, KMS-encrypted, kept a year) are your evidence that nothing left.",
        ],
      },
      {
        path: "terraform/endpoints.tf",
        role: "Interface endpoints for ECR, STS, EC2, EKS, Logs, KMS, SSM, and an S3 gateway endpoint with a tight policy.",
        eli5: "Underground tunnels to exactly eleven shops, plus a special tunnel to the warehouse that only opens three specific doors.",
        why: [
          "Each endpoint is commented with **why** the cluster needs it. Reviewers ask about every one.",
          "The endpoint security group allows HTTPS in from the VPC only, and nothing out.",
          "The S3 endpoint policy allows only the ECR layer bucket (`prod-<region>-starport-layer-bucket`), the Amazon Linux package repos and our bundle bucket. It can't be used to copy data to an attacker's bucket.",
        ],
      },
      {
        path: "terraform/security.tf",
        role: "One customer-managed KMS key with rotation, and a key policy for CloudWatch Logs and EBS.",
        eli5: "One master key that locks every box, and it gets re-cut every year automatically.",
        why: [
          "Customer-managed keys let the customer revoke access to everything at once, which is a common regulatory requirement.",
          "The key policy grants the Logs service access only for this account's log groups, scoped by encryption context.",
        ],
      },
      {
        path: "terraform/registry.tf",
        role: "Immutable, KMS-encrypted, scan-on-push ECR repos, and a locked-down S3 bundle bucket.",
        eli5: "The castle fridge, where a label can never be moved to a different lunchbox, and a locked drop-box for deliveries.",
        why: [
          "`IMMUTABLE` tags. Locally, a rebuilt image with the same tag was silently ignored because nodes had cached the old one. Immutable tags make that impossible.",
          "Scan-on-push runs inside AWS, so it works with no internet.",
          "The bucket has versioning, KMS, all public-access blocks, and denies non-TLS requests.",
        ],
      },
      {
        path: "terraform/eks.tf",
        role: "A private-only EKS cluster: encrypted secrets, audit logs, IMDSv2 nodes, NetworkPolicy-enabled CNI, EBS CSI with Pod Identity, access entries.",
        eli5: "The castle's control room has no window to the street. Only people on the list may enter, and every visit is written in the logbook.",
        why: [
          "`endpoint_public_access = false`: the Kubernetes API isn't on the internet.",
          "`authentication_mode = \"API\"` + `bootstrap_cluster_creator_admin_permissions = false`: admins are explicit access entries, so nobody is admin by accident.",
          "Secrets are envelope-encrypted with our KMS key. All five control-plane log types are on.",
          "The launch template sets IMDSv2 only with hop limit 1, so pods can't steal node credentials.",
          "`AmazonEC2ContainerRegistryPullOnly`: nodes can pull but never push.",
          "VPC CNI `enableNetworkPolicy` makes the chart's policies actually enforced. `NETWORK_POLICY_ENFORCING_MODE=strict` makes new pods start default-deny, closing the start-up window we measured on kind.",
        ],
        watch: "Terraform running **outside** the VPC can't reach this cluster's API. That's why Kubernetes objects (StorageClass, the chart) are applied from the admin host, not by Terraform.",
      },
      {
        path: "terraform/admin-host.tf",
        role: "A private jump host reachable only via SSM Session Manager, with just enough IAM to push images and install.",
        eli5: "A staff-only door into the castle, with no key under the mat. You knock through a guarded intercom (SSM), and the guard logs every visit.",
        why: [
          "No SSH, no port 22, no public IP, IMDSv2, an encrypted disk.",
          "Its IAM policy can push **only** to our repos, read **only** our bucket, and describe **only** our cluster.",
          "Docker installs from Amazon Linux repos that live in S3, which the S3 endpoint policy allows.",
          "One ingress rule lets it reach the private EKS API on 443.",
        ],
      },
      {
        path: "terraform/outputs.tf",
        role: "IDs plus a `next_steps` runbook with your real values filled in.",
        eli5: "The instruction card printed **for your castle**, with your names already written in.",
        why: ["`terraform output next_steps` gives the operator copy-paste commands: upload, connect, log in to ECR, install."],
      },
      {
        path: "terraform/terraform.tfvars.example",
        role: "Example inputs to copy into `terraform.tfvars`.",
        eli5: "A filled-in example form.",
        why: ["The real `terraform.tfvars` is git-ignored because it names accounts and roles."],
      },
      {
        path: "terraform/k8s/storageclass-gp3.yaml",
        role: "An encrypted gp3 StorageClass for Postgres and Qdrant on EKS.",
        eli5: "Telling the castle which kind of locked drawers to use.",
        why: ["`reclaimPolicy: Retain`: deleting a PVC must not delete customer data."],
      },
      {
        path: "terraform/k8s/kube-system-dns.yaml",
        role: "A NetworkPolicy that lets CoreDNS work when the VPC CNI runs in strict mode.",
        eli5: "In strict mode, even the castle's phone operator starts with a \"no talking\" sign. This note lets them answer calls.",
        why: [
          "With strict enforcing mode, **every** pod starts default-deny, including CoreDNS in `kube-system`. AWS's docs call this out.",
          "It allows DNS in from any namespace, and out only to the VPC resolver (`169.254.169.253` and the VPC `.2` address).",
          "If you change `vpc_cidr`, update the `10.42.0.2/32` line to your VPC's base address plus 2.",
        ],
      },
      {
        path: "terraform/k8s/values-eks.yaml",
        role: "Extra chart values for EKS: gp3 storage and more CPU for the LLM.",
        eli5: "Bigger portions for a bigger kitchen.",
        why: ["Same chart, different values. That's the whole point of Helm."],
      },
      {
        path: "terraform/tests/no_public_egress.tftest.hcl",
        role: "Policy-as-code: 11 assertions about the air gap, run offline against a mock AWS provider.",
        eli5: "A robot inspector that reads the LEGO instructions and shouts if anyone drew a door to the street.",
        why: [
          "`mock_provider \"aws\"`: no AWS account, no credentials, no cost, and it runs in CI.",
          "It asserts no public EKS endpoint, no public IPs, an empty route table, no IPv6, locked security groups, private DNS endpoints, immutable ECR, and IMDSv2.",
          "`expect_failures = [var.vpc_cidr]` proves the validation rejects a public CIDR.",
          "Along with the `grep` in `make tf-check`, this turns \"we promise\" into \"the build fails\".",
        ],
      },
    ],
  },
];

export const lessons: [string, string, string][] = [
  [
    "IPv6 walked straight through the air gap",
    "The first `cut-the-cable.sh` blocked IPv4 only. `curl https://registry-1.docker.io` still worked, because the node connected over IPv6.",
    "Block both families (iptables + ip6tables). In AWS, keep IPv6 off (`assign_generated_ipv6_cidr_block = false`) and never add an egress-only gateway.",
  ],
  [
    "`COPY --chmod=0444` locked the folder too",
    "The model init container failed with `cp: can't stat '/models/…': Permission denied`. Docker created `/models` itself and applied 0444 to it, and a folder without the execute bit can't be entered.",
    "Create the folder with `WORKDIR /models` first, then `COPY --chmod=0444` into it.",
  ],
  [
    "A separate `RUN chmod` doubled the image",
    "The 491 MB model became a ~1 GB image, because `RUN chmod` rewrote the whole file into a new layer.",
    "Set permissions in the same layer with `COPY --chmod`. The bundle shrank from 1.5 GB to 1.0 GB.",
  ],
  [
    "Same tag, different image, silently ignored",
    "After fixing the model image we rebuilt it with the same tag. Nodes kept the cached broken one (`IfNotPresent`), and Helm reported \"no changes\".",
    "Never reuse tags: bump the version. ECR repos are `IMMUTABLE`, so this mistake is impossible in production.",
  ],
  [
    "A plain-text health endpoint broke readiness",
    "Qdrant's `/readyz` returns `all shards are ready` (not JSON). The API parsed it as JSON, decided Qdrant was down, and never became ready.",
    "Check `content-type` before parsing, run health checks in parallel, and give the probe a realistic `timeoutSeconds`.",
  ],
  [
    "Network policies were fail-open for brand-new pods",
    "With the node firewall switched off, the egress test pod reached all six destinations. kindnet's policy engine hadn't programmed the new pod yet when it connected. A pod that waited 10 seconds was fully blocked.",
    "Never rely on one layer. Keep the network layer (no IGW/NAT), use **strict** mode on EKS, and test each layer **on its own**: we re-ran `helm test` with the node back online to prove the policies hold by themselves.",
  ],
  [
    "The model answered \"[1]\"",
    "Retrieval found the right passage, but the 0.5B model replied with just the citation label `[1]`, because the prompt numbered each passage.",
    "Test prompts directly against the model before shipping them. Plain passages plus \"reply in one complete sentence, or exactly: I don't know\" fixed it, including a clean \"I don't know\" for unanswerable questions.",
  ],
  [
    "The smoke test polluted its own data",
    "The first `helm test` passed. Re-runs failed at random, because each run stored the same fact again and older copies crowded the top search results.",
    "Tests must clean up after themselves. We added `DELETE /documents/<id>` (which customers want anyway for erasure requests) and delete in a `finally` block. Three reruns in a row now pass.",
  ],
  [
    "macOS ships bash 3.2",
    "`mapfile` doesn't exist there, and `\"${arr[@]}\"` on an empty array crashes under `set -u`.",
    "Write portable bash, or require bash 4+ explicitly. Customers' jump hosts vary even more than laptops.",
  ],
];

export const reviewQA: [string, string][] = [
  ["Can the system reach the internet?", "No, at three layers. The VPC has no IGW, NAT or IPv6. NetworkPolicy denies all egress. llama.cpp runs with `--offline` and Qdrant telemetry is off. `helm test` and `verify-airgap.sh` produce evidence."],
  ["How does software get in?", "One bundle, built from pinned versions in `airgap.env`, verified by `SHA256SUMS` on arrival, and pushed to the customer's own registry. Nothing is fetched at runtime."],
  ["How do you know the bundle wasn't tampered with?", "Model weights are checked against pinned SHA-256s at build time. Every bundle file is checked on install, and a mismatch aborts. Production adds cosign signatures and an SBOM."],
  ["Where do the model weights come from, and what licence?", "Qwen2.5-0.5B-Instruct (Apache-2.0) and bge-small-en-v1.5 (MIT) from their official Hugging Face repos, pinned by hash and shipped as OCI images."],
  ["Do containers run as root?", "No. The namespace enforces the `restricted` Pod Security Standard: non-root, no privilege escalation, all capabilities dropped, read-only root filesystems, seccomp RuntimeDefault."],
  ["Is data encrypted at rest?", "Yes, with one customer-managed KMS key (rotated yearly) for EKS secrets, ECR, EBS volumes, logs and the bundle bucket."],
  ["How do admins get in?", "Through SSM Session Manager to a private jump host (no SSH, no public IP, every session logged). EKS access is by explicit access entries only."],
  ["What stops someone adding an internet gateway later?", "`make tf-check` greps for gateway resources and runs `terraform test` policy assertions in CI. Flow Logs record any traffic attempt."],
  ["What can a compromised pod reach?", "Only what the NetworkPolicy allows: the RAG API can reach its four backends, the backends accept only the RAG API, and nobody can reach the Kubernetes API or the internet."],
  ["How do you upgrade?", "Build a new bundle with new pinned versions and new tags, carry it in, and run `install.sh` again (`helm upgrade --install`). `helm rollback` returns to the previous release."],
];
