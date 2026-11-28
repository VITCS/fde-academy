import type { ConceptDef, FileEntry } from "@/components/Teach";

export const projectDir = "06-pii-proxy";

export const concepts: ConceptDef[] = [
  {
    term: "PII and why compliance cares",
    eli5: "Some numbers are like **house keys**: an SSN or a card number lets a stranger pretend to be you or spend your money. You don't hand house keys to someone you don't know.",
    grown: "Personally identifiable information. SSNs and card numbers are the strictest kinds: PCI DSS governs card data, GLBA and state laws govern SSNs, GDPR covers all personal data. Sending them to a third-party model is a data transfer that needs a legal basis and controls.",
    why: "Compliance teams don't block AI because they dislike it; they block it because nobody showed them a control they can verify. This project is that control.",
  },
  {
    term: "Masking, redaction, tokenization",
    eli5: "**Redaction** is blacking out words with a marker: gone forever. **Tokenization** is swapping each secret for a **cloakroom ticket**: the ticket is useless to others, but the cloakroom can give your coat back.",
    grown: "Redaction removes data irreversibly. Tokenization replaces it with a surrogate that maps back through a protected vault. Pseudonymization (GDPR term) is tokenization where re-identification needs separately held information.",
    why: "The model needs a stand-in it can reason with; the user needs the real value back afterwards. Only reversible, controlled tokenization gives both.",
  },
  {
    term: "Why redaction breaks reasoning",
    eli5: "If every card in a story is called \"SECRET CARD\", you can't answer \"did she use the same card twice?\"",
    grown: "`[REDACTED]` collapses distinct values into one symbol and erases type information. Questions about identity (same/different), cardinality (how many) or category (which brand) become unanswerable or guesswork.",
    why: "We measured it with a real model: redaction fails exactly the questions support and fraud teams ask most.",
  },
  {
    term: "Deterministic tokens",
    eli5: "The same coat always gets the **same ticket number**. So if you see ticket 42 twice, you know it's the same coat, without ever seeing the coat.",
    grown: "token = UUID(HMAC-SHA256(key, kind | scope | normalized value)). Same input → same token; without the key, tokens can't be linked back or guessed. Normalizing first means `4111-1111-…` and `4111 1111 …` share a token.",
    why: "Determinism keeps identity relationships intact across a message, a conversation and (per scope) a tenant, which is what reasoning needs.",
  },
  {
    term: "Scopes and linkability",
    eli5: "Tickets from the **theatre's cloakroom** don't work at the **museum's** cloakroom, even for the same coat.",
    grown: "The scope (per tenant, per conversation, per case) is part of the HMAC input and of the vault lookup. Narrow scopes reduce linkability across contexts; wide scopes enable analytics across conversations.",
    why: "It's a policy dial compliance can set. And a token pasted into another tenant or scope never resolves, so tokens can't be used to exfiltrate values.",
  },
  {
    term: "UUIDv8",
    eli5: "A UUID is a **very long ticket number** in a standard shape, so everyone recognises it as an ID and nobody mistakes it for a phone number.",
    grown: "RFC 9562 defines UUID version 8 for custom layouts: 122 bits are ours (from the HMAC), with the version nibble set to 8 and the variant bits set.",
    why: "A standard format the model copies reliably, that never matches an SSN or card pattern, and that restoration can find even if the model drops the brackets.",
  },
  {
    term: "Typed tokens",
    eli5: "The ticket says **\"CARD · VISA\"** on it, so you know what kind of thing is behind it, but not which one.",
    grown: "`[[SSN:…]]`, `[[CARD_VISA:…]]`. The kind and the card network are revealed; the number is not. The brand comes from the first digits (IIN), which identify the network, not the person.",
    why: "\"Which payment was the Amex?\" stays answerable. If compliance objects, `INCLUDE_CARD_BRAND=0` turns it off; the tutorial shows what that costs.",
  },
  {
    term: "Luhn checksum and issuer prefixes",
    eli5: "Card numbers have a **built-in spelling check**: the last digit is calculated from the others. And the first digits say which card company it's from.",
    grown: "The Luhn mod-10 check catches typos, but one in ten random numbers passes it. Requiring a known issuer range and length (Visa 4…, Amex 34/37 with 15 digits, Mastercard 51–55 and 2221–2720) removes most look-alikes.",
    why: "Precision matters: masking an order number by mistake silently damages the answer. Luhn plus IIN plus grouping got precision to 93% with zero misses.",
  },
  {
    term: "Envelope encryption",
    eli5: "Each customer's secrets are in a **locked box**. The box keys are themselves locked in **one master safe**.",
    grown: "A random data key per tenant encrypts the vault entries (AES-256-GCM); the data key is stored only wrapped by a master key from a KMS or HSM. HKDF derives separate keys for tokens and for encryption.",
    why: "Rotating the master key re-wraps small keys instead of re-encrypting everything; a stolen database file without the master key is useless.",
  },
  {
    term: "Crypto-shredding",
    eli5: "Instead of finding and burning every copy of a letter, you **destroy the only key** that can open it. All copies become unreadable at once.",
    grown: "Deleting a tenant's wrapped data key makes all of its ciphertexts (in the database, replicas and backups) permanently undecryptable. New tokens use a new key, so they can't be linked to old ones.",
    why: "The practical way to honour erasure requests (GDPR Art. 17) when data is spread across systems and backups.",
  },
  {
    term: "Authenticated encryption and AAD",
    eli5: "The locked box has the **owner's name engraved** on it. Move it to someone else's shelf and it refuses to open.",
    grown: "AES-GCM authenticates both the ciphertext and Additional Authenticated Data. Using `tenant|scope|token|kind` as AAD binds each ciphertext to its row: copy it under another token and decryption fails.",
    why: "An attacker with write access to the vault can't swap values around to make one token reveal another person's SSN. The tests try exactly that.",
  },
  {
    term: "Streaming restoration",
    eli5: "The model reads its answer out **one syllable at a time**. If it's halfway through a ticket number, you wait for the rest before translating it.",
    grown: "With server-sent events, a token like `[[CARD_VISA:…]]` can be split across many deltas. The restorer holds back any tail that could still become a token (or a raw number), releasing it when it's complete or clearly isn't one.",
    why: "Users expect streaming. Without this, they'd see half-tokens, or worse, a raw card number split across chunks would slip past the output guard.",
  },
  {
    term: "Role-based unmasking",
    eli5: "The cloakroom gives the **coat back only to the right person**: some get the whole coat, some only see its colour, some just keep the ticket.",
    grown: "A policy per caller role and PII kind: `full` (original), `last4` (`***-**-6789`, `VISA •••• 1111`, what PCI DSS allows on screen), `token` (never revealed). The proxy decides, not the client or the model.",
    why: "Least privilege applied to model output. Support agents rarely need a full SSN; analytics never needs one.",
  },
  {
    term: "Tamper-evident audit logs",
    eli5: "A notebook where **each page includes a fingerprint of the page before**. Tear out or change a page and the fingerprints stop matching.",
    grown: "Append-only storage (triggers reject UPDATE/DELETE), an HMAC hash chain over every entry, and periodic anchors of the chain head to write-once storage (S3 Object Lock, a ledger, a ticket).",
    why: "\"Immutable\" is a claim; a chain you can verify is evidence. The log stores token ids and decisions, never values, so it doesn't become the most sensitive file in the company.",
  },
  {
    term: "Fail closed",
    eli5: "If the guard isn't sure a bag is safe, the bag **doesn't go on the plane**.",
    grown: "Any error while masking stops the request before it is forwarded. The output guard removes raw PII the model produced itself for callers without full access.",
    why: "A proxy that forwards the raw request when it crashes is worse than no proxy: it creates false confidence.",
  },
];

