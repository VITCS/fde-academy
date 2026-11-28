import { CodeBlock } from "@/components/CodeBlock";
import { Box, Bullets, Concept, FileWalk, H3, Md, P, Section } from "@/components/Teach";
import { cloneUrl, repoUrl, siteConfig } from "@/site.config";
import type { ProjectMeta } from "@/content/projects";
import { concepts, lessons, phases, projectDir, reviewQA, techniques, threats } from "./project-06-data";
import { reasoning } from "./project-06-eval";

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
  { id: "security-review", label: "Compliance questions cheat sheet" },
  { id: "interview", label: "Interview talking points" },
  { id: "get-code", label: "Get the code" },
];

const tree = `06-pii-proxy/
├── pyproject.toml  uv.lock  .python-version  Makefile  .env.example  README.md
├── src/pii_proxy/
│   ├── detect.py        ← SSNs and cards: validation, Luhn, issuer ranges, context
│   ├── vault.py         ← deterministic UUIDv8 tokens, AES-GCM vault, crypto-shredding
│   ├── audit.py         ← append-only, HMAC-chained, anchored audit log
│   ├── masking.py       ← payload walking, typed tokens, role policies, streaming restore
│   ├── proxy.py         ← FastAPI: OpenAI-compatible + Anthropic, streaming
│   ├── config.py  cli.py
│   ├── mock_llm.py      ← a recording fake model (both formats)
│   └── samples.py       ← labeled corpus with hard negatives
├── scripts/
│   ├── bench.py         ← detection, speed, streaming, token cost, audit
│   └── eval_reasoning.py← raw vs redacted vs tokens with a real model
└── tests/  test_core.py  test_audit_and_proxy.py`;

