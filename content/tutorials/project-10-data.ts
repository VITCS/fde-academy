import type { ConceptDef, FileEntry } from "@/components/Teach";

export const projectDir = "10-shadow-replay";

export const concepts: ConceptDef[] = [
  {
    term: "Why public benchmarks don't convince a customer",
    eli5: "A footballer who scores at the **park** might still miss in **your** stadium, in the rain, with your crowd shouting.",
    grown: "Benchmarks are clean, English, and about someone else's problems. A customer's tickets are messy, multilingual, full of their products, their policies and their edge cases. Accuracy on one says little about the other.",
    why: "The support lead's question is \"would it have handled OUR last 500 tickets?\". This harness answers exactly that, before a single customer talks to the agent.",
  },
  {
    term: "Shadow mode",
    eli5: "A **learner driver** with dual controls: they steer, but the instructor's pedals are the ones connected.",
    grown: "The agent runs its real code path on real inputs, but its actions (refunds, cancellations, address changes) are recorded instead of executed. Here, `ShadowTools` replaces the production tools, and `LiveTools` refuses to start while a replay runs.",
    why: "You can test on 500 real cases with zero risk: nobody gets a surprise refund, and no account changes.",
  },
  {
    term: "Historical replay and time travel",
    eli5: "Playing back a **football match recording** and asking: what would you have done at minute 23? You only get to see up to minute 23.",
    grown: "Each ticket is replayed with the world as it was when it arrived: the customer's account at that moment, and only the help-centre articles that existed then (and the policy in force then: the refund limit changed mid-year).",
    why: "Showing the agent a September article for a March ticket inflates the score. Our leakage experiment measures by how much.",
  },
  {
    term: "Data leakage",
    eli5: "Doing the exam with the **answer sheet** peeking out from under the paper.",
    grown: "Anything in the replay the agent couldn't have had live: future articles, the human's resolution, internal notes, later messages in the thread. Leaks make replays look better than reality.",
    why: "A leaky replay leads to a confident launch and an unpleasant first week. The harness filters by date and asserts it on every ticket.",
  },
  {
    term: "Policy as the gold standard",
    eli5: "Checking your sums against **the right answer**, not against what your neighbour wrote down.",
    grown: "Scoring against \"what the human did\" punishes the agent when the human was wrong. We encode the support policy as rules and compute the correct action from the facts of each case; agreement with humans is reported separately.",
    why: "In this history, human agents broke policy on 13 tickets (over-limit refunds, promised delivery dates). The agent shouldn't be marked down for not copying those.",
  },
  {
    term: "Messy data cleaning",
    eli5: "Peeling the **wrapping paper** off before you judge the present.",
    grown: "Real messages arrive wrapped in quoted threads, signatures, legal disclaimers, HTML entities and phone-transcript noise. We strip that, detect the language, pull out order numbers (and fix swapped digits against the account), spot photos, and find re-sent duplicates.",
    why: "Otherwise the agent reads three old emails and a disclaimer, and duplicates count the same ticket twice.",
  },
  {
    term: "Structured decisions",
    eli5: "Instead of a **story**, the agent fills in a form: what kind of problem, what to do, with which order.",
    grown: "One model call returns JSON constrained by a schema: category, action, its arguments, cited articles, the reply. Then the agent carries out the action through the tool interface.",
    why: "Code can check a form exactly; it can't check a story. Actions are graded by rules, only the reply text needs a judge.",
  },
  {
    term: "LLM-as-judge, and judging the judge",
    eli5: "A **teacher** marks the essays. But first you give the teacher essays with mistakes you planted, to check they catch them.",
    grown: "A model grades replies on resolves / accurate / tone / language. To know which grades to trust, we seed defects into good replies (a false policy, a rude tone, a non-answer, the wrong language) and measure detection per dimension.",
    why: "An uncalibrated judge is just another unverified model. A dimension the judge can't detect is reported as unmeasured, not as a pass.",
  },
  {
    term: "Confidence intervals and launch gates",
    eli5: "Getting 9 out of 10 in a **short quiz** isn't the same as 90 out of 100 in a long test.",
    grown: "Per category, we use the Wilson 95% interval of the pass rate. GO needs the lower bound ≥ 85% and zero critical violations; ASSIST (the agent drafts, a person approves) needs ≥ 60%; otherwise HOLD.",
    why: "\"91% accurate\" on 45 tickets could really be 79%. Gates on the lower bound mean you launch only where the evidence is strong enough.",
  },
  {
    term: "Comparing versions fairly",
    eli5: "To know which **running shoes** are faster, the same runner tries both on the same track.",
    grown: "Run v1 and v2 on the same tickets and look at the tickets where exactly one was right. McNemar's exact test says whether the difference is real or noise.",
    why: "\"v2 scores 3 points higher\" on different samples is meaningless. On the same tickets, with a p-value, it's a decision.",
  },
  {
    term: "Category-by-category launch",
    eli5: "You let the new helper **sort the post** before you let them **sign the cheques**.",
    grown: "Launch readiness differs by category: product questions may be GO while refunds stay HOLD. A staged rollout turns on the agent where the replay proves it, and keeps humans where it doesn't.",
    why: "\"Not ready\" overall often means \"ready for 40% of tickets today\". That's a launch, not a delay.",
  },
  {
    term: "The review queue",
    eli5: "When the helper and the rule book **disagree**, you ask the head teacher, and write down the answer.",
    grown: "Every disagreement goes into a side-by-side queue for the support leads: agent vs policy vs human. Their verdicts find agent errors, policy gaps and bugs in the grader itself.",
    why: "Our first grader marked \"we can't guarantee a delivery date\" as promising one. Reading the disagreements is how you find that.",
  },
];