export interface FilePhase { id: string; title: string; intro: string; files: FileEntry[] }

export const phases: FilePhase[] = [
  {
    id: "p6-setup",
    title: "Phase A — Project setup",
    intro: "A Python 3.12 project managed by **uv**: FastAPI for the proxy, httpx for upstream calls and streaming, `cryptography` for AES-GCM and HKDF.",
    files: [
      {
        path: "pyproject.toml",
        role: "Dependencies and the `pii-proxy` command.",
        eli5: "The shopping list.",
        why: [
          "**cryptography** provides AES-GCM, HKDF and constant-time primitives: never hand-roll crypto.",
          "**httpx** streams upstream responses line by line; **fastapi**/**uvicorn** serve both API formats.",
          "pytest + pytest-asyncio are dev-only. No model SDKs: the proxy speaks the HTTP APIs directly.",
        ],
      },
      {
        path: "Makefile",
        role: "One command per step.",
        eli5: "Labelled buttons.",
        why: ["`make demo` and `make test` need no model. `make eval` needs Ollama with qwen3:4b and takes about 30 minutes."],
      },
      {
        path: ".env.example",
        role: "Every setting.",
        eli5: "The settings form.",
        why: [
          "`MASTER_KEY` comes from a KMS in production. Losing it makes every token unrecoverable; leaking it defeats the vault.",
          "`POLICIES` is the compliance dial: per role and kind, `full`, `last4` or `token`.",
          "`INCLUDE_CARD_BRAND=0` if compliance won't allow the card network to be visible.",
        ],
      },
    ],
  },
  {
    id: "p6-core",
    title: "Phase B — Detection, tokens, vault, audit",
    intro: "The four building blocks. Each one is small, pure Python and tested on its own.",
    files: [
      {
        path: "src/pii_proxy/detect.py",
        role: "Finding SSNs and card numbers precisely.",
        eli5: "A careful reader who only calls something a card number if it really looks, spells and checksums like one.",
        why: [
          "SSN: same separator, valid area/group/serial; bare nine digits only near words like \"SSN\".",
          "Card: 13–19 digits, card-like grouping, Luhn, and a known issuer range and length.",
          "Boundaries exclude letters: digits glued to letters are identifiers (lesson #2 found this the hard way).",
          "A card followed by more digits (`… 1111 1234`) is retried with shorter whole-group prefixes.",
          "Overlaps are checked with a position mask: linear time (lesson #6).",
        ],
      },
      {
        path: "src/pii_proxy/vault.py",
        role: "Deterministic UUIDv8 tokens, encrypted originals, crypto-shredding.",
        eli5: "The cloakroom: hands out the same ticket for the same coat, and keeps the coats in locked boxes.",
        why: [
          "Per-tenant data key, wrapped with the master key using AES-GCM with the tenant as AAD.",
          "HKDF separates the token key from the encryption key: one key, one purpose.",
          "AAD `tenant|scope|token|kind` binds each ciphertext to its row.",
          "Only digits are stored, never the formatted text; lookups require tenant and scope.",
          "`shred()` deletes the wrapped key: every original is gone, new tokens are unlinkable.",
        ],
      },
      {
        path: "src/pii_proxy/audit.py",
        role: "Append-only, HMAC-chained, anchorable audit log.",
        eli5: "The notebook with fingerprints on every page.",
        why: [
          "Triggers reject UPDATE and DELETE; `BEGIN IMMEDIATE` keeps the chain linear under concurrency.",
          "`verify()` reports the first broken or missing entry; `check_anchors()` catches a rewritten chain.",
          "Entries hold token ids, counts and decisions: never the values.",
        ],
      },
      {
        path: "src/pii_proxy/samples.py",
        role: "A labeled corpus with hard negatives.",
        eli5: "A practice test full of trick questions.",
        why: ["Phone numbers, ZIP+4, IBANs, ISBNs, invalid SSN ranges, Luhn-failing and brand-less numbers, bare account numbers, and honestly ambiguous Visa-shaped invoice numbers."],
      },
    ],
  },
  {
    id: "p6-proxy",
    title: "Phase C — Masking, restoring and the proxy",
    intro: "Where the building blocks meet real traffic: every string in a request, every delta in a stream.",
    files: [
      {
        path: "src/pii_proxy/masking.py",
        role: "Typed tokens, payload walking, role policies, the output guard, the streaming restorer.",
        eli5: "Swapping secrets for tickets on the way in, and tickets for the right view of the secret on the way out.",
        why: [
          "Every string is masked except structural keys (`model`, `role`, `id`…); `tools` schemas are skipped.",
          "Restoration keys on the UUID alone, tolerating dropped brackets, single brackets, spaces and upper case.",
          "Unknown tokens (other scope, hallucinated) are left alone and recorded.",
          "The output guard scans text between tokens for raw PII the model produced.",
          "`StreamRestorer` holds back a possible token, a whole `[[` run, or trailing digit groups (lessons #3, #4).",
        ],
      },
      {
        path: "src/pii_proxy/config.py",
        role: "Keys, roles, policies, upstreams.",
        eli5: "Who may see what, and where the model lives.",
        why: ["Default policies: support → last4, backoffice → full, analytics → token. A missing master key triggers a loud warning."],
      },
      {
        path: "src/pii_proxy/proxy.py",
        role: "The FastAPI proxy for OpenAI-compatible and Anthropic APIs, streaming and not.",
        eli5: "The checkpoint every message passes through, both ways.",
        why: [
          "Authenticate the caller → mask → audit → forward with the proxy's credentials → restore → audit.",
          "Masking errors return 400 and forward nothing (fail closed).",
          "Streaming: per-channel restorers for content, tool-call arguments and Anthropic content blocks; held-back text is flushed at the end of each choice or block.",
          "`/audit/verify` lets back office check the chain and anchors.",
        ],
      },
      {
        path: "src/pii_proxy/mock_llm.py",
        role: "A recording mock LLM in both formats, streaming in 3-character chunks.",
        eli5: "A pretend model that writes down everything it was told.",
        why: ["Tests assert on what the 'model' received: no raw PII may ever appear there."],
      },
      {
        path: "src/pii_proxy/cli.py",
        role: "serve, mock, scan, demo, verify-audit, audit, shred.",
        eli5: "Buttons for operators.",
        why: ["`shred` is audited too: erasing a tenant is itself a recorded event."],
      },
    ],
  },
  {
    id: "p6-proof",
    title: "Phase D — Proof: tests, benchmark, real-model evaluation",
    intro: "Tests attack each property; the benchmark measures detection, speed, streaming and audit; the evaluation measures reasoning with a real model.",
    files: [
      { path: "tests/test_core.py", role: "Detection, tokens, vault crypto, policies, payloads, streaming.", eli5: "Checking each building block.", why: ["Streaming is tested over 300 random chunkings plus one character at a time, and unbracketed tokens over 200 random keys; ciphertext swapping must raise `InvalidTag`; the vault file must not contain raw digits."] },
      { path: "tests/test_audit_and_proxy.py", role: "Audit tampering, and the proxy end to end.", eli5: "Trying to cheat the notebook, and sending real traffic through the checkpoint.", why: ["Leak test over every PII-bearing corpus sample; roles; both streaming formats; cross-tenant tokens; invented PII; fail closed; audit without values."] },
      { path: "scripts/bench.py", role: "Detection quality, speed, streaming, token cost, audit.", eli5: "Measuring the checkpoint.", why: ["5,000 labeled snippets, 5,000 random stream chunkings, 10,000 audit entries."] },
      { path: "scripts/eval_reasoning.py", role: "Raw vs redacted vs tokens, with a real local model.", eli5: "Asking a real model the same questions three ways.", why: ["Five task types that need reasoning about the hidden values, scored automatically. Echo tasks are scored after restoration."] },
    ],
  },
];

