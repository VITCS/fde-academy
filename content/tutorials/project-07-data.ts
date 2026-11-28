import type { ConceptDef, FileEntry } from "@/components/Teach";

export const projectDir = "07-approval-gate";

export const concepts: ConceptDef[] = [
  {
    term: "Human in the loop",
    eli5: "A robot can **fill the shopping cart**, but a grown-up has to **press \"Pay\"**.",
    grown: "For actions that are expensive, irreversible or legally binding, the agent proposes and a named person with the authority decides. The agent's job ends at a well-formed request; execution starts only after a recorded approval.",
    why: "Companies are liable for what their agents do. \"The AI did it\" isn't a defence; \"Grace approved it at 10:42, here's the record\" is.",
  },
  {
    term: "Durable execution",
    eli5: "A video game with **autosave after every move**. If the power goes out, you load the save and carry on from exactly that spot, not from the start.",
    grown: "Temporal records every step a workflow takes (activity results, timers, signals) in an event history on the server. If the process running the workflow dies, another worker replays that history through the same code and resumes at the same line, with the same local variables.",
    why: "An approval can take three days. No process lives that long reliably. Durable execution lets you write `wait for approval` as one line of code anyway.",
  },
  {
    term: "Workflow vs activity",
    eli5: "The **workflow** is the recipe card. **Activities** are the actual cooking: chopping, frying, things that can burn.",
    grown: "Workflow code decides what happens next and must be deterministic. Activities do anything with side effects (HTTP calls, Slack, databases) and can fail; Temporal retries them with backoff and stores their results.",
    why: "Splitting them is what makes replay possible: on replay, activity results come from history instead of being run again.",
  },
  {
    term: "Determinism and replay",
    eli5: "If you follow the same recipe with the same ingredients, you get the same cake. **Replay** is re-reading the recipe to find out where you were.",
    grown: "During replay the workflow code must make the same decisions in the same order. So: time from `workflow.now()`, never `datetime.now()`; waiting with workflow timers; no random numbers, no I/O, no reading a config file inside the workflow.",
    why: "Break determinism and a recovering worker takes a different path than the original, which Temporal detects and stops (a non-determinism error). The `Replayer` test catches this before production does.",
  },
  {
    term: "Signals and queries",
    eli5: "A **signal** is a note pushed under the door: it's kept even if nobody's home. A **query** is knocking to ask \"how's it going?\": someone has to be home to answer.",
    grown: "A signal is a message to a running workflow, written into its history by the server immediately. A query is a read-only call answered by a worker from the workflow's memory.",
    why: "Slack clicks are signals, so they're safe even when every worker is down (measured: accepted in 8 ms with zero workers). Status checks are queries, so the gateway falls back gracefully when no worker can answer.",
  },
  {
    term: "Timers that last for days",
    eli5: "An **alarm clock** that keeps ticking even when your phone is switched off.",
    grown: "`workflow.wait_condition(..., timeout=48h)` creates a durable timer on the server. While it waits, no worker holds any memory or thread for this workflow.",
    why: "Reminders after 4 hours and auto-rejection after 48 hours are just lines in the workflow, not a cron job scanning a database.",
  },
  {
    term: "Idempotency key",
    eli5: "A **raffle ticket number**. If you hand in the same ticket twice, you still only get one prize.",
    grown: "The caller sends a unique key with a request. The server does the work the first time it sees the key and stores the response; later requests with the same key get the stored response.",
    why: "Activities are retried \"at least once\". The key `po-{workflow id}` turns that into exactly one purchase order, even when the worker dies after the order was saved.",
  },
  {
    term: "Fail safe (default deny)",
    eli5: "If the grown-up never answers, the answer is **no**, not yes.",
    grown: "Every path that isn't an explicit, valid approval ends without executing: rejection, expiry, a policy failure, a non-retryable error from the procurement system.",
    why: "Auditors check the default. \"If nobody responds within 48 hours the order is cancelled and the agent is told\" is what they want to read.",
  },
  {
    term: "Four eyes and segregation of duties",
    eli5: "For a really big purchase, **two different grown-ups** must agree, and you can't be one of them if the toy is for you.",
    grown: "Above a threshold, two distinct approvers are required, at least one of them senior. The person the agent is acting for can't approve their own request, and nobody counts twice.",
    why: "These are standard internal controls (SOX, internal audit). Building them into the workflow means they're enforced, not just written in a policy PDF.",
  },
  {
    term: "Request signing (Slack)",
    eli5: "Slack puts a **wax seal** on every message it sends you. Only Slack has the seal stamp.",
    grown: "Slack signs each request with HMAC-SHA256 over `v0:{timestamp}:{raw body}` using your app's signing secret. You recompute it, compare in constant time, and reject anything older than 5 minutes.",
    why: "Without it, anyone who finds the URL can POST \"approve\" for any purchase order. The timestamp check stops a captured, valid click from being replayed later.",
  },
  {
    term: "What you approved is what executes",
    eli5: "You signed the form for **25 laptops**, so nobody can quietly change it to 250 after you signed.",
    grown: "The buttons carry a digest (SHA-256 of the canonical request). The workflow ignores a click whose digest doesn't match the request it holds.",
    why: "It binds a person's approval to one exact version of the request, which is the point of an approval record.",
  },
  {
    term: "Policy snapshot",
    eli5: "The rules are **photocopied at the start of the game**, so nobody can change them halfway through.",
    grown: "An activity loads approvers, limits and thresholds once; the result is stored in history. A change to the directory affects new requests, not ones already waiting.",
    why: "It keeps the workflow deterministic (no file reads in workflow code) and gives auditors the exact policy version each decision used.",
  },
];

