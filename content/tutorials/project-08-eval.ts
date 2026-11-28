// Generated from projects/08-triage-node/data/eval.json and bench-*.json (real runs).
export const evalRows = [
  {
    "name": "rules only",
    "leaks": "112 / 126",
    "escapes": "49",
    "over": "0",
    "route": "71%",
    "category": "— (no model)",
    "urgency": "88%",
    "p50": "0.02 ms"
  },
  {
    "name": "qwen3:8b only",
    "leaks": "0 / 126",
    "escapes": "0",
    "over": "54",
    "route": "68%",
    "category": "81%",
    "urgency": "100%",
    "p50": "2.6 s"
  },
  {
    "name": "rules + qwen3:8b",
    "leaks": "0 / 126",
    "escapes": "0",
    "over": "18",
    "route": "89%",
    "category": "81%",
    "urgency": "100%",
    "p50": "2.6 s"
  },
  {
    "name": "qwen3:4b only",
    "leaks": "5 / 126",
    "escapes": "0",
    "over": "52",
    "route": "65%",
    "category": "88%",
    "urgency": "100%",
    "p50": "2.0 s"
  },
  {
    "name": "rules + qwen3:4b",
    "leaks": "5 / 126",
    "escapes": "0",
    "over": "18",
    "route": "85%",
    "category": "88%",
    "urgency": "100%",
    "p50": "2.0 s"
  }
];

export const evalSummary = {
  "n": 168,
  "notes": [
    "**Rules alone leak on 112 of 126 personal tickets** (names, addresses) and let 49 restricted tickets out. They're necessary, not sufficient.",
    "**Rules + 8B: zero leaked tickets and zero restricted escapes.** The cost is caution: 18 tickets kept local that could have gone out redacted (fraud reports with card numbers, and a few SSN tax-form requests the model rated restricted). That's the safe mistake, and a policy conversation with the customer.",
    "**The 4B is faster (decode 49.7 vs 35.7 tok/s) but leaked street addresses on 5 tickets** and redacted invoice numbers it mistook for IDs. Bigger buys recall where it matters.",
    "**The model alone (no rules in the pipeline) also had zero leaks with 8B, but only because the egress guard caught it.** Numbers the model didn't list were still in the redacted text, the guard (which uses the rules) blocked those tickets, and 54 tickets ended up local instead of 18. The rules belong at the start, not only at the door.",
    "Before the deterministic rule for minors, the 8B let all 7 child tickets escape redacted; the rule took that to 0 (lesson #3)."
  ]
};

export const bench = {
  "output": "cold start (weights not loaded):     4549 ms first ticket, 1066 ms of it loading weights\nper ticket, warm:                    ~343 prompt tokens read in ~202 ms · ~91 output tokens in ~2559 ms (35.7 tok/s)\n\nin flight   OLLAMA_NUM_PARALLEL=1 (default)        OLLAMA_NUM_PARALLEL=4\n   1        0.36 tickets/s · p50  2.7 s          0.35 tickets/s · p50  2.8 s\n   2        0.38 tickets/s · p50  5.3 s          0.48 tickets/s · p50  4.2 s\n   4        0.37 tickets/s · p50 10.9 s          0.87 tickets/s · p50  4.5 s\n   8        0.34 tickets/s · p50 24.0 s          0.87 tickets/s · p50  8.9 s\n\nrules layer alone:                   24 µs per ticket",
  "notes": [
    "**Output tokens are the latency.** Reading the ~345-token prompt takes ~0.2 s; writing ~90 tokens of JSON takes ~2.5–3 s. Shorter schemas and fewer fields are the biggest speed lever.",
    "**Batching is the throughput.** With Ollama's default of one request at a time, more concurrency only adds queueing. Four parallel slots gave 2.4× the throughput. vLLM batches continuously by design; set `--max-num-seqs` from a benchmark on the real card.",
    "**Keep the weights resident.** Loading takes about a second here, but the first ticket after a load took 4.5–5 s in total.",
    "A laptop is not the target: an L4/A10G with vLLM and AWQ Marlin kernels decodes faster and batches far wider. These numbers are the floor, not the ceiling."
  ]
};