export const threats: [string, string, string, string][] = [
  ["A user pastes an SSN or card into a prompt", "Raw PII sent to a third-party model", "Detect and tokenize every content string before forwarding", "`test_no_raw_pii_ever_reaches_the_model`"],
  ["PII in tool results or tool-call arguments", "Leak through the agent's tools", "The payload walker masks every string, including JSON in arguments", "`test_every_content_string_is_masked_structure_is_not`"],
  ["Masking crashes", "Raw request forwarded", "Fail closed: 400, nothing sent", "`test_fail_closed_and_auth`"],
  ["Token pasted into another tenant or conversation", "Using tokens to exfiltrate values", "Lookup requires the minting tenant and scope", "`test_another_tenant_cannot_unmask_our_tokens`"],
  ["Support agent sees full SSNs", "Over-exposure", "Role policies: last4 for support", "`test_roles_see_what_their_policy_allows`"],
  ["The model invents or recalls an SSN", "Raw PII shown to a user", "Output guard: [SSN REMOVED] for non-full roles", "`test_invented_pii_in_the_answer_is_removed`"],
  ["Token split across stream chunks", "Half-tokens or raw values leak", "Hold back possible tokens and digit runs", "`streaming_restore_equals_batch_restore_for_every_chunking`"],
  ["Stolen vault database", "All originals", "AES-GCM under per-tenant keys wrapped by a master key", "`test_no_raw_values_in_the_vault_file`"],
  ["Swapping ciphertexts between rows", "One token reveals another person's value", "AAD binds ciphertext to tenant, scope, token, kind", "`test_ciphertext_is_bound_to_its_row`"],
  ["Erasure request", "Data lingering in backups", "Crypto-shredding the tenant key", "`test_crypto_shredding_makes_tokens_unrecoverable`"],
  ["Someone edits or deletes audit rows", "Hidden access", "Triggers + HMAC chain + verify", "`test_editing_the_file_directly_is_detected`"],
  ["Someone rewrites the whole chain with the key", "A clean-looking fake log", "Anchors on write-once storage", "`test_anchors_catch_a_fully_rewritten_chain`"],
  ["The audit log itself leaks PII", "A new sensitive dataset", "Token ids and decisions only", "`test_audit_records_decisions_without_values_and_verifies`"],
];