export interface FilePhase { id: string; title: string; intro: string; files: FileEntry[] }

export const phases: FilePhase[] = [
  {
    id: "p7-setup",
    title: "Phase A — Project setup",
    intro: "A Python 3.12 project managed by **uv**. The Temporal Python SDK runs workflows and workers; FastAPI serves the gateway and the two mock services; httpx makes the outgoing calls.",
    files: [
      {
        path: "pyproject.toml",
        role: "Dependencies and the `approval-gate` command.",
        eli5: "The shopping list.",
        why: [
          "**temporalio** is the official SDK. Its Rust core does the heavy lifting; the test server for time skipping is downloaded on first use.",
          "No Slack SDK: we need two Web API methods and request verification, about 30 lines. That keeps the security-critical part readable.",
          "`asyncio_default_fixture_loop_scope = \"session\"` lets every test share one Temporal test server (starting one takes about a second).",
        ],
      },
      {
        path: "Makefile",
        role: "One command per step.",
        eli5: "Labelled buttons.",
        why: [
          "`make test` and `make demo` need nothing running. `make crash` starts real processes and kills them.",
          "`make temporal` keeps state in `data/temporal.db`, so you can stop and start the server and watch workflows survive.",
        ],
      },
      {
        path: ".env.example",
        role: "Every setting.",
        eli5: "The settings form.",
        why: [
          "`SLACK_SIGNING_SECRET` verifies clicks; `SLACK_BOT_TOKEN` posts messages. Two different secrets for two directions.",
          "`PROCUREMENT_URL` must point at a system that honours `Idempotency-Key`. If yours doesn't, see \"Taking it to production\".",
        ],
      },
      {
        path: "config/directory.json",
        role: "Who may approve what, and the timing rules.",
        eli5: "The list of grown-ups and how much each one may say yes to.",
        why: [
          "Money is in integer cents: `limit_cents: 1000000` is USD 10,000. Never floats for money.",
          "Below USD 5,000: automatic. From USD 25,000: two approvers, one a director or CFO. Remind (and escalate to the CFO) after 4 hours, auto-reject after 48.",
          "In a company this comes from the HR system or an identity provider group, not a JSON file. The workflow doesn't care: it only sees the snapshot.",
        ],
      },
    ],
  },
  {
    id: "p7-core",
    title: "Phase B — The rules and the data",
    intro: "Pure Python with no Temporal in it: the data that flows through the workflow and the approval policy. Pure means it can run inside deterministic workflow code *and* in the gateway.",
    files: [
      {
        path: "src/approval_gate/models.py",
        role: "Dataclasses for requests, approvers, the policy snapshot, decisions and the outcome.",
        eli5: "The forms everyone fills in.",
        why: [
          "Temporal serializes these into the event history, which is also your permanent audit record. Keep them plain and explicit.",
          "`amount_cents` is computed from the line items, never sent separately, so the total can't disagree with the items.",
          "`digest()` hashes the canonical JSON (sorted keys). Any change in any field changes the digest, which is what the buttons carry.",
        ],
      },
      {
        path: "src/approval_gate/policy.py",
        role: "Thresholds, eligibility and \"is it approved yet?\".",
        eli5: "The rule book.",
        why: [
          "`eligibility()` returns a reason, not just True/False. Every ignored click is recorded with its reason, which is what an auditor reads.",
          "`satisfied()` checks *distinct* approvers and the senior requirement. Two finance people don't make a USD 50,000 approval.",
          "No clock, no I/O, no randomness. That's what makes it safe to call from workflow code.",
        ],
        watch: "Self-approval is checked against `on_behalf_of`, the employee the agent acts for. If your agents act for teams, check team membership too.",
      },
    ],
  },
  {
    id: "p7-slack",
    title: "Phase C — Slack: messages, buttons, signatures",
    intro: "What the approver sees and how we know a click really came from Slack.",
    files: [
      {
        path: "src/approval_gate/slack.py",
        role: "Request verification, Block Kit messages and a tiny Web API client.",
        eli5: "The wax seal checker, and the letter template.",
        why: [
          "`verify()` works on the **raw** body bytes. Parsing first and re-serialising would change the bytes and break the signature.",
          "`hmac.compare_digest` compares in constant time, so an attacker can't learn the signature byte by byte from response timings.",
          "The Approve button has a `confirm` dialog: one accidental tap shouldn't spend USD 50,000.",
          "The button `value` carries the workflow id and the request digest. Slack sends it back untouched on click.",
          "`final_blocks()` has no buttons. After a decision there's nothing left to click, although stale clients may still show old buttons (the workflow handles that too).",
        ],
      },
    ],
  },
  {
    id: "p7-workflow",
    title: "Phase D — The durable workflow",
    intro: "The heart of the project. Read `workflow.py` slowly: it looks like an ordinary async function, but every `await` on an activity or a timer is a checkpoint that survives crashes.",
    files: [
      {
        path: "src/approval_gate/activities.py",
        role: "Everything that touches the outside world.",
        eli5: "The hands: they post in Slack and place the order.",
        why: [
          "`load_policy` is an activity because reading a file is I/O. Its result lands in history, so replay uses the same policy.",
          "`create_purchase_order` sends `idempotency-key: po-{workflow id}`. Same key on every retry, on every worker.",
          "4xx answers (except 429) raise a **non-retryable** error: if procurement says the vendor is blocked, retrying forever won't change that. 5xx and timeouts are retried.",
          "Slack failures raise too, so Temporal retries them with backoff. A Slack outage delays the message; it doesn't lose the request.",
        ],
      },
      {
        path: "src/approval_gate/workflow.py",
        role: "The approval gate itself: post, wait, remind, decide, order.",
        eli5: "The recipe card, with autosave after every line.",
        why: [
          "`workflow.wait_condition(..., timeout=...)` is the \"wait for a human\" line. It wakes up when a click arrives or a timer fires; it can wait 48 hours and costs nothing meanwhile.",
          "The loop wakes on **every** click, valid or not, so partial approvals update the Slack message (\"waiting for 1 more (a director or CFO)\").",
          "On expiry it closes the message and returns `expired`. There is no path from a timeout to a purchase order.",
          "The `decide` signal repeats every check the gateway did and more (status, digest, eligibility). The workflow is the system of record; signals can come from anyone with access to Temporal.",
          "`decide` first waits until the policy is loaded: a fast click (or signal-with-start) can arrive before `run` has got that far.",
          "The `state` query answers from memory, without touching history or the outside world.",
        ],
        watch: "Never put `datetime.now()`, `random`, file reads or HTTP calls in this file. Use `workflow.now()` and activities. The Replayer test exists to catch slips.",
      },
      {
        path: "src/approval_gate/worker.py",
        role: "The process that runs workflow and activity code.",
        eli5: "The cook. You can hire more cooks, and if one goes home, another picks up the recipe card.",
        why: [
          "Workers hold no state of their own. That's why `kill -9` is safe: everything that matters is in Temporal's history.",
          "Run several for availability. They share the task queue; Temporal hands each task to one of them.",
          "`**worker_options` lets tests turn off workflow caching (see lesson #4).",
        ],
      },
    ],
  },
  {
    id: "p7-gateway",
    title: "Phase E — The gateway",
    intro: "The only thing reachable from outside. It authenticates, translates and hands off. It never decides.",
    files: [
      {
        path: "src/approval_gate/gateway.py",
        role: "Agent API (start, status) and the Slack interactivity endpoint.",
        eli5: "The front desk: checks your badge, takes your note, passes it on.",
        why: [
          "The agent's identity comes from its **token**, not the request body, so an agent can't claim to be another agent.",
          "The workflow id is the agent's `request_id` with `REJECT_DUPLICATE`: an agent retrying a timed-out call gets `duplicate: true`, not a second purchase. Reusing an id for a different request gets 409.",
          "The digest and agent go into the workflow **memo**, which `describe()` returns even when no worker is running.",
          "Status uses a query with a 3-second timeout and a clear fallback: \"no worker is online right now; the request is safe\".",
          "Slack interactions: verify the signature first, then parse, then send the signal. Slack expects an answer within 3 seconds; a signal takes milliseconds.",
          "A click on a finished workflow fails at the server; the person is told \"already closed, nothing was changed\".",
        ],
      },
      {
        path: "src/approval_gate/config.py",
        role: "Settings from environment variables.",
        eli5: "Where the knobs are.",
        why: ["Defaults point at the local mocks so everything runs without accounts. Every secret can be overridden by the environment or your secret manager."],
      },
    ],
  },
  {
    id: "p7-mocks",
    title: "Phase F — Mocks, CLI and the demo",
    intro: "Stand-ins for Slack and the procurement system that behave like the real ones where it matters: signatures, message updates, idempotency and failures.",
    files: [
      {
        path: "src/approval_gate/mock_slack.py",
        role: "Fake `chat.postMessage` / `chat.update`, plus `click()` that builds a signed interaction.",
        eli5: "A pretend Slack that also lets the test press buttons.",
        why: [
          "`click()` builds the same form-encoded `payload` Slack sends and signs it with the signing secret, so tests go through the real signature check.",
          "`interaction_body` can take a forged `value`, which is how the digest-mismatch test works.",
        ],
      },
      {
        path: "src/approval_gate/mock_procurement.py",
        role: "A fake ERP with idempotency keys and fault injection.",
        eli5: "A pretend shop that can be told to be grumpy.",
        why: [
          "`fail_next` returns 503s; `drop_after_commit` saves the order and then returns an error; `delay_after_commit_s` saves it and stalls so the crash test can kill the worker at the worst moment.",
          "The `/_faults` endpoint isn't part of any real API: it lets the crash test inject failures into a separate process.",
        ],
      },
      {
        path: "src/approval_gate/testing.py",
        role: "In-process wiring: route HTTP calls by host name to ASGI apps.",
        eli5: "Pretend telephone lines between pretend offices.",
        why: ["`HostRouter` sends `slack.mock` to the fake Slack and `erp.mock` to the fake ERP without opening ports, so tests and the demo run anywhere, in parallel."],
      },
      {
        path: "src/approval_gate/cli.py",
        role: "`approval-gate worker | gateway | mock-slack | mock-erp | demo`.",
        eli5: "The remote control.",
        why: [
          "`demo` starts an ephemeral Temporal dev server with the installed `temporal` CLI (no download), then tells the whole story with four clicks.",
          "It keeps a copy of the first Slack message, the way a person's open Slack tab would, to show that a late click on stale buttons is refused.",
        ],
      },
    ],
  },
  {
    id: "p7-tests",
    title: "Phase G — Tests and the real crash test",
    intro: "Two layers. Fast tests on Temporal's **time-skipping** test server, where 48 hours pass in 2 seconds. Then a script that starts real processes and kills them with `kill -9`.",
    files: [
      {
        path: "tests/conftest.py",
        role: "One shared time-skipping server; one isolated rig per test.",
        eli5: "A practice kitchen with a magic clock.",
        why: [
          "Each test gets its own task queue, so tests can't pick up each other's work.",
          "`result()` pushes the virtual clock forward in 2-hour steps until the workflow finishes. Reminders, expiry and retry backoff all fire instantly.",
          "Teardown terminates every workflow the test started: orphaned timers would stall time skipping in later tests (lesson #5).",
        ],
      },
      {
        path: "tests/test_policy_and_slack.py",
        role: "The pure parts: thresholds, eligibility, four eyes, digests, signatures.",
        eli5: "Checking the rule book on paper.",
        why: ["Signature tests cover the wrong secret, a tampered body, a replay after 5 minutes and missing or malformed headers."],
      },
      {
        path: "tests/test_workflow.py",
        role: "End to end through the gateway, with signed clicks.",
        eli5: "Playing the whole game, including the nasty moves.",
        why: [
          "`test_signal_is_kept_while_no_worker_runs` is the core promise in miniature: approve with no worker, start one, get the PO.",
          "`test_po_service_flaky_still_exactly_one_po`: two 503s, then \"saved but response lost\", and still exactly one order.",
          "`test_reminder_then_expiry_fails_safe` checks the reminder is threaded under the original message and mentions the CFO, and that history spans 48 hours of workflow time.",
          "`test_replay_is_deterministic` replays a real history through the current code with Temporal's `Replayer`.",
        ],
      },
      {
        path: "scripts/crash_test.py",
        role: "Real processes, real `kill -9`, Temporal state in a SQLite file.",
        eli5: "Pulling the plug on the actual machines, twice, and checking nothing got lost or doubled.",
        why: [
          "`start_new_session=True` + `killpg(SIGKILL)` kills each process group with no cleanup, like a power cut.",
          "Scenario A kills the Temporal **server** too and restarts it from the same database file. The waiting workflow, both approvals and the pending signal are all still there.",
          "Scenario B kills the worker after procurement saved the order but before the worker learned the PO number: the hardest case for exactly-once.",
        ],
      },
    ],
  },
];