export default async function Project06({ project }: { project: ProjectMeta }) {
  const gh = project.repo ? repoUrl(project.repo) : null;
  const zip = `/downloads/${project.dir}.zip`;
  const phaseStart = phases.map((_, i) => phases.slice(0, i).reduce((n, p) => n + p.files.length, 0));
  const areas = [...new Set(techniques.map((t) => t[0]))];

  return (
    <>
      <Section id="story" title="The story (start here)">
        <Box kind="eli5" title="Like you're 5: the cloakroom">
          <p className="mb-2">At a party, guests hand their <b>coats</b> to the cloakroom and get a <b>ticket</b>. The ticket says &quot;COAT · RED&quot; and a number. Nobody can wear your coat with just the ticket, but anyone can see that tickets 42 and 42 are the same coat.</p>
          <p className="mb-2">Our &quot;coats&quot; are SSNs and card numbers. Before a message goes to the AI, the <b>proxy</b> takes every secret number and hands the AI a ticket instead. The AI can still say &quot;these two payments used the same card&quot; or &quot;the third one is the Amex&quot;, because the tickets keep that information.</p>
          <p>When the AI answers, the proxy swaps the tickets back, but only as much as you&apos;re allowed: the support agent sees the last four digits, the back office sees everything, the analytics robot sees only tickets. And every time a coat is handed back, it&apos;s written in a notebook nobody can secretly change.</p>
        </Box>
        <P>{"Compliance teams are the gatekeepers of enterprise AI. Their job is to say no to raw SSNs and card numbers going to a third-party model, and they're right. The naive fix (`[REDACTED]`) keeps them happy and quietly destroys the model's usefulness. This project is the version both sides can sign: a proxy that hides the values but keeps their *structure*, proves that it works with a real model, and leaves an audit trail compliance can verify themselves."}</P>
        <Box kind="review" title="What this project proves to an employer">
          {`**${project.shows}** "Can we use AI on customer cases?" usually dies in the compliance review. An FDE who shows up with deterministic tokenization, role-based unmasking, a tamper-evident audit log, and measured reasoning quality turns that "no" into a signed-off pilot.`}
        </Box>
        <H3>What you&apos;ll build</H3>
        <Bullets items={[
          "**Detection** of SSNs and payment cards with validation, Luhn, issuer ranges and context: 100% recall, 93% precision on 5,000 labeled snippets with hard negatives.",
          "**Deterministic, typed tokens** (`[[CARD_VISA:uuid]]`) from HMAC, with originals in an AES-GCM **vault**, per-tenant keys and crypto-shredding.",
          "**A drop-in proxy** for OpenAI-compatible and Anthropic APIs, streaming and not, that masks every content string and restores per role.",
          "**A tamper-evident audit log**: append-only, HMAC-chained, anchored, verifiable.",
          "**Proof**: 47 tests, a benchmark, and a reasoning evaluation with a real local model (raw vs redacted vs tokens).",
        ]} />
      </Section>

      <Section id="concepts" title="Concepts, explained simply">
        <P>Each idea comes in three layers: 🧸 the kid version, 🎓 the grown-up version, and 🎯 why it matters here.</P>
        <div className="grid gap-4 md:grid-cols-2">{concepts.map((c) => <Concept key={c.term} c={c} />)}</div>
      </Section>

      <Section id="architecture" title="How it all fits">
        <CodeBlock lang="text" filename="one request, end to end" code={` helpdesk app ──► POST /v1/chat/completions   Authorization: Bearer <proxy key>
                    │                         (OpenAI-compatible or /v1/messages for Anthropic)
                    ▼
 proxy.py      who is calling? → tenant "acme", role "support", actor "agent-17"
 masking.py    walk EVERY content string (system, messages, tool results, tool-call args)
   detect.py     "SSN 123-45-6789 … card 4111 1111 1111 1111"
   vault.py      HMAC(tenant key, kind|scope|digits) → UUIDv8; AES-GCM(original) stored
                 "SSN [[SSN:a08a386e-…]] … card [[CARD_VISA:e3d5e8b7-…]]"
 audit.py      #41 mask   {counts: {SSN:1, CARD:1}, tokens: [a08a…, e3d5…]}
                    │      (fail closed: any error → 400, nothing forwarded)
                    ▼
 the model     sees only tokens · reasons with them · answers with them (streamed)
                    │
                    ▼
 masking.py    StreamRestorer per channel: hold back half-tokens, swap complete ones
               policy[support] = {SSN: last4, CARD: last4}  →  "***-**-6789", "VISA •••• 1111"
               output guard: raw PII the model invented → "[SSN REMOVED]"
 audit.py      #42 unmask {revealed: [{token, kind, mode: "last4"}], unknown_tokens: []}`} />
        <Box kind="why">The app changes one thing, its base URL. The model provider never sees a value, the client never holds the provider key, and compliance can check the audit chain without trusting the application team.</Box>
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
        <P>{`${techniques.length} techniques, grouped by area. Numbers were measured with \`make bench\` and \`make eval\`.`}</P>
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
        <Box kind="eli5">You need <b>uv</b> (it installs the right Python by itself). For the reasoning evaluation you also need <b>Ollama</b> with a small model; everything else runs without any model at all.</Box>
        <CodeBlock code={`# macOS
brew install uv ollama
# Linux / WSL 2
curl -LsSf https://astral.sh/uv/install.sh | sh
curl -fsSL https://ollama.com/install.sh | sh

# only for "make eval" (2.5 GB download):
ollama pull qwen3:4b
ollama serve`} />
        <Box kind="tip">No GPU? The tests, demo and benchmark don&apos;t need a model. The evaluation runs on CPU too, just slowly.</Box>
      </Section>

      <Section id="project-setup" title="Folder & project setup">
        <CodeBlock code={`uv init --app --package --name pii-proxy --python 3.12 06-pii-proxy
cd 06-pii-proxy
uv add fastapi "uvicorn[standard]" httpx cryptography
uv add --dev pytest pytest-asyncio
mkdir -p tests scripts`} />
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
make test      # 47 passed in ~3 s
make demo`} />
        <CodeBlock lang="text" filename="make demo (real output)" code={`User wrote:
  Customer SSN 123-45-6789 paid twice with 4111 1111 1111 1111 (once written 4111-1111-1111-1111).

The model received:
  Customer SSN [[SSN:a08a386e-6070-81a0-be7b-867cf06414ff]] paid twice with
  [[CARD_VISA:e3d5e8b7-c098-8f27-9353-4b34cc5a376c]] (once written [[CARD_VISA:e3d5e8b7-c098-8f27-9353-4b34cc5a376c]]).

support    sees: Customer SSN ***-**-6789 paid twice with VISA •••• 1111 (once written VISA •••• 1111).
backoffice sees: Customer SSN 123-45-6789 paid twice with 4111 1111 1111 1111 (once written 4111 1111 1111 1111).
analytics  sees: Customer SSN [[SSN:a08a386e-…]] paid twice with [[CARD_VISA:e3d5e8b7-…]] …

Model invents an SSN → support sees: Here is an example SSN someone might use: [SSN REMOVED].

Audit log: 8 entries, chain intact`} />
        <P>{"Notice the card written two ways got **one** token: that's determinism doing its job."}</P>
        <H3>Put it in front of a real model</H3>
        <CodeBlock code={`ollama serve &                      # or point UPSTREAM_OPENAI_URL at any OpenAI-compatible API
export MASTER_KEY=$(openssl rand -base64 32)
make serve                          # proxy on http://127.0.0.1:8086

curl -s http://127.0.0.1:8086/v1/chat/completions \\
  -H 'authorization: Bearer dev-support-key' -H 'content-type: application/json' \\
  -d '{"model":"qwen3:4b","stream":true,"messages":[{"role":"user","content":"Card 4111 1111 1111 1111 was charged twice. Repeat the card and suggest next steps."}]}'`} />
        <H3>See what gets detected</H3>
        <CodeBlock code={`make scan T="SSN 123-45-6789, card 4111 1111 1111 1111, call 555-123-4567, IBAN DE89 3704 0044 0532 0130 00"`} />
        <H3>Check the audit trail</H3>
        <CodeBlock code={`make audit     # latest entries: who, what was masked, what was revealed, in which mode
make verify    # recompute the whole chain and check the anchors`} />
      </Section>

      <Section id="measurements" title="Measured results">
        <H3>Does masking break reasoning? (real model, {reasoning.model})</H3>
        {reasoning.rows.length ? (
          <div className="overflow-x-auto">
            <table className="data">
              <thead><tr><th>Task</th><th>Raw values (not allowed)</th><th>[REDACTED]</th><th>Deterministic tokens</th></tr></thead>
              <tbody>{reasoning.rows.map((r) => <tr key={r.task}><td className="font-medium"><Md>{r.task}</Md></td><td>{r.raw}</td><td>{r.redacted}</td><td><b>{r.tokens}</b></td></tr>)}</tbody>
            </table>
          </div>
        ) : null}
        <P>{reasoning.note}</P>
        <H3>Detection, speed, streaming, audit (make bench)</H3>
        <CodeBlock lang="text" filename="real output" code={`1. Detection on 5,000 labeled snippets
   true PII found 2783, missed 0  →  recall 1.000
   false positives 204 (in 2602 hard-negative snippets)  →  precision 0.932
   false positives by category: {'neg:invoice_visa_like': 204}

2. Speed
   detection: 2.2 MB/s on mixed text (195 KB corpus)
   ~2 KB chat request, 10 PII values: direct 0.49 ms · through the proxy 3.46 ms · added 2.97 ms (incl. 2 audit writes)

3. Streaming restore: 5000/5000 random chunkings identical to the non-streamed result; max held back 55 chars

4. Token length vs original
   SSN   11 chars → 44 chars  ([[SSN:67ec3b02-17aa-86b8-ac4c-b6885e1afd2e]])
   Visa  19 chars → 50 chars  ([[CARD_VISA:2d6c9fb4-ace8-835b-a2af-6e2edb517686]])
   Amex  17 chars → 50 chars  ([[CARD_AMEX:d92e86c7-f039-8d8e-a54d-aaa399fd23c3]])

5. Audit: 9,524 appends/s · verifying 10,000 entries took 0.15 s (ok=True)`} />
        <Bullets items={[
          "**Zero misses** is the number compliance cares about. The 7% false positives are all one category that can't be told apart from real cards; masking them is the safe mistake.",
          "**Tokens are 2.5–4× longer** than the values they replace. For a typical support case with a handful of values, that's a few dozen extra tokens.",
          "**The proxy adds ~3 ms**, mostly the two audit writes. Next to model latency (seconds), it's noise.",
        ]} />
      </Section>

      <Section id="lessons" title="What broke when we ran it">
        <P>{`${lessons.length} problems found by building and running this, several only visible under streaming or at scale.`}</P>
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
        <H3>Experiment 1: random instead of deterministic tokens</H3>
        <P>{"In `vault.py`, replace the HMAC digest with `os.urandom(32)`. Run `make demo`: the same card now gets two different tokens, and `test_same_value_same_token_any_format` fails. Then ask the model \"same card?\" through the proxy."}</P>
        <H3>Experiment 2: tamper with the audit log</H3>
        <CodeBlock code={`make demo   # or serve + a few requests, so data/audit.db exists
sqlite3 data/audit.db "UPDATE audit SET actor='nobody' WHERE seq=1"       # refused: append-only
sqlite3 data/audit.db "DROP TRIGGER audit_no_update; UPDATE audit SET actor='nobody' WHERE seq=1"
make verify                                                                # BROKEN at seq 1`} />
        <H3>Experiment 3: try to unmask another tenant&apos;s token</H3>
        <P>{"Send a message with an SSN using `dev-analytics-key` (tenant acme), copy the token from the reply, and paste it into a request with `dev-globex-key`. You get the token back, not the SSN, and the audit entry lists it under `unknown_tokens`."}</P>
        <H3>Experiment 4: hide the card brand</H3>
        <P>{"Set `INCLUDE_CARD_BRAND=0` and rerun `make eval`. Tokens become `[[CARD:…]]`; watch the \"which payment was the Amex?\" task. That's the cost of a stricter policy, measured."}</P>
        <H3>Experiment 5: shred a tenant</H3>
        <CodeBlock code={`uv run pii-proxy shred acme    # destroys acme's data key; every acme token is now unrecoverable`} />
      </Section>

      <Section id="production" title="Taking it to production">
        <Bullets items={[
          "**Keys**: fetch the master key from a KMS/HSM (AWS KMS, GCP KMS, Azure Key Vault, Vault Transit) and rotate it by re-wrapping tenant keys. Never put it in an env file on disk.",
          "**More PII types**: add detectors for names, addresses, emails, phone numbers and IBANs, e.g. Microsoft Presidio or a small NER model, behind the same `Finding` interface. Keep validation-based detectors for anything with a checksum.",
          "**Vault at scale**: move the vault to Postgres (with the same AAD binding) or a vaultless format-preserving tokenization service; add TTL-based purging per data-retention policy.",
          "**Audit anchoring**: ship anchors to S3 Object Lock in compliance mode, a ledger database, or your SIEM. Alert on any `verify` failure.",
          "**Deployment**: run the proxy as a sidecar or gateway in the same network zone as the app; the provider only ever sees the proxy's egress.",
          "**Evaluation**: rerun `make eval` with the model you actually use (it supports any Ollama model via `MODEL=`), and add your own task types from real tickets.",
        ]} />
      </Section>

      <Section id="security-review" title="Compliance questions cheat sheet">
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th className="w-2/5">Compliance asks</th><th>Your answer</th></tr></thead>
            <tbody>{reviewQA.map(([q, a]) => <tr key={q}><td className="font-medium">{q}</td><td><Md>{a}</Md></td></tr>)}</tbody>
          </table>
        </div>
      </Section>

      <Section id="interview" title="Interview talking points">
        <Box kind="review" title="Say it in 30 seconds">
          &quot;I built a drop-in proxy for LLM APIs that replaces SSNs and card numbers with deterministic, typed UUID tokens before inference and restores them per role afterwards, including in streamed responses. Tokens come from an HMAC under a per-tenant key, originals sit in an AES-GCM vault with crypto-shredding, and every mask and reveal goes into a hash-chained audit log compliance can verify. Detection has 100% recall on 5,000 labeled snippets, and I measured with a real model that tokens keep the reasoning that redaction destroys.&quot;
        </Box>
        <Bullets items={[
          "**Why deterministic?** Identity is information the model needs: same card, how many cards, follow the SSN across turns. Random tokens or `[REDACTED]` erase it.",
          "**Isn't determinism a privacy risk?** Within a scope, equal values are linkable, by design. Narrow the scope (per conversation) if that's too much; tokens never resolve outside their scope.",
          "**Hardest part?** Streaming. A token arrives in pieces, and so can a raw card the model makes up. The restorer has to hold back exactly enough, no more.",
          "**What would you add next?** NER-based detection for names and addresses, KMS-backed keys, and anchoring the audit chain to write-once storage.",
        ]} />
      </Section>

      <Section id="get-code" title="Get the code">
        <P>The download includes the proxy, the mock model, tests, benchmark and evaluation. No model is needed except for `make eval`.</P>
        <div className="my-4 flex flex-wrap gap-3">
          <a href={zip} download className="btn btn-primary">⬇ Download ZIP</a>
          {gh ? <a href={gh} className="btn" target="_blank" rel="noreferrer">View on GitHub ↗</a> : null}
        </div>
        {gh ? (
          <CodeBlock code={`git clone ${cloneUrl}
cd ${siteConfig.projectsRepo}/${project.repo}
make setup test demo`} />
        ) : (
          <CodeBlock code={`unzip ${project.dir}.zip
cd ${project.dir}
make setup test demo`} />
        )}
      </Section>
    </>
  );
}