export const techniques: [string, string, string, string, string][] = [
  ["Detection", "SSN look-alikes", "\\d{3}-\\d{2}-\\d{4}", "Validated ranges, same separator; bare digits only with context", "detect.py"],
  ["Detection", "Card look-alikes", "Any 16 digits", "Luhn + issuer range + length + grouping (precision 93%, recall 100%)", "detect.py"],
  ["Detection", "Digits inside identifiers", "\\b boundaries", "Boundaries exclude letters and dashes", "detect.py"],
  ["Detection", "Card followed by more digits", "Reject the candidate", "Retry whole-group prefixes", "detect.py"],
  ["Detection", "Overlap checks", "Compare with every earlier finding", "Position bytearray: 0.6 → 2.2 MB/s", "detect.py"],
  ["Tokens", "Preserving identity", "Random tokens or [REDACTED]", "HMAC → UUIDv8, same value same token per scope", "vault.py"],
  ["Tokens", "Preserving type", "Bare IDs", "Typed tokens [[CARD_VISA:…]]", "masking.py"],
  ["Tokens", "Formatting variants", "Hash the raw text", "Normalize to digits first", "vault.py"],
  ["Crypto", "Key management", "One static key in a config file", "Envelope encryption + HKDF purpose separation", "vault.py"],
  ["Crypto", "Row swapping", "Encrypt values only", "AES-GCM with AAD = tenant|scope|token|kind", "vault.py"],
  ["Crypto", "Erasure", "Find and delete every copy", "Crypto-shredding", "vault.py"],
  ["Payloads", "Where PII hides", "Only the last user message", "Every string: system, tools results, tool-call arguments", "masking.py"],
  ["Payloads", "Breaking the protocol", "Mask everything", "Skip structural keys and tool schemas", "masking.py"],
  ["Restore", "Models mangle tokens", "Exact string match", "Match on the UUID; tolerate brackets, case, spacing", "masking.py"],
  ["Restore", "Who sees what", "Everyone gets the original", "Per-role full / last4 / token", "masking.py, config.py"],
  ["Restore", "Streaming", "Restore each delta independently", "Hold back possible tokens: 5,000/5,000 chunkings correct", "masking.py"],
  ["Restore", "Model-produced PII", "Trust the model", "Output guard on text between tokens", "masking.py"],
  ["Operations", "Failure handling", "Forward on error", "Fail closed", "proxy.py"],
  ["Operations", "Credentials", "Pass the client key through", "Proxy holds the upstream key", "proxy.py"],
  ["Audit", "Immutability", "\"Our logs are immutable\"", "Append-only triggers + HMAC chain + anchors, with verify", "audit.py"],
  ["Audit", "Audit as a leak", "Log the request", "Token ids and decisions only", "proxy.py, audit.py"],
  ["Proof", "Does it break reasoning?", "Assume tokens are fine", "Measure raw vs redacted vs tokens with a real model", "eval_reasoning.py"],
];