export const threats: [string, string, string, string][] = [
  ["Agent acts without approval", "Unauthorised USD 50,000 spend", "The only path to `create_purchase_order` (above USD 5,000) is through `satisfied()`", "`test_two_approvals_create_exactly_one_po`"],
  ["Forged click (someone POSTs to the endpoint)", "Fake approvals", "HMAC signature over the raw body, constant-time compare", "`test_bad_signature_never_reaches_temporal`"],
  ["Replayed click captured earlier", "Approval reused", "5-minute timestamp window; workflow ignores clicks once closed", "`test_signature`, `test_bad_signature_…`"],
  ["Requester approves their own purchase", "Segregation of duties broken", "`on_behalf_of` can't approve", "`test_ineligible_clicks_are_recorded_but_do_not_count`"],
  ["Approver above their limit", "Authority exceeded", "Per-approver `limit_cents`", "same test"],
  ["One person clicks twice", "Four-eyes rule bypassed", "Distinct approvers only", "same test"],
  ["Approval of a different version of the request", "Approve 25 laptops, buy 250", "Button carries the request digest; mismatch ignored", "`test_digest_mismatch_is_ignored`"],
  ["Nobody responds", "Silent approval or stuck request", "Reminder + escalation at 4 h, auto-reject at 48 h", "`test_reminder_then_expiry_fails_safe`"],
  ["Worker crashes while waiting", "Lost request or lost approval", "Durable history; signals stored without a worker", "`test_signal_is_kept_while_no_worker_runs`, `make crash` A"],
  ["Temporal server crashes", "Everything in flight", "Persistent store (SQLite here; Postgres/Cassandra/Cloud in production)", "`make crash` A"],
  ["Retries after the order was saved", "Duplicate purchase orders", "Idempotency key `po-{workflow id}`", "`test_po_service_flaky_…`, `make crash` B"],
  ["Agent retries its submit call", "Two workflows, two purchases", "Workflow id = request id, `REJECT_DUPLICATE`, memo digest check", "`test_idempotent_submit`"],
  ["Agent claims another agent's identity", "Accountability broken", "Agent identity from the bearer token only", "`test_idempotent_submit` (401)"],
  ["Policy changed mid-request", "Rules applied inconsistently", "Policy snapshot stored in history", "by design; visible in `Outcome.policy_version`"],
  ["Workflow code changed unsafely", "Recovering workers take a different path", "Determinism rules + Replayer test", "`test_replay_is_deterministic`"],
];

