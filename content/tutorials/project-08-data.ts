import type { ConceptDef, FileEntry } from "@/components/Teach";

export const projectDir = "08-triage-node";

export const concepts: ConceptDef[] = [
  {
    term: "Data gravity",
    eli5: "If your toys are too precious to leave the house, the **friend comes over to play** instead of you carrying everything to their house.",
    grown: "Some data can't leave the customer's premises: health records, legal files, regulated financial data, or simply data the customer's legal team won't sign off on. Moving the model to the data is often the only path to using AI on it at all.",
    why: "\"Send it to the cloud\" is where many enterprise AI projects die. A model the customer runs on their own GPU turns a \"no\" into a pilot.",
  },
  {
    term: "Triage before routing",
    eli5: "A **school nurse** checks everyone first: a scraped knee gets a plaster right there, only serious cases go to the hospital.",
    grown: "A small local model looks at every ticket and decides: what is it, how urgent, how sensitive, and where it may go. Only tickets that are safe to send (or made safe by redaction) reach the bigger cloud model.",
    why: "You get the cloud model's quality where it's allowed, and zero exposure where it isn't. The local model doesn't need to be brilliant; it needs to be careful.",
  },
  {
    term: "Quantization",
    eli5: "Instead of writing every number with **16 digits**, you round it to **4**. The book gets four times thinner and you can still read the story.",
    grown: "Model weights are stored in 4 bits instead of 16. An 8B model drops from about 16 GB to about 6 GB, so it fits on a single 24 GB GPU with plenty of room left for many requests at once.",
    why: "It's the difference between \"needs a data-centre GPU\" and \"runs on the card the customer already owns\".",
  },
  {
    term: "AWQ",
    eli5: "When you shrink the book, you **keep the important words big**, and only shrink the boring ones.",
    grown: "Activation-aware Weight Quantization finds the small fraction of weights that matter most (by looking at real activations), scales them before rounding to protect them, and quantizes everything to 4 bits in groups of 128. Kernels like Marlin make 4-bit matrix maths fast on NVIDIA GPUs.",
    why: "AWQ keeps quality close to the original at 4 bits and is natively supported by vLLM. It's a common production choice for single-GPU deployments.",
  },
  {
    term: "GGUF vs AWQ",
    eli5: "Two different ways to **shrink the same book**: one for laptops, one for big graphics cards.",
    grown: "GGUF (llama.cpp, Ollama) is designed for CPUs and Apple Silicon; Q4_K_M is a 4-bit mixed scheme. AWQ is designed for NVIDIA GPUs with vLLM. Same model family, similar size, different formats and kernels.",
    why: "We develop and measure on a laptop with GGUF and deploy AWQ on the customer's NVIDIA card. Both are 4-bit 8B models; run `make eval` on the real card before go-live.",
  },
  {
    term: "KV cache",
    eli5: "While reading, the model keeps **sticky notes** about every word so far. More words, more notes, more desk space.",
    grown: "For every token, each layer stores a key and a value vector. For Qwen3-8B that's 2 × 36 layers × 8 KV heads × 128 dims × 2 bytes = 144 KiB per token. A 730-token ticket needs about 108 MB.",
    why: "After the weights, the KV cache decides how many tickets the GPU can work on at once. The sizing script does this maths for any GPU.",
  },
  {
    term: "Structured output (guided decoding)",
    eli5: "You give the model a **form with boxes** to fill in, and it physically can't write outside the boxes.",
    grown: "The server constrains generation to a JSON schema: at each step, tokens that would break the schema are masked out. vLLM calls it guided decoding; Ollama accepts a schema in `format`.",
    why: "Triage feeds code, not people. Every answer must parse, and every category must be one we know. We still validate, and fail safe if anything is off.",
  },
  {
    term: "Rules + model, belt and braces",
    eli5: "A **metal detector** finds keys and coins perfectly; a **guard** spots the suspicious things a detector can't. You want both at the door.",
    grown: "Regex plus checksums (Luhn, mod-97) find structured PII in microseconds with no misses on valid numbers. The model finds names, addresses, diagnoses and passwords written in prose. The policy takes the union.",
    why: "Measured on 168 tickets: rules alone leaked on 112 of 126 personal tickets. The 8B without rules left numbers in the text that the egress guard then had to block. Together: zero leaks.",
  },
  {
    term: "Sensitivity only goes up",
    eli5: "If **anyone** says it's dangerous, you treat it as dangerous. You don't let the most relaxed person decide.",
    grown: "The final level is the maximum of what the model says, what the rules found, and what the category implies (medical, legal → restricted). The model can raise sensitivity; it can never lower it.",
    why: "A prompt-injected or confused model can't talk a ticket with an SSN into the \"public\" lane.",
  },
  {
    term: "Fail safe = stay local",
    eli5: "If the nurse is out sick, nobody gets sent home alone: **everyone waits inside** for a grown-up.",
    grown: "Model down, timed out, or returning invalid JSON → the ticket is marked restricted, kept local and queued by keywords. Nothing leaves without a valid local decision.",
    why: "The worst outcome isn't a slow ticket. It's a medical record leaving because the screen was offline.",
  },
  {
    term: "Egress guard",
    eli5: "Right before the door, someone **checks the bag one last time**.",
    grown: "After redaction, the outgoing text is screened again by the rules and searched for every string the model flagged. Anything left → nothing is sent. An allowlist transport also blocks HTTP calls to any host not explicitly configured.",
    why: "Two independent checks at the exit catch bugs in either the redactor or the detector.",
  },
  {
    term: "Placeholders, restored locally",
    eli5: "You send a letter that says **\"Dear [FRIEND_1]\"**, and when the answer comes back you write the real name in yourself.",
    grown: "Redaction replaces values with typed, numbered placeholders, consistently per value. The cloud model writes its reply with the placeholders; the node puts the real values back before anyone sees it.",
    why: "The cloud does the writing, the customer's network keeps the names.",
  },
];