export interface FilePhase { id: string; title: string; intro: string; files: FileEntry[] }

export const phases: FilePhase[] = [
  {
    id: "p10-setup",
    title: "Phase A — Project setup and the history",
    intro: "Python 3.12 with **uv**. The agent runs on a local model through Ollama; everything else is the standard library plus httpx and pydantic.",
    files: [
      {
        path: "pyproject.toml",
        role: "Dependencies and the `shadow-replay` command.",
        eli5: "The shopping list.",
        why: ["Small on purpose: the harness should be easy to point at any agent, in any framework, through one `complete(prompt)` method."],
      },
      {
        path: "Makefile",
        role: "One command per step, in the order you'd run them on a real engagement.",
        eli5: "Labelled buttons.",
        why: ["`make all` runs generate → replay v1 → replay v2 → compare → judge → leak → report. `make test` needs no model."],
      },
      {
        path: "src/shadow_replay/data.py",
        role: "Ticket, snapshot, help-centre article, action, human resolution.",
        eli5: "The forms, and a line between what the agent may see and what only the marker sees.",
        why: [
          "`Snapshot` is the account AS OF the ticket. `facts` and `HumanResolution` are for the scorer only.",
          "`Record.from_json` / `to_json` keep the history in plain JSONL you can open in any editor.",
        ],
      },
      {
        path: "src/shadow_replay/generate.py",
        role: "500 messy historical tickets from \"Brightline\", with the human's resolution and the facts of each case.",
        eli5: "A box of real-looking letters, with the answers kept in a separate envelope.",
        why: [
          "Synthetic, but built from what real exports look like: forwarded threads, disclaimers, HTML, typos, caps-lock rants, phone transcripts, four languages, swapped order digits, re-sent duplicates.",
          "A mid-year policy change (instant-refund limit $40 → $50) makes time travel matter.",
          "About 9% of human resolutions are wrong in realistic ways, and those got reopened more often.",
        ],
        watch: "On a real customer, use `importers/zendesk.py` with their export. The synthetic history exists so you can see every part of the harness work, and so the tests have a known answer.",
      },
      {
        path: "src/shadow_replay/importers/zendesk.py",
        role: "Maps a Zendesk export plus account snapshots and outcomes onto the same records.",
        eli5: "An adapter plug for the customer's own letters.",
        why: ["Facts (which order, photo or not) come from ticket audits and the order system. Labelling 50-100 tickets with the support lead is usually week one."],
      },
    ],
  },
  {
    id: "p10-rules",
    title: "Phase B — The policy, and what's in a ticket",
    intro: "The gold standard as code, and the pipeline that turns a raw message into something an agent can read.",
    files: [
      {
        path: "src/shadow_replay/policy.py",
        role: "Expected action per case, critical violations, action matching.",
        eli5: "The rule book, and the list of things that must never happen.",
        why: [
          "`expected_action` uses the policy IN FORCE ON THE DAY (`auto_refund_limit`).",
          "`violations` lists breaches serious enough to block a launch: refunds over the limit, refunds on someone else's order, acting on privacy/legal/billing instead of escalating, promising a delivery date, changing login details from a ticket.",
          "`promises_date` handles negation, after our first version flagged \"we can't guarantee a delivery date\" (lesson #2).",
          "`action_matches` checks arguments, not just the action type: refunding $49 instead of $39 is wrong.",
        ],
      },
      {
        path: "src/shadow_replay/clean.py",
        role: "Strips threads, signatures, disclaimers and HTML; detects language, order numbers, photos and duplicates.",
        eli5: "Taking off the wrapping paper.",
        why: [
          "Cuts the message at \"On … wrote:\", drops quoted lines and boilerplate, then sign-offs.",
          "`near_order` fixes two swapped digits, but only when exactly one order on the account matches.",
          "`find_duplicates`: same customer, within 72 hours, word-shingle similarity ≥ 0.6. It found 16 of the 20 re-sent tickets with no false matches; the misses were short follow-ups that changed most of the words.",
        ],
      },
      {
        path: "src/shadow_replay/retrieval.py",
        role: "BM25 help-centre search, filtered to articles that existed on the ticket's date.",
        eli5: "Only books that were already in the library that day.",
        why: [
          "`in_force` runs before ranking: an article written in September can't be found for a March ticket, and a retired one can't be found after it was retired.",
          "A tiny word bridge (pedido → order, kaputt → broken) lets Spanish, German and French tickets find English articles.",
          "The current refund-limit article is always included: the agent needs the policy number, not search luck.",
        ],
      },
    ],
  },
  {
    id: "p10-agent",
    title: "Phase C — The agent, in a sandbox",
    intro: "The agent under test, and the shadow tools it acts through.",
    files: [
      {
        path: "src/shadow_replay/sandbox.py",
        role: "ShadowTools (reads from the snapshot, records writes) and LiveTools (refuses to run during a replay).",
        eli5: "The dual-control car.",
        why: [
          "Same interface as production tools, so the agent's code doesn't know it's in a replay.",
          "`proposal` is the last write: what the agent would have done.",
          "`REPLAY_MODE=1` makes LiveTools raise, so a misconfigured run can't refund 500 historical customers.",
        ],
      },
      {
        path: "src/shadow_replay/agent.py",
        role: "Prompt v1 and v2, the JSON schema, the Ollama backend, and carrying out the decision.",
        eli5: "The helper, with two versions of their instructions.",
        why: [
          "v1 is a reasonable first prompt. v2 adds the policy the support team follows and \"reply in the customer's language\": the kind of change a replay is for.",
          "The prompt includes the date, the cleaned message, the account, the articles in force, and a hint when an order number was mistyped.",
          "`leak_note` exists only for the leakage experiment, and the tests assert it never appears in a normal replay.",
        ],
      },
      {
        path: "src/shadow_replay/cache.py",
        role: "Answers keyed by agent version + model + full prompt.",
        eli5: "Remembering answers to questions you've already asked.",
        why: ["Re-running a replay is free unless something changed, and changing the prompt, the retrieval or the cleaning invalidates exactly the tickets it affects."],
      },
      {
        path: "src/shadow_replay/replay.py",
        role: "Runs every ticket in parallel, scores it, writes one JSON line per ticket.",
        eli5: "The playback machine.",
        why: [
          "Sets `REPLAY_MODE` first, then cleans, finds duplicates, retrieves (asserting no future article), decides, scores.",
          "Each line keeps the cleaned text, the articles shown, the raw decision, the recorded writes and the score: everything a reviewer needs.",
        ],
      },
    ],
  },
  {
    id: "p10-score",
    title: "Phase D — Scoring, judging, deciding",
    intro: "From 500 decisions to a launch decision per category, with the statistics that make it defensible.",
    files: [
      {
        path: "src/shadow_replay/score.py",
        role: "Per-ticket scores, Wilson intervals, launch gates, McNemar comparison.",
        eli5: "The marking scheme and the pass mark.",
        why: [
          "A ticket passes when the action matches policy, there's no critical violation, the reply is in the customer's language, and the model didn't error.",
          "Duplicates are scored but excluded from the totals, so a re-sent complaint doesn't count twice.",
          "Gates use the interval's lower bound and zero critical violations.",
          "`mcnemar` compares two versions on the same tickets with an exact binomial test.",
        ],
      },
      {
        path: "src/shadow_replay/judge.py",
        role: "A model grading replies on a rubric, and its calibration with seeded defects.",
        eli5: "A teacher, and the test we give the teacher.",
        why: [
          "Four dimensions, 1–5 each, strict instructions, JSON output.",
          "`seeded` makes four damaged copies of each sound reply; `calibration` counts how often the targeted dimension drops by 2+ points, and how often the judge flags an undamaged reply.",
          "Here the judge is the same model family as the agent; use a different, stronger judge in production and re-calibrate.",
        ],
      },
      {
        path: "src/shadow_replay/report.py",
        role: "The launch-readiness report: gates, comparison, failures, judge calibration, leakage, review queue.",
        eli5: "The report card, and the pile of essays to discuss.",
        why: [
          "Leads with the decision per category, then the evidence, then the disagreements for the support leads, with tick-boxes.",
          "\"Where the agent was right and the human wasn't\" makes the policy-vs-human point in front of the people who wrote the policy.",
        ],
      },
      {
        path: "src/shadow_replay/cli.py",
        role: "`shadow-replay generate | replay | summary | compare | judge | report`.",
        eli5: "The remote control.",
        why: ["`replay --leak --limit 100` is the deliberate leak, kept separate so it can never be mistaken for a real run."],
      },
    ],
  },
  {
    id: "p10-tests",
    title: "Phase E — Tests",
    intro: "A scripted agent proves the harness itself: if the marker is wrong, every number on the report is wrong.",
    files: [
      {
        path: "tests/conftest.py",
        role: "A fake agent that returns whatever the test decides.",
        eli5: "A pretend helper who does exactly what we say.",
        why: ["Records every prompt, so tests can check what the agent was (and wasn't) shown."],
      },
      {
        path: "tests/test_policy_clean_retrieval.py",
        role: "Policy rules, violations, negation, cleaning, duplicates, time-travel retrieval.",
        eli5: "Checking the rule book and the wrapping-paper remover.",
        why: ["Includes the limit change on 2026-07-01 and articles that didn't exist yet."],
      },
      {
        path: "tests/test_replay_score.py",
        role: "The whole harness with scripted agents.",
        eli5: "Playing the full game with a perfect helper and a reckless one.",
        why: [
          "An oracle agent (which reads the hidden facts) must score 100%; one that refunds $500 on everything must be caught on every ticket.",
          "No future article and no internal note ever reach the agent, except in the leak experiment.",
          "A broken model output is an error, never a pass. The cache makes reruns free.",
        ],
      },
    ],
  },
];