export const techniques: [string, string, string, string, string][] = [
  ["Waiting", "Wait for a human for days", "A `pending_approvals` table plus a cron job polling it", "`workflow.wait_condition` with a durable timer: one line, no polling", "workflow.py"],
  ["Waiting", "Reminders and expiry", "Separate scheduler jobs that must agree with the database", "Timers in the same workflow; the wake-up time is computed from `workflow.now()`", "workflow.py"],
  ["Waiting", "No decision", "Request stays pending forever (or worse, defaults to yes)", "Auto-reject at 48 h, message closed, agent informed", "workflow.py"],
  ["Crash safety", "Server restarts mid-wait", "In-memory state lost; re-ask everyone", "Event history + replay: resume at the same line", "Temporal"],
  ["Crash safety", "Click arrives while workers are down", "HTTP 500, the approver tries again later (or doesn't)", "Signal stored by the server in ~8 ms; processed when a worker returns", "gateway.py"],
  ["Exactly once", "Retrying the PO call", "Hope it doesn't time out", "Idempotency key derived from the workflow id", "activities.py"],
  ["Exactly once", "Agent retries submit", "Dedupe on amount + vendor (wrong for repeat orders)", "Agent-provided request id as workflow id; digest check on reuse", "gateway.py"],
  ["Exactly once", "Permanent errors", "Retry forever", "4xx → non-retryable `ApplicationError`; 5xx/timeouts retried with backoff", "activities.py"],
  ["Trust", "Who clicked?", "Trust the user id in the payload", "Verify Slack's HMAC signature on the raw body first", "slack.py, gateway.py"],
  ["Trust", "What was approved?", "\"Approved request #123\"", "Approved digest of the exact request contents", "models.py, workflow.py"],
  ["Trust", "Where are the rules enforced?", "In the Slack handler", "In the workflow (system of record); the gateway only gives hints", "workflow.py"],
  ["Accountability", "Audit trail", "Application logs", "Event history: every signal, decision record with reason and time, policy version", "Temporal + models.py"],
  ["Accountability", "Ignored clicks", "Dropped silently", "Recorded with the reason (over limit, own request, already approved)", "workflow.py"],
  ["Testing", "Test a 48-hour expiry", "Wait 48 hours, or mock the clock everywhere", "Time-skipping test server: 2.5 s", "tests/"],
  ["Testing", "Prove crash safety", "\"Temporal handles it\"", "Real `kill -9` of worker and server, measured", "scripts/crash_test.py"],
];