export interface FilePhase { id: string; title: string; intro: string; files: FileEntry[] }

export const phases: FilePhase[] = [
  {
    id: "p8-setup",
    title: "Phase A — Project setup",
    intro: "A Python 3.12 project managed by **uv**. No ML libraries in the node itself: the model runs in its own server (Ollama on a laptop, vLLM on the GPU host) and the node talks to it over HTTP.",
    files: [
      {
        path: "pyproject.toml",
        role: "Dependencies and the `triage-node` command.",
        eli5: "The shopping list. It's short on purpose.",
        why: [
          "**httpx** talks to the model server and the cloud; **fastapi** serves the node; **pydantic** validates every model answer.",
          "No torch, no transformers: model serving is a separate, replaceable process. The node stays small enough to review in an afternoon.",
        ],
      },
      {
        path: "Makefile",
        role: "One command per step.",
        eli5: "Labelled buttons.",
        why: ["`make test` needs no model. `make demo`, `make eval` and `make bench` need `ollama serve` with qwen3:8b (`make model`)."],
      },
      {
        path: ".env.example",
        role: "Every setting.",
        eli5: "The settings form.",
        why: [
          "`BACKEND=vllm` with `MODEL=Qwen/Qwen3-8B-AWQ` is the production setting; `ollama` with `qwen3:8b` is for development.",
          "`MODEL_TIMEOUT_S` is a safety setting: a ticket the model can't triage in time stays local.",
          "`GPU_SLOTS` should match what the model server can batch (Ollama's `OLLAMA_NUM_PARALLEL`, vLLM's `--max-num-seqs`).",
        ],
      },
    ],
  },
  {
    id: "p8-screen",
    title: "Phase B — The data model and the rules",
    intro: "What a ticket and a decision look like, and the deterministic screen that runs before the model.",
    files: [
      {
        path: "src/triage_node/models.py",
        role: "Tickets, spans, the model's verdict and the final result.",
        eli5: "The forms everyone fills in.",
        why: [
          "`Sensitivity.rank` gives the levels an order, which is what lets the policy say \"only up, never down\".",
          "`ModelVerdict` is the exact shape the model must return. Pydantic rejects anything else, and the pipeline treats a rejection as a model failure.",
          "`TriageResult.reasons` is the audit trail: every raise, every ignored item, every fallback, in words.",
        ],
      },
      {
        path: "src/triage_node/detect.py",
        role: "Regex + validation for SSNs, cards, IBANs, emails, phones, birthdates, MRNs and account numbers.",
        eli5: "The metal detector at the door.",
        why: [
          "Cards need a Luhn checksum AND a real network prefix; IBANs need mod-97. Order and invoice numbers pass the pattern but fail validation.",
          "Birthdates, MRNs and account numbers only count next to a keyword (\"DOB\", \"MRN\", \"account\"): bare 8-digit numbers are everywhere.",
          "Boundaries exclude letters, so a build id like `A512-44-9076Z` isn't an SSN.",
          "It takes about 20 µs per ticket, so it costs nothing to run it on everything, always.",
        ],
      },
    ],
  },
  {
    id: "p8-model",
    title: "Phase C — The local model",
    intro: "One call per ticket returns the triage and the contextual PII together, as schema-constrained JSON.",
    files: [
      {
        path: "src/triage_node/llm.py",
        role: "The prompt, the JSON schema, and two backends (Ollama for development, vLLM for production).",
        eli5: "The nurse's checklist, and two ways to call the nurse.",
        why: [
          "**One array per kind of PII** (people, addresses, health, secrets, ids, birthdates). Our first version had one generic `pii` list and the 8B model left names out of it; dedicated fields fixed that (lesson #1).",
          "**Thinking off.** Qwen3 is a reasoning model; for triage we want a label in about 2 s, not a page of reasoning first. Ollama: `think: false`; vLLM: `enable_thinking: false`.",
          "`temperature: 0`: the same ticket should get the same decision tomorrow.",
          "`keep_alive: 30m`: loading 5 GB of weights takes seconds; keeping them resident makes every ticket fast.",
          "The model returns PII as **strings**, never character offsets. Models can't count characters; we find the strings ourselves.",
          "`ask()` turns every failure (network, timeout, bad JSON, unknown enum) into one `ModelError`, so the pipeline has exactly one failure path to handle.",
        ],
      },
    ],
  },
  {
    id: "p8-decide",
    title: "Phase D — Policy, redaction, the pipeline",
    intro: "Rules decide where a ticket may go; the model only advises. Then redaction and a last check at the door.",
    files: [
      {
        path: "src/triage_node/policy.py",
        role: "Sensitivity floors by PII kind and category, and the route for each level.",
        eli5: "The rule book: who goes home, who goes to the hospital.",
        why: [
          "`HEALTH`, `CREDENTIAL` and `MRN` imply restricted; any other PII implies at least confidential; medical and legal categories imply restricted.",
          "`decide()` returns reasons for every raise, so an auditor can see that \"the model said public, but rules found a card\".",
          "`fallback_urgency()` is deliberately crude. It only runs when the model is down, to put the ticket in a sensible queue.",
        ],
      },
      {
        path: "src/triage_node/redact.py",
        role: "Typed placeholders and the egress guard.",
        eli5: "Swap the names for stickers, then check the bag one more time.",
        why: [
          "The same value gets the same placeholder everywhere (`[NAME_1]` twice), so the cloud model can still tell people apart.",
          "`guard()` re-runs the rules on the redacted text and looks for every flagged string as a whole word. Anything left raises `EgressBlocked` and the ticket stays local.",
        ],
      },
      {
        path: "src/triage_node/triage.py",
        role: "The pipeline: rules → model → merge → policy → redact → guard.",
        eli5: "The whole check-in desk, start to finish.",
        why: [
          "`locate()` finds each model string in the text with **whole-word** matching, so a name like \"Ann\" doesn't redact \"Annual\".",
          "Strings the model listed that aren't in the text are **ignored and counted**: the model may invent or paraphrase, and we never redact something that isn't there.",
          "On `ModelError`: restricted, local, degraded. The ticket is still triaged by keywords and lands in the local queue.",
          "The summary is screened too, because it travels with routing metadata.",
        ],
      },
    ],
  },
  {
    id: "p8-edge",
    title: "Phase E — The node: egress, cloud, API",
    intro: "The node as a service inside the customer's network, with exactly one way out.",
    files: [
      {
        path: "src/triage_node/egress.py",
        role: "An httpx transport that only allows configured hosts.",
        eli5: "A door that only opens for names on the list.",
        why: [
          "The real control is the network (an internal Docker network, a firewall, a NetworkPolicy). This is the second layer, inside the process.",
          "Denied hosts are recorded and shown in `/metrics`, so an unexpected call (an SDK phoning home) is visible.",
        ],
      },
      {
        path: "src/triage_node/cloud.py",
        role: "The only outbound call: a draft reply from a cloud model, and local restoration.",
        eli5: "The letter to the hospital, with stickers instead of names.",
        why: [
          "`draft_reply()` takes a `TriageResult`, not raw text, and raises `CloudRefused` for anything local_only. You can't call it with the wrong thing.",
          "`restore()` maps placeholders back using the same numbering as the redactor, entirely inside the node.",
        ],
      },
      {
        path: "src/triage_node/server.py",
        role: "The HTTP API: triage, the local queue, health, metrics.",
        eli5: "The front desk.",
        why: [
          "A semaphore caps tickets in flight at `GPU_SLOTS`: back-pressure instead of a model server drowning in requests.",
          "Raw text is written **only** to the local queue on the customer's disk. The audit log records route, kinds of PII found, reasons and latency, never content.",
          "`/healthz` runs a real triage, so it tests the model, not just the process.",
        ],
      },
      {
        path: "src/triage_node/config.py",
        role: "Settings from the environment.",
        eli5: "Where the knobs are.",
        why: ["`allowed_hosts()` derives the egress allowlist from the two URLs you configured: the model and the cloud. Nothing else."],
      },
      {
        path: "src/triage_node/cli.py",
        role: "`triage-node serve | mock-cloud | triage | demo`.",
        eli5: "The remote control.",
        why: ["`demo` runs five tickets through the real local model and prints exactly what the cloud received."],
      },
    ],
  },
  {
    id: "p8-deploy",
    title: "Phase F — On the customer's GPU",
    intro: "The production shape: vLLM serving the AWQ checkpoint on one NVIDIA GPU, fully offline, with the node next to it.",
    files: [
      {
        path: "deploy/docker-compose.gpu.yml",
        role: "vLLM + the node; the model container has no route out.",
        eli5: "The nurse's room has no outside door. Only the front desk can talk to it.",
        why: [
          "`--quantization=awq_marlin` uses fast 4-bit kernels; `--enable-prefix-caching` computes the long system prompt once and shares it across tickets.",
          "`--max-model-len=4096`: triage prompts are short. Less context per sequence means more sequences fit in the KV cache.",
          "`--kv-cache-dtype=fp8` halves KV memory. It's a quality trade-off: re-run `make eval` with it on before go-live.",
          "`HF_HUB_OFFLINE=1`, `VLLM_NO_USAGE_STATS=1`, and an `internal: true` network: the weights come from a local, checksummed folder and nothing phones home.",
        ],
        watch: "We validated this file with `docker compose config` but could not run it here: it needs an NVIDIA GPU. Run `make eval` and `make bench` against it on the customer's card.",
      },
      {
        path: "scripts/sizing.py",
        role: "Will it fit, and how many tickets at once?",
        eli5: "Measuring the desk before buying the furniture.",
        why: [
          "Weights: 16.4 GB in 16-bit → about 6.1 GB with AWQ (the embeddings stay 16-bit and are a big share).",
          "KV cache: 144 KiB per token, about 108 MB per 730-token ticket, so a 24 GB card has room for about 130 tickets at once (260 with fp8 KV).",
          "These are whiteboard estimates. The real ceiling on these cards is compute; measure throughput on the hardware.",
        ],
      },
    ],
  },
  {
    id: "p8-tests",
    title: "Phase G — Tests, evaluation, benchmark",
    intro: "Unit tests with a scripted fake model for every failure mode, then a real-model evaluation and benchmark.",
    files: [
      {
        path: "tests/test_rules_policy_redact.py",
        role: "Rules, the only-up policy, redaction, the guard, the leak metric.",
        eli5: "Checking each tool on the bench.",
        why: ["Look-alikes are tested as hard as the real thing: failed Luhn, invalid SSN areas, digits glued to letters, a broken IBAN checksum."],
      },
      {
        path: "tests/test_pipeline_and_server.py",
        role: "The pipeline and the API with a fake model.",
        eli5: "Playing the whole game with a pretend nurse who misbehaves on purpose.",
        why: [
          "Model down, model slow, model chatting instead of JSON, model inventing a category: all four end local and degraded.",
          "End to end: the mock cloud's recorded requests contain placeholders and no name or card digits; the audit log contains no content.",
        ],
      },
      {
        path: "src/triage_node/samples.py",
        role: "168 labeled tickets (synthetic people) with what must never leave.",
        eli5: "A practice exam with the answers on the back.",
        why: [
          "Hard cases on purpose: names in lowercase, an order number shaped like a card, a security answer and PIN in prose, side effects with no medical keyword.",
          "`leaked()` counts a surname on its own as a leak, and finds card numbers even if reformatted.",
        ],
      },
      {
        path: "scripts/eval.py",
        role: "Rules only vs model only vs both, for 8B and 4B.",
        eli5: "Grading the exam three ways.",
        why: ["The model is called once per ticket and the answer reused for the model-only and combined runs, so the comparison is exact and the run takes minutes."],
      },
      {
        path: "scripts/bench.py",
        role: "Cold start, prompt caching, concurrency, rules speed.",
        eli5: "A stopwatch on every part.",
        why: ["Run it with the model server's default settings and again with parallel slots enabled: the difference is the whole lesson about batching."],
      },
    ],
  },
];