export const lessons: [string, string, string][] = [
  ["The detector found an SSN inside our own token", "The leak test flagged a request that contained only tokens: the bare-SSN rule matched nine digits inside a UUID (`…-ac555710035a`) because the word \"ssn\" was nearby.", "Detection boundaries now exclude letters as well as digits. A proxy must never mistake its own output for PII."],
  ["Streamed answers had a stray \"[\"", "Streaming restored values but left `[123-45-6789`: when `[[` arrived split across chunks, the restorer held only the last bracket and released the first.", "Hold back the whole run of brackets. A test now restores over 300 random chunkings and one character at a time."],
  ["A raw card could slip through in pieces", "If the model wrote a raw card as `4111 ` + `1111 ` + …, each piece looked harmless to the output guard.", "The restorer also holds back trailing digit groups, so the guard always sees a number whole."],
  ["A card followed by a ZIP code was missed", "`4111 1111 1111 1111 1234` was read as one 20-digit candidate, failed the checks, and the card inside went undetected.", "Retry shorter prefixes made of whole groups. Misses are worse than over-masking."],
  ["Detection was quadratic", "The benchmark measured 0.6 MB/s: each new match was compared with every earlier one.", "A position mask makes overlap checks O(1): 2.2 MB/s."],
  ["IBANs looked like Visa cards", "5 of 5,000 snippets were false positives where an IBAN's digit groups happened to form a Luhn-valid number starting with 4.", "Skip candidates right after a country code + two check digits (`DE89 `)."],
  ["Some false positives can't be fixed", "Every remaining false positive (204 in 5,000) is an invoice number that is 16 digits, starts with 4 and passes Luhn: indistinguishable from a Visa.", "Accept it and say so: over-masking costs a little answer quality, a miss costs a compliance incident. Precision 93%, recall 100%."],
  ["A real model dropped the brackets", "Through the proxy, qwen3:4b answered with `SSN:<uuid>` instead of `[[SSN:<uuid>]]`. The UUID was restored but a stray `SSN:` tag stayed in front of it. In the same streamed run the card's token came back unrecognised, most likely mis-copied by the model, and was left as a token.", "Restoration now also consumes an unbracketed tag, and the stream holds back a trailing tag until its UUID is complete. An unknown token is never \"fixed\" by guessing: leaving it masked is the safe failure. Repeat runs restored both tokens."],
  ["Half a UUID escaped the stream", "Fuzzing with random keys found that a UUID ending in digits (`…c844`) followed by a space was cut in two: the rule that holds back raw card digits matched its last digits and released the rest.", "Give that rule the detector's boundary (no letters before the digits). 0 failures in 2,000 random keys × random chunkings, and the unit test now loops 200 keys."],
  ["The model always thinks, whatever you ask", "qwen3:4b produced ~2,000 reasoning tokens per answer (about 25 s) with `/no_think`, `think: false` and `reasoning_effort: none` alike.", "Run the evaluation in the background and parse the answer after `</think>`. Budget real time for real evaluations."],
];