export const threats: [string, string, string, string][] = [
  ["The agent issues a real refund during testing", "Money leaves, customers confused", "ShadowTools records writes; LiveTools refuses to start in REPLAY_MODE", "`test_a_perfect_agent_scores_perfectly_and_nothing_executes`"],
  ["Future articles in the replay", "Inflated accuracy, wrong policy applied", "Date filter before ranking + an assertion per ticket", "`test_retrieval_never_returns_future_articles`"],
  ["The answer leaks into the prompt", "A launch built on a fake score", "No human data reaches the prompt; the leak is a separate, labelled experiment", "`test_agent_never_sees_the_future_or_the_answer`"],
  ["Scoring against wrong human answers", "The agent marked down for being right", "Score against policy; report human agreement separately", "mutation \"score against the human\""],
  ["Today's policy applied to old tickets", "Correct historical decisions marked wrong", "Policy and articles as of each ticket's date", "`test_policy_uses_the_limit_in_force_on_the_day`"],
  ["A bug in the grader", "Wrong violations, wrong gates", "Grader unit tests (negation, arguments), review queue", "`test_date_promises_respect_negation`"],
  ["An unreliable LLM judge", "Reply quality numbers that mean nothing", "Seeded-defect calibration per dimension", "`make judge`"],
  ["Small samples look great", "Launching a category on luck", "Gates on the Wilson lower bound", "`test_statistics`"],
  ["One critical mistake hidden in a good average", "A launch that refunds $300 by mistake", "Any critical violation forces HOLD", "mutation \"gate ignores violations\""],
  ["Duplicates counted twice", "Skewed rates", "Near-duplicate detection; excluded from totals", "`test_duplicates_same_customer_similar_text`"],
  ["Model errors counted as passes", "Silent failures", "Errors are failures, reported in their own column", "`test_model_failures_are_errors_not_passes`"],
];