export const threats: [string, string, string, string][] = [
  ["Raw ticket with health data goes to the cloud", "Regulatory breach (HIPAA, GDPR special category)", "HEALTH/MRN/medical category → restricted → local_only", "`test_model_finds_what_rules_cannot`, eval: restricted escapes"],
  ["Card or SSN in a ticket the model calls public", "PCI or identity data leaves", "Rules floor: any structured PII → at least confidential", "`test_rules_override_a_model_that_says_public`"],
  ["Model misses a name", "A person identified in the cloud", "Dedicated `people` field; eval measures leaks per name part", "`make eval`: leak_tickets"],
  ["Model invents PII", "Wrong redactions, confusing replies", "Strings not in the text are ignored and counted", "`test_invented_pii_is_ignored_and_reported`"],
  ["Short name redacts part of a word", "\"Ann\" breaks \"Annual\"", "Whole-word matching in locate() and guard()", "`test_names_match_whole_words_only`"],
  ["Model down, slow, or returns junk", "Unscreened tickets", "Fail safe: restricted, local, keyword urgency", "`test_model_failure_fails_safe_to_local` (4 cases)"],
  ["Redaction bug leaves a value behind", "PII leaves despite the decision", "Egress guard re-screens and searches flagged strings", "`test_redaction_is_consistent_and_guarded`"],
  ["Summary field carries PII", "Leak through metadata", "Summary screened; dropped if anything is found", "`test_summary_with_pii_is_dropped`"],
  ["Code calls an unexpected host (SDK telemetry, model hub)", "Silent data egress", "Allowlist transport + internal-only network + HF_HUB_OFFLINE", "`test_egress_allowlist_blocks_unknown_hosts`"],
  ["Someone calls the cloud client with a local ticket", "Bypassing the router", "`draft_reply()` takes a TriageResult and refuses local_only", "`test_cloud_client_refuses_local_only`"],
  ["Audit log becomes a PII store", "A new sensitive dataset", "Audit holds kinds, counts, reasons, never text", "`test_server_end_to_end` (audit check)"],
  ["Unauthenticated caller uses the node", "Data exfiltration through the API", "Bearer token on every endpoint with data", "`test_server_end_to_end` (401)"],
];

