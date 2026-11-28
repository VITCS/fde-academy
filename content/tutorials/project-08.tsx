import { CodeBlock } from "@/components/CodeBlock";
import { Box, Bullets, Concept, FileWalk, H3, Md, P, Section } from "@/components/Teach";
import { cloneUrl, repoUrl, siteConfig } from "@/site.config";
import type { ProjectMeta } from "@/content/projects";
import { concepts, lessons, phases, projectDir, reviewQA, techniques, threats } from "./project-08-data";
import { bench, evalRows, evalSummary } from "./project-08-eval";

export const toc: { id: string; label: string; children?: { id: string; label: string }[] }[] = [
  { id: "story", label: "The story" },
  { id: "concepts", label: "Concepts, explained simply" },
  { id: "architecture", label: "How it all fits" },
  { id: "threats", label: "Threat model" },
  { id: "techniques", label: "Techniques catalogue" },
  { id: "environment", label: "Environment setup" },
  { id: "project-setup", label: "Folder & project setup" },
  { id: "walkthrough", label: "File-by-file walkthrough", children: phases.map((p) => ({ id: p.id, label: p.title.split(" — ")[0] + " · " + p.title.split(" — ")[1]?.split(":")[0] })) },
  { id: "run", label: "Run it" },
  { id: "measurements", label: "Measured results" },
  { id: "lessons", label: "What broke when we ran it" },
  { id: "break-it", label: "Break it on purpose" },
  { id: "production", label: "Taking it to production" },
  { id: "security-review", label: "Security & legal cheat sheet" },
  { id: "interview", label: "Interview talking points" },
  { id: "get-code", label: "Get the code" },
];

const tree = `08-triage-node/
├── pyproject.toml  uv.lock  .python-version  Makefile  .env.example  Dockerfile
├── src/triage_node/
│   ├── models.py        ← ticket, span, model verdict, triage result
│   ├── detect.py        ← rules: SSN, card (Luhn), IBAN (mod-97), email, phone, DOB, MRN, account
│   ├── llm.py           ← prompt, JSON schema, Ollama + vLLM backends
│   ├── policy.py        ← sensitivity floors, routes, "only up"
│   ├── redact.py        ← placeholders + egress guard
│   ├── triage.py        ← the pipeline
│   ├── egress.py        ← host allowlist for every HTTP call
│   ├── cloud.py         ← the one way out, and local restoration
│   ├── server.py  server_main.py  config.py  cli.py
│   ├── mock_cloud.py    ← records what the cloud received
│   └── samples.py       ← 168 labeled tickets
├── deploy/docker-compose.gpu.yml   ← vLLM + AWQ on one NVIDIA GPU, offline
├── scripts/  eval.py  bench.py  sizing.py
└── tests/  test_rules_policy_redact.py  test_pipeline_and_server.py`;