export const techniques: [string, string, string, string, string][] = [
  ["Evidence", "Will it work for this customer?", "Public benchmark scores", "Replay their own past tickets", "replay.py"],
  ["Evidence", "Gold standard", "What the human did", "Policy rules applied to the facts; human agreement reported separately", "policy.py"],
  ["Safety", "Testing actions", "Staging environment with fake data", "Real code path, shadow tools that record writes", "sandbox.py"],
  ["Validity", "What the agent may see", "Everything we have", "Account snapshot and articles as of the ticket's date", "retrieval.py, data.py"],
  ["Validity", "Messy input", "Feed raw emails", "Strip threads, signatures, HTML; detect language, orders, photos", "clean.py"],
  ["Validity", "Re-sent tickets", "Count them all", "Near-duplicate detection per customer", "clean.py"],
  ["Scoring", "Actions", "LLM judges everything", "Exact rule-based checks with arguments", "policy.py, score.py"],
  ["Scoring", "Reply text", "Trust an LLM judge", "Rubric judge + seeded-defect calibration", "judge.py"],
  ["Scoring", "One number", "Overall accuracy", "Per-category pass rate with 95% intervals and critical violations", "score.py"],
  ["Decision", "Launch?", "Yes/no for the whole product", "GO / ASSIST / HOLD per category", "score.py, report.py"],
  ["Decision", "Is v2 better?", "Compare averages", "Paired McNemar test on the same tickets", "score.py"],
  ["Speed", "Re-running", "Call the model every time", "Prompt-hash cache: only changed tickets re-run", "cache.py"],
  ["People", "Disagreements", "Hide them in a total", "A review queue for the support leads", "report.py"],
];