export const reviewQA: [string, string][] = [
  ["Does any SSN or card number reach the model provider?", "No. Every content string, including tool results and arguments, is tokenized first, and a failure to mask blocks the request. The test suite replays every PII-bearing sample and inspects what the model received: zero raw values."],
  ["How do you know detection doesn't miss anything?", "Recall is 100% on 5,000 labeled snippets including many formats. We'd still recommend sampling production traffic with your team; the corpus generator makes it easy to add your formats."],
  ["What if the model needs to know two payments used the same card?", "Tokens are deterministic: the same card is the same token. We measured reasoning with a real model; see the results table."],
  ["Who can see the real values afterwards?", "A per-role policy: full, last four, or token only. Every reveal is audited with the caller, the tokens and the mode."],
  ["Where are the originals stored?", "In the proxy's vault, encrypted with AES-256-GCM under a per-tenant key wrapped by a master key from your KMS. Values are bound to their row and scope."],
  ["How do you delete a customer's data?", "Crypto-shredding: destroy the tenant key and every original, including backups, becomes unrecoverable. The deletion itself is audited."],
  ["Can the audit log be altered?", "Rows can't be updated or deleted through the database, every entry is HMAC-chained to the previous one, and anchors on write-once storage catch a rewritten chain. Verification points at the exact broken entry."],
  ["What does it cost?", "About 3 ms per request including two audit writes, and tokens are 2–4× longer than the values they replace."],
  ["Does it work with our provider?", "Any OpenAI-compatible API (OpenAI, Azure OpenAI, vLLM, Ollama, llama.cpp) and the Anthropic Messages API, streaming or not. The app changes only its base URL."],
];