export default async function Project08({ project }: { project: ProjectMeta }) {
  const gh = project.repo ? repoUrl(project.repo) : null;
  const zip = `/downloads/${project.dir}.zip`;
  const phaseStart = phases.map((_, i) => phases.slice(0, i).reduce((n, p) => n + p.files.length, 0));
  const areas = [...new Set(techniques.map((t) => t[0]))];

  return (
    <>
      <Section id="story" title="The story (start here)">
        <Box kind="eli5" title="Like you're 5: the school nurse">
          <p className="mb-2">A big hospital in town is very clever, but the school isn&apos;t allowed to send children&apos;s <b>private notes</b> there. So the school gets its own <b>nurse</b>, who works inside the building.</p>
          <p className="mb-2">The nurse sees everyone first. A question about the timetable goes straight to the hospital. A note with a name on it gets the name covered with a <b>sticker</b>, then goes. A note about someone being sick <b>never leaves the school</b>: the nurse handles it right there.</p>
          <p>The nurse isn&apos;t as clever as the hospital, but the nurse is <b>careful</b>, fast, and always in the building. If the nurse is away, nothing leaves at all.</p>
        </Box>
        <P>{"Some data is too hot to move. A hospital, an insurer or a bank can't send raw tickets with diagnoses, card numbers and passwords to a third-party model, and no contract clause will change their legal team's mind. The FDE move is to bring a model to the data: a quantized 8B model on a single GPU the customer owns, screening and triaging every ticket in their network, so only what's safe ever reaches the cloud."}</P>
        <Box kind="review" title="What this project proves to an employer">
          {`**${project.shows}** It means sizing a GPU, choosing a quantization, serving a model offline, getting reliable structured output from a small model, and building the policy that decides what may leave, with measured leak rates on labeled data.`}
        </Box>
        <H3>What you&apos;ll build</H3>
        <Bullets items={[
          "**A triage node** that runs rules (validated regex) and a local 8B model on every ticket, then routes it: cloud, cloud redacted, or local only.",
          "**Reliable structured output** from a small model: a JSON schema enforced by the server, thinking switched off, every answer validated.",
          "**A policy where sensitivity only goes up**, a fail-safe that keeps everything local when the model is down, and an egress guard at the door.",
          "**The production deployment**: vLLM serving `Qwen/Qwen3-8B-AWQ` on one NVIDIA GPU, offline, plus a sizing calculator for the customer's card.",
          `**Proof**: 21 tests, and an evaluation on ${evalSummary.n} labeled tickets comparing rules, an 8B and a 4B model.`,
        ]} />
      </Section>

      <Section id="concepts" title="Concepts, explained simply">
        <P>Each idea comes in three layers: 🧸 the kid version, 🎓 the grown-up version, and 🎯 why it matters here.</P>
        <div className="grid gap-4 md:grid-cols-2">{concepts.map((c) => <Concept key={c.term} c={c} />)}</div>
      </Section>

      <Section id="architecture" title="How it all fits">
        <CodeBlock lang="text" filename="one ticket, inside the customer's network" code={` helpdesk ──► POST /v1/triage  {id, text}            Bearer <node token>
                 │
 detect.py     rules: SSN · card(Luhn) · IBAN(mod-97) · email · phone · DOB · MRN · account     ~20 µs
 llm.py        local model (one call, JSON schema, thinking off)                             ~2 s laptop
                 → category, urgency, sensitivity, people[], addresses[], health[], secrets[], ids[]
 triage.py     locate model strings (whole words) · merge with rule spans
 policy.py     level = max(model, rule floors, category floor)
                 public       → cloud            (as written)
                 confidential → cloud_redacted   ("[NAME_1] … [CARD_1]")
                 restricted   → local_only       (local queue, never sent)
 redact.py     placeholders → guard: re-screen + search flagged strings → else BLOCK
 cloud.py      the only way out (allowlisted host) · reply restored locally
 server.py     audit line: route, PII kinds, reasons, latency (no text)

 model down / slow / invalid JSON  →  restricted · local · keyword urgency`} />
        <Box kind="why">The model advises; deterministic code decides. That&apos;s what lets a careful 8B model guard data that a brilliant cloud model is never allowed to see.</Box>
      </Section>

      <Section id="threats" title="Threat model: every risk, its control, and the test that proves it">
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th className="w-1/4">Risk</th><th className="w-1/6">Would cause</th><th>Control</th><th className="w-1/4">Proven by</th></tr></thead>
            <tbody>{threats.map(([a, l, d, p]) => <tr key={a}><td className="font-medium"><Md>{a}</Md></td><td className="text-[var(--muted)]"><Md>{l}</Md></td><td><Md>{d}</Md></td><td><Md>{p}</Md></td></tr>)}</tbody>
          </table>
        </div>
      </Section>

      <Section id="techniques" title="Techniques catalogue: naive vs optimized">
        <P>{`${techniques.length} techniques, grouped by area.`}</P>
        {areas.map((area) => (
          <div key={area} className="mt-6">
            <h3 className="mb-2 text-lg font-semibold">{area}</h3>
            <div className="overflow-x-auto">
              <table className="data">
                <thead><tr><th className="w-1/5">Problem</th><th className="w-1/5">Naive</th><th>Optimized</th><th className="w-1/6">Where</th></tr></thead>
                <tbody>{techniques.filter((t) => t[0] === area).map(([, problem, naive, better, where]) => (
                  <tr key={problem}><td className="font-medium">{problem}</td><td className="text-[var(--muted)]"><Md>{naive}</Md></td><td><Md>{better}</Md></td><td><code className="inline-code">{where}</code></td></tr>
                ))}</tbody>
              </table>
            </div>
          </div>
        ))}
      </Section>

      <Section id="environment" title="Environment setup (before we start)">
        <Box kind="eli5">On your laptop you need <b>uv</b> and <b>Ollama</b> with an 8B model. On the customer&apos;s side you need one NVIDIA GPU with Docker; the AWQ weights travel with you.</Box>
        <H3>Development (any laptop with 16 GB+ RAM; Apple Silicon is fast)</H3>
        <CodeBlock code={`# macOS
brew install uv ollama
# Linux / WSL 2
curl -LsSf https://astral.sh/uv/install.sh | sh
curl -fsSL https://ollama.com/install.sh | sh

ollama serve &
ollama pull qwen3:8b      # ~5.2 GB, 4-bit GGUF (Q4_K_M)
ollama pull qwen3:4b      # ~2.5 GB, for the size comparison`} />
        <H3>Production (the customer&apos;s GPU host)</H3>
        <CodeBlock code={`# NVIDIA driver + Docker + NVIDIA Container Toolkit, then on a connected machine:
huggingface-cli download Qwen/Qwen3-8B-AWQ --local-dir ./models/Qwen3-8B-AWQ
find models -type f -exec sha256sum {} + > models.sha256     # carry this with the weights
# on the GPU host, after the customer's transfer process:
sha256sum -c models.sha256 && docker compose -f deploy/docker-compose.gpu.yml up -d`} />
        <Box kind="tip">Throughput on Ollama depends on <code>OLLAMA_NUM_PARALLEL</code>. The default served one request at a time on our machine; see the benchmark.</Box>
      </Section>

      <Section id="project-setup" title="Folder & project setup">
        <CodeBlock code={`uv init --app --package --name triage-node --python 3.12 08-triage-node
cd 08-triage-node
uv add fastapi "uvicorn[standard]" httpx pydantic
uv add --dev pytest pytest-asyncio
mkdir -p tests scripts deploy`} />
        <CodeBlock code={tree} lang="text" filename="project tree" />
      </Section>

      <Section id="walkthrough" title="File-by-file walkthrough">
        <P>Every code block below is the **real file** from the repo, read straight from disk when this site is built.</P>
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

      <Section id="run" title="Run it">
        <CodeBlock code={`make setup
make test      # 21 passed, no model needed
make demo      # needs ollama serve + qwen3:8b`} />
        <CodeBlock lang="text" filename="make demo (real output, qwen3:8b on an M3 Max)" code={`D2  Hi, this is Maria Lopez. I was charged twice on card 4111 1111 1111 1111. Please refund one. My phone is (415) 555-0132.
  billing         high      confidential  → cloud_redacted   (2290 ms, model 2289 ms)
    · NAME       'Maria Lopez'                                [model]
    · CARD       '4111 1111 1111 1111'                        [rules]
    · PHONE      '(415) 555-0132'                             [rules]
    leaves as: Hi, this is [NAME_1]. I was charged twice on card [CARD_1]. Please refund one. My phone is [PHONE_1].
    cloud draft (restored locally): Hi Maria Lopez, thanks for reaching out. We're on it.

D3  My claim for chemotherapy was denied. Patient: Wei Zhang, MRN 00482913. Surgery is next Tuesday, please review.
  medical_claim   high      restricted    → local_only   (2171 ms, model 2170 ms)
    · HEALTH     'chemotherapy'                               [model]
    · NAME       'Wei Zhang'                                  [model]
    · MRN        '00482913'                                   [rules]
    leaves as: (nothing: stays on this machine)
    → queued for the on-prem team

D4  Can't log in. My username is priya.raman@proton.me and my password is blue-otter-77. Just fix it please.
  account_access  high      restricted    → local_only   (2144 ms, model 2144 ms)
    · EMAIL      'priya.raman@proton.me'                      [rules]
    · CREDENTIAL 'blue-otter-77'                              [model]
    ↳ model says confidential
    ↳ raised to restricted: CREDENTIAL found by model
    → queued for the on-prem team

D5  Invoice INV-2025-118204 lists order 4471-2290-1183-5521 twice. Please send a corrected invoice.
  billing         normal    public        → cloud   (1662 ms, model 1661 ms)

What the cloud actually received:
    Hi, this is [NAME_1]. I was charged twice on card [CARD_1]. Please refund one. My phone is [PHONE_1].`} />
        <H3>Try your own</H3>
        <CodeBlock code={`make triage T="Hello, Dr. Patel said my MRI shows a herniated disc. Policy 77310942. Can you speed up the claim?"
make serve & curl -s localhost:8097/v1/triage -H 'authorization: Bearer dev-node-token' \\
  -H 'content-type: application/json' -d '{"id":"t1","text":"My card 5500 0000 0000 0004 was stolen"}'
curl -s localhost:8097/metrics`} />
      </Section>

      <Section id="measurements" title="Measured results">
        <H3>{`Quality on ${evalSummary.n} labeled tickets`}</H3>
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th>Configuration</th><th>Tickets that leaked PII</th><th>Restricted that escaped</th><th>Kept local needlessly</th><th>Route correct</th><th>Category</th><th>Urgency ±1</th><th>Model p50</th></tr></thead>
            <tbody>{evalRows.map((r) => (
              <tr key={r.name}><td className="font-medium">{r.name}</td><td><b>{r.leaks}</b></td><td>{r.escapes}</td><td>{r.over}</td><td>{r.route}</td><td>{r.category}</td><td>{r.urgency}</td><td>{r.p50}</td></tr>
            ))}</tbody>
          </table>
        </div>
        <Bullets items={evalSummary.notes} />
        <H3>Speed (make bench, qwen3:8b, Apple M3 Max)</H3>
        <CodeBlock lang="text" filename="real output" code={bench.output} />
        <Bullets items={bench.notes} />
        <H3>Sizing the customer&apos;s GPU (make sizing)</H3>
        <CodeBlock lang="text" filename="real output" code={`Qwen3-8B: weights 16.4 GB in 16-bit → 6.1 GB with AWQ 4-bit (embeddings stay 16-bit)
KV cache: 144 KiB per token in fp16, 72 KiB in fp8
one ticket ≈ 640 prompt + 90 output = 730 tokens → 108 MB of KV cache

GPU                    fits 16-bit?  fits AWQ?   KV room   tickets at once (fp16 KV)  (fp8 KV)
NVIDIA L4 (24 GB)               yes        yes    14.0GB                         130       260
RTX 4090 (24 GB)                yes        yes    14.0GB                         130       260
NVIDIA L40S (48 GB)             yes        yes    35.6GB                         330       661
RTX 4060 Ti (16 GB)              no        yes     6.8GB                          63       126`} />
        <Box kind="warn" title="What we could not measure here">The laptop runs the GGUF 4-bit build through Ollama. The AWQ build needs an NVIDIA GPU, so the vLLM compose file was validated but not run, and the sizing numbers are estimates. On site, run <code>make eval</code> and <code>make bench</code> against vLLM before go-live.</Box>
      </Section>

      <Section id="lessons" title="What broke when we ran it">
        <P>{`${lessons.length} problems found by running this against a real local model.`}</P>
        <div className="space-y-4">
          {lessons.map(([title, what, fix], i) => (
            <div key={title} className="rounded-xl border border-[var(--line)] bg-[var(--sheet)] p-4">
              <h4 className="font-semibold"><span className="mr-2 font-mono text-sm text-[var(--accent)]">#{i + 1}</span><Md>{title}</Md></h4>
              <p className="mt-2 text-[15px] leading-6"><b>What happened:</b> <Md>{what}</Md></p>
              <p className="mt-1 text-[15px] leading-6"><b>Fix:</b> <Md>{fix}</Md></p>
            </div>
          ))}
        </div>
      </Section>

      <Section id="break-it" title="Break it on purpose">
        <H3>Experiment 1: go back to one generic PII list</H3>
        <P>{"In `llm.py`, replace the six lists with a single `pii` array of `{kind, text}` (update `ModelVerdict.pii()` to match) and rerun `make eval`. Look for names in `examples_of_leaks` in `data/eval.json`: that's lesson #1, reproduced."}</P>
        <H3>Experiment 2: let the model lower sensitivity</H3>
        <P>{"In `policy.py`, make `decide()` return the model's level unchanged. Rerun `make eval`: restricted tickets the model under-rates now escape to the cloud. The tests also catch it (`test_sensitivity_only_goes_up`)."}</P>
        <H3>Experiment 3: pull the plug on the model</H3>
        <CodeBlock code={`make serve &            # node up, model server running
pkill ollama            # model gone
curl -s localhost:8097/v1/triage -H 'authorization: Bearer dev-node-token' -H 'content-type: application/json' \\
  -d '{"id":"x","text":"URGENT my card was stolen"}' | python3 -m json.tool
# route: local_only · degraded: true · urgency: high (keyword fallback)`} />
        <H3>Experiment 4: try a smaller model</H3>
        <CodeBlock code={`MODEL=qwen3:4b make demo
MODELS=qwen3:4b,qwen3:1.7b make eval     # after ollama pull qwen3:1.7b`} />
        <H3>Experiment 5: turn thinking back on</H3>
        <P>{"In `llm.py`, set `\"think\": True`. Run `make demo`: the answers may improve slightly, and latency multiplies. For a screen in front of every ticket, that trade rarely pays."}</P>
      </Section>

      <Section id="production" title="Taking it to production">
        <Bullets items={[
          "**Hardware**: one 24 GB NVIDIA card (L4, A10G, RTX 4090) is comfortable for AWQ 8B. A 16 GB card works with fp8 KV cache and a shorter context.",
          "**Weights in**: download on a connected machine, checksum, move through the customer's transfer process, verify on arrival. Pin the exact revision; record it in the audit log.",
          "**Network**: the model container on an `internal: true` network; the node's only egress is the customer's proxy to the one cloud endpoint. The in-process allowlist is the second layer.",
          "**Evaluate on their data**: label a few hundred real tickets with the customer's privacy team, rerun `make eval`, and agree on an acceptable leak rate before anything is routed to the cloud. Start with every ticket local and enable routes one category at a time.",
          "**Throughput**: vLLM batches continuously; set `--max-num-seqs` and `GPU_SLOTS` from `make bench` on the real card, not from the sizing estimate.",
          "**Monitoring**: alert on `degraded` (model failures), on any `egress_denied`, and on drift in the route mix (a jump in `cloud` means something changed).",
          "**Next layer**: add a second-opinion check on `cloud_redacted` tickets (a different small model or a NER model), and keep the local queue's raw text under the customer's retention policy.",
        ]} />
      </Section>

      <Section id="security-review" title="Security & legal cheat sheet">
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th className="w-2/5">They ask</th><th>Your answer</th></tr></thead>
            <tbody>{reviewQA.map(([q, a]) => <tr key={q}><td className="font-medium">{q}</td><td><Md>{a}</Md></td></tr>)}</tbody>
          </table>
        </div>
      </Section>

      <Section id="interview" title="Interview talking points">
        <Box kind="review" title="Say it in 30 seconds">
          &quot;I built a triage node that runs a 4-bit 8B model on a single customer-owned GPU, fully offline. Every ticket goes through validated rules and the local model, which returns schema-constrained triage and personal data. A deterministic policy routes it to the cloud, to the cloud redacted, or keeps it local, and sensitivity can only go up. If the model fails, everything stays inside. I measured leak rates on labeled tickets for rules, 8B and 4B, and sized the GPU from the KV-cache maths.&quot;
        </Box>
        <Bullets items={[
          "**Why not just a bigger cloud model with a DPA?** Some customers can't, legally or politically. A local screen is how you get a yes for the 80% of tickets that are safe, today.",
          "**Why rules AND a model?** Rules are perfect on checksummed numbers and blind to prose; the model is the reverse. The union leaks the least, and we measured it.",
          "**Why AWQ?** 4-bit with good quality retention, native fast kernels in vLLM, and the whole model fits on one mid-range card with room for batching.",
          "**Hardest part?** Getting a small model to be reliably careful: schema-constrained output, specific questions per PII type, and never trusting it to lower sensitivity.",
          "**What would you add next?** Labeled data from the customer, a second opinion on redacted tickets, and per-category rollout with leak-rate gates.",
        ]} />
      </Section>

      <Section id="get-code" title="Get the code">
        <P>The download includes the node, tests, evaluation, benchmark, sizing and the GPU deployment. Tests run without a model; everything else needs Ollama with qwen3:8b.</P>
        <div className="my-4 flex flex-wrap gap-3">
          <a href={zip} download className="btn btn-primary">⬇ Download ZIP</a>
          {gh ? <a href={gh} className="btn" target="_blank" rel="noreferrer">View on GitHub ↗</a> : null}
        </div>
        {gh ? (
          <CodeBlock code={`git clone ${cloneUrl}
cd ${siteConfig.projectsRepo}/${project.repo}
make setup test model demo`} />
        ) : (
          <CodeBlock code={`unzip ${project.dir}.zip
cd ${project.dir}
make setup test model demo`} />
        )}
      </Section>
    </>
  );
}