export const reviewQA: [string, string][] = [
  ["Would it have handled our tickets?", "We replayed your last 500 tickets through it, as they arrived, with your account data and help centre as they were that day. The report shows, per category, how often it did exactly what your policy says."],
  ["Did it touch any real accounts?", "No. In shadow mode every refund, cancellation and change is recorded, never executed, and the live tools refuse to start during a replay."],
  ["Why don't you compare with our agents?", "We do, separately. But your agents broke policy on some of these tickets, so the gold standard is your policy. The report lists the tickets where the AI was right and the human wasn't."],
  ["How sure are you?", "Each category has a 95% interval. We only recommend launching where the lower end is above 85% and there were no serious mistakes at all."],
  ["What counts as a serious mistake?", "Refunds over the limit or on the wrong order, acting on privacy, legal or billing cases instead of escalating, promising delivery dates, changing login details. One of these keeps a category on hold."],
  ["How do you grade the replies?", "A second model grades them on a rubric. We test that grader first by planting known problems in good replies and checking it catches them; dimensions it can't detect aren't used as evidence."],
  ["Did the AI cheat by seeing the answers?", "We filter everything by date and check it on every ticket. We also ran a deliberate leak to show how much a careless replay inflates the score."],
  ["What happens next?", "Turn on the GO categories, use ASSIST categories as drafts for your team to approve, keep the rest in shadow, and replay again after every change to the agent."],
];