export const lessons: [string, string, string][] = [
  [
    "The status endpoint returned a dict instead of an `Outcome`",
    "`client.get_workflow_handle(id).result()` doesn't know the workflow's return type, so the result came back as a plain dict and `out.status` crashed.",
    "Use `client.get_workflow_handle_for(PurchaseApprovalWorkflow.run, id)`: a typed handle that decodes the result into the dataclass.",
  ],
  [
    "The \"late click\" in the demo failed with \"no approve button\"",
    "The demo kept a reference to the mock's message object, which `chat.update` changed in place. By the time of the late click, its buttons were gone.",
    "Keep a deep copy, which is what a person's open Slack tab really is: a stale snapshot. That also made the demo show the real point: stale buttons still get clicked, and the workflow refuses them.",
  ],
  [
    "The 48-hour expiry test hung, then failed after 20 s",
    "The test server only skips time automatically while you await a result through a handle returned by `start_workflow` on the test client. Our workflows are started by the gateway, and the test awaited a handle from `get_workflow_handle`, so the clock stood still.",
    "Advance the clock explicitly: await the result in a task and call `env.sleep(2 h)` until it's done. Expiry now takes 2.5 s.",
  ],
  [
    "After killing the worker, the new worker didn't pick up the workflow (in tests)",
    "Temporal sends a cached workflow's next task to the same worker's **sticky** queue. Production falls back to the shared queue after a few seconds, but that timeout runs on the test server's frozen clock.",
    "In that one test, start the first worker with `max_cached_workflows=0`. The real crash test keeps sticky queues on and shows the real recovery time.",
  ],
  [
    "Tests passed alone and failed together",
    "Earlier tests left workflows waiting on timers, and one test stopped its worker while an activity was in flight. Either way, the shared test server wouldn't skip time any more.",
    "Teardown terminates every workflow a test started, and tests wait for in-flight activities (the \"waiting for 1 more\" update) before stopping the worker.",
  ],
  [
    "Recovery after a crash mid-PO took 32 s, not 1.5 s",
    "When a worker dies in the middle of an activity, Temporal only knows once the activity's `start_to_close_timeout` (30 s) runs out. Only then is it retried on another worker.",
    "That's the trade-off to tune: shorter timeouts recover faster but risk cutting off slow calls. For long activities, add heartbeats with a short `heartbeat_timeout`. The idempotency key is what makes the retry safe either way.",
  ],
];