export const techniques: [string, string, string, string, string][] = [
  ["Model", "Model too big for the customer's GPU", "Ask for an 80 GB card", "AWQ 4-bit: 16.4 GB → ~6 GB, fits a 24 GB card with room to batch", "deploy/, sizing.py"],
  ["Model", "Slow answers from a reasoning model", "Let it think", "Thinking off, temperature 0, short schema: ~2 s on a laptop", "llm.py"],
  ["Model", "Weights reload on every request", "Default keep-alive", "keep_alive 30m (Ollama) / a long-running vLLM server", "llm.py"],
  ["Output", "Free-text answers that don't parse", "Regex the reply", "JSON schema enforced by the server + pydantic validation", "llm.py, models.py"],
  ["Output", "Small model forgets names", "One generic \"PII\" list", "One list per kind: people, addresses, health, secrets, ids, birthdates", "llm.py"],
  ["Output", "Character offsets from the model", "Ask for start/end", "Ask for exact strings, find them ourselves (whole words)", "triage.py"],
  ["Detection", "Structured numbers", "Ask the model", "Regex + Luhn / mod-97 / SSN ranges / keyword context, ~20 µs", "detect.py"],
  ["Detection", "Names, diagnoses, passwords in prose", "Keyword lists", "The local model, constrained and validated", "llm.py"],
  ["Policy", "Who decides where data goes?", "The model's label", "max(model, rule floors, category floor); model can only raise", "policy.py"],
  ["Policy", "Model failure", "Retry, then send anyway", "Restricted + local + keyword urgency", "triage.py"],
  ["Egress", "Last line of defence", "Trust the redactor", "Guard re-screens the outgoing text; allowlist on every HTTP client", "redact.py, egress.py"],
  ["Egress", "Cloud reply needs the real names", "Send the names", "Typed placeholders, restored inside the node", "redact.py, cloud.py"],
  ["Serving", "GPU overload under bursts", "Unbounded concurrency", "Semaphore at GPU_SLOTS; vLLM continuous batching", "server.py, deploy/"],
  ["Serving", "Long system prompt on every ticket", "Recompute it each time", "Prefix caching: computed once, shared", "deploy/ (vLLM), Ollama cache"],
];