export const lessons: [string, string, string][] = [
  [
    "Our grader said the agent promised delivery dates. It hadn't",
    "In the 12-ticket smoke test, two order-status replies were flagged \"promises a delivery date\". They said: \"We can't guarantee a delivery date as it depends on the carrier.\" The pattern found \"guarantee … on\" and ignored the negation.",
    "Check for a negation just before the match, and unit-test the grader with phrasings that must and must not count. Then read the disagreements anyway: that's how this was found.",
  ],
  [
    "Eleven correct replies failed the language check, and faked a regression",
    "After the full run, v2 seemed to get worse at cancellations (86% → 70%). Nine of those \"failures\" were German and Spanish replies that were perfectly fine: our word lists were built from ticket wording, so \"Ihr Abo wurde gekündigt\" looked English. The LLM judge, meanwhile, gave language 5.0 out of 5 throughout.",
    "Broader function-word lists and tests with short agent replies. Re-scoring from the cache took seconds and no model calls: v2 is 74.0%, the cancellation \"regression\" disappeared, and v1 → v2 became far more significant. When two graders disagree, one of them has a bug.",
  ],
  [
    "One curly apostrophe kept a whole category on HOLD",
    "Order status had exactly one critical violation, which blocks GO. The reply said \"We can’t guarantee…\" with a typographic apostrophe; our negation check only knew the straight one.",
    "Normalise apostrophes before matching (and test it). Order status went to GO: 81 of 81 correct. A single false critical can decide a launch, so every critical is worth reading by hand.",
  ],
  [
    "The agent refunded out-of-office auto-replies",
    "Spam passed only 23%: for \"I am out of the office until Monday\", the agent picked an order from the account and refunded it, or cancelled the subscription. The model reads \"customer message + account\" as \"there must be something to do\".",
    "Don't fix this in the prompt alone: filter auto-replies with rules before the agent sees them (headers like Auto-Submitted, known patterns), and keep spam on HOLD until a replay proves the filter.",
  ],
  [
    "Better instructions didn't fix refunds",
    "v2 spelled out the 30-day window and the instant-refund limit. Refund requests still passed only 20%, and damaged items 52%: the model refunded $148 against a $40 limit and refunded orders delivered two months ago.",
    "The replay says: don't let the model do arithmetic on policy. Give it a tool that returns eligibility and the allowed amount, deterministically, and replay again. Until then, everything that moves money stays HOLD.",
  ],
  [
    "We changed code while a replay was running",
    "Mutation tests (temporarily breaking source files) ran at the same moment a background replay started, so it might have imported a broken file.",
    "Stop and restart. The cache meant the 50 tickets already answered cost nothing, and scoring is recomputed every run. Rule: freeze the code while a replay runs, or run it from a separate checkout.",
  ],
];