export const reviewQA: [string, string][] = [
  ["What stops the agent from just placing the order?", "It has no procurement credentials. Only the worker's `create_purchase_order` activity does, and the workflow reaches it only after `satisfied()` (or under the auto-approve threshold)."],
  ["Who approved this PO, and when?", "The workflow's event history records each `decide` signal; the `Outcome` lists accepted approvals with names and workflow timestamps, plus the policy version used. The procurement record carries `approved_by` too."],
  ["Can someone approve their own request?", "No. The employee the agent acts for (`on_behalf_of`) is ineligible, and the attempt is recorded with the reason."],
  ["What if Slack is down?", "Posting is an activity with retries and backoff, so the message goes out when Slack recovers. Approvals can also be sent as signals from another tool (a web page, email links) without changing the workflow."],
  ["What if nobody responds?", "A reminder and escalation to the CFO after 4 hours; automatic rejection after 48 hours. Nothing is ever executed by default."],
  ["What if your servers crash during approval?", "Demonstrated with `kill -9` on the worker and on the Temporal server: the request, the approvals and a click made during the outage were all kept, and the order was created once."],
  ["Could a retry create two purchase orders?", "Every attempt sends the same idempotency key (`po-{workflow id}`). Tested with 503s, a lost response after commit, and a real worker kill during the call: one order each time."],
  ["Could someone forge a click?", "Every request must carry a valid Slack signature over the raw body, from the last 5 minutes. The workflow re-checks eligibility and the request digest anyway."],
  ["Can the rules change while a request is waiting?", "Not for that request: the policy is snapshotted at the start and stored in history. New requests use the new policy."],
  ["How long do you keep the records?", "Temporal keeps closed workflow histories for the namespace's retention period (configurable; Temporal Cloud supports up to 90 days, with export to S3/GCS for longer). Export the `Outcome` to your ERP or data warehouse for 7-year retention."],
];