export const reviewQA: [string, string][] = [
  ["Does any ticket text leave our network?", "Only tickets the policy marks public (as written) or confidential (with every detected value replaced by a placeholder, then re-checked). Restricted tickets never leave. All decisions are logged with reasons."],
  ["What counts as restricted?", "Health or medical details, MRNs, legal disputes, passwords/PINs/security answers, anything about a child, and the medical and legal categories as a whole. The list is in `policy.py` and is yours to tune."],
  ["What if the local model is wrong?", "It can only make a ticket more sensitive. Structured identifiers are found by validated rules regardless of the model. We measured leak rates on labeled tickets and you should repeat that on your own sample before enabling any cloud route."],
  ["What if the model or GPU fails?", "Every ticket stays local and is queued by keywords. Nothing is sent without a valid local decision."],
  ["Does the model or server phone home?", "The model container has no network route out (`internal: true`), vLLM telemetry is disabled, the hub is offline, and the node's HTTP clients only reach two configured hosts."],
  ["Where do the weights come from?", "A pinned revision of an open-weight model (Apache-2.0 licensed Qwen3), downloaded outside, checksummed, and verified on arrival through your transfer process."],
  ["What do you store, and where?", "Restricted tickets' text in the local queue on your disk, under your retention policy. The audit log stores route, PII kinds and counts, reasons and latency, never text."],
  ["How do we know it keeps working?", "Metrics for latency, route mix, model failures and denied egress; alert on any change. Re-run the evaluation on a fresh labeled sample each quarter."],
];

export const lessons: [string, string, string][] = [
  [
    "The 8B model kept leaving names out of a generic \"PII\" list",
    "Our first schema had one `pii` array of `{kind, text}`. On the first 8 test tickets, the model returned the email and phone the rules had already found, but not the writer's name, on 2 of them (\"Hi, this is Aisha Mensah…\", \"lukas becker here…\"). Those names would have gone to the cloud.",
    "One list per kind of data, each with a plain description: `people`, `addresses`, `health`, `secrets`, `ids`, `birthdates`. Specific questions get specific answers from a small model. The same 8 tickets went to 8/8 correct, and the full evaluation to zero leaked tickets.",
  ],
  [
    "A security answer and a PIN were labelled \"account\" and the answer slipped through",
    "\"My security answer is 'Biscuit' and PIN 4821\": with the generic list, the model tagged the words \"security answer\" and \"PIN 4821\" as account numbers. The answer itself, Biscuit, wasn't flagged, and because nothing was a credential, the ticket went to the cloud redacted with Biscuit still in it.",
    "The `secrets` field (passwords, PINs, security answers, one-time codes). Credentials now map to `CREDENTIAL`, which the policy treats as restricted: the ticket stays local.",
  ],
  [
    "The model ignored the \"anything about a child\" rule every time",
    "The prompt says restricted includes anything about a child. In the first full evaluation, the 8B rated all 7 \"My son Noah is 12 and made an account…\" tickets as confidential, so they left redacted. 7 restricted escapes, all the same template.",
    "Policy rules belong in code, not in a prompt. A deterministic `MINOR` rule (a son/daughter/child with an age under 18) raises the ticket to restricted. Restricted escapes went from 7 to 0. The prompt still asks; the code makes sure.",
  ],
  [
    "Rules alone looked good on paper and leaked on 112 of 126 personal tickets",
    "Validated regex never misses a real card or SSN, so it's tempting to stop there. On the labeled set, rules alone let names and street addresses through on 112 of 126 tickets with personal data, and 49 restricted tickets (diagnoses, legal threats, passwords in prose) went to the cloud.",
    "Rules first for speed and certainty on numbers, the model for prose, the union for the decision. And the rules again at the door, in the egress guard.",
  ],
  [
    "The smaller model was faster but missed street addresses",
    "qwen3:4b decodes about 40% faster here, and it even caught the child tickets the 8B missed. But it left full street addresses in 5 redacted tickets, and it redacted invoice numbers it mistook for IDs, sending tickets that were really public through the redaction path.",
    "Choose the size by measured leaks on the customer's data, not by speed or by a leaderboard. Here the 8B's recall on addresses is worth about 0.5 s per ticket. On a real GPU, both are faster.",
  ],
  [
    "Concurrency made it slower, not faster",
    "With Ollama's default of one request at a time, sending 8 tickets at once didn't raise throughput at all (0.34 tickets/s); it just made each ticket wait up to 26 s in a queue. The desktop Ollama app also restarts its server with its own settings, so `OLLAMA_NUM_PARALLEL` set in a shell didn't apply.",
    "Run the model server with parallel slots (`OLLAMA_NUM_PARALLEL=4` on a separate port for the benchmark: 2.4× throughput) and cap the node's in-flight tickets to match (`GPU_SLOTS`). In production, vLLM batches continuously; tune `--max-num-seqs` with `make bench`.",
  ],
  [
    "Fraud reports were kept local even though they could be redacted",
    "The 8B rates \"three charges I didn't make on card 3782…\" and identity-theft reports as restricted. Every one of those 14 tickets stayed local, plus a few SSN tax-form requests: 18 tickets that our labels say could have gone out redacted.",
    "We kept it. Over-caution is the safe error, and whether fraud reports may leave at all is the customer's call, not ours. If they say yes, add an explicit rule for the fraud category rather than loosening the model.",
  ],
];
