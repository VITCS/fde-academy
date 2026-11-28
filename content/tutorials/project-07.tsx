import { CodeBlock } from "@/components/CodeBlock";
import { Box, Bullets, Concept, FileWalk, H3, Md, P, Section } from "@/components/Teach";
import { cloneUrl, repoUrl, siteConfig } from "@/site.config";
import type { ProjectMeta } from "@/content/projects";
import { concepts, lessons, phases, projectDir, reviewQA, techniques, threats } from "./project-07-data";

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
  { id: "security-review", label: "Audit questions cheat sheet" },
  { id: "interview", label: "Interview talking points" },
  { id: "get-code", label: "Get the code" },
];

const tree = `07-approval-gate/
├── pyproject.toml  uv.lock  .python-version  Makefile  .env.example  README.md
├── config/directory.json   ← approvers, limits, thresholds, reminder/expiry timing
├── src/approval_gate/
│   ├── models.py           ← request, approver, policy snapshot, decision, outcome
│   ├── policy.py           ← pure rules: thresholds, eligibility, four eyes
│   ├── slack.py            ← signature check, Block Kit buttons, Web API client
│   ├── activities.py       ← Slack posts, policy load, PO creation (idempotent)
│   ├── workflow.py         ← THE durable approval gate
│   ├── worker.py           ← runs workflows + activities
│   ├── gateway.py          ← agent API + Slack interactions → signals
│   ├── config.py  cli.py  testing.py
│   ├── mock_slack.py       ← fake Slack + signed "click"
│   └── mock_procurement.py ← fake ERP: idempotency keys, fault injection
├── scripts/crash_test.py   ← real processes, kill -9 worker and server
└── tests/  conftest.py  test_policy_and_slack.py  test_workflow.py`;

export default async function Project07({ project }: { project: ProjectMeta }) {
  const gh = project.repo ? repoUrl(project.repo) : null;
  const zip = `/downloads/${project.dir}.zip`;
  const phaseStart = phases.map((_, i) => phases.slice(0, i).reduce((n, p) => n + p.files.length, 0));
  const areas = [...new Set(techniques.map((t) => t[0]))];

  return (
    <>
      <Section id="story" title="The story (start here)">
        <Box kind="eli5" title="Like you're 5: the permission slip">
          <p className="mb-2">A helpful robot wants to buy <b>25 laptops</b> for the office. That&apos;s a lot of money, so the robot isn&apos;t allowed to pay by itself. It writes a <b>permission slip</b> and puts it on the grown-ups&apos; table (in Slack).</p>
          <p className="mb-2">Two grown-ups must sign it, and one has to be a boss. You can&apos;t sign a slip that&apos;s for you. If nobody signs for two days, the answer is <b>no</b>.</p>
          <p>The magic part: the slip is written in a <b>notebook that can&apos;t be lost</b>. Even if the robot falls asleep, or the whole office loses power, when everyone wakes up the slip is still there with every signature on it, and the laptops are bought <b>once</b>, never twice.</p>
        </Box>
        <P>{"Agents are getting good enough to take real actions: placing orders, paying invoices, changing contracts. The question every company asks next is *who is accountable?* The answer is a person with authority, but people answer Slack messages hours later, servers restart, and networks fail in the middle of a payment. This project is the piece of infrastructure that makes \"the agent waits for a human\" reliable: a durable workflow that can wait for days, survives crashes, enforces the approval policy, and executes exactly once."}</P>
        <Box kind="review" title="What this project proves to an employer">
          {`**${project.shows}** Anyone can add an "Approve" button. An FDE who shows the customer's risk team a workflow where approvals are signed, policy-checked and recorded, where nothing happens by default, and who then kills the servers mid-approval in front of them, is the one who gets agents into production.`}
        </Box>
        <H3>What you&apos;ll build</H3>
        <Bullets items={[
          "**A Temporal workflow** that posts a Block Kit approval to Slack and waits for signed clicks, with a reminder and escalation at 4 hours and auto-rejection at 48.",
          "**An approval policy** with thresholds, per-person limits, four eyes with a senior approver, and no self-approval. Every click is recorded with its outcome and reason.",
          "**A gateway** that turns agent requests into workflows (idempotently) and verified Slack clicks into durable signals.",
          "**Exactly-once execution** of the purchase order with an idempotency key, tested against 503s, lost responses and real crashes.",
          "**Proof**: 17 tests on a time-skipping server (48 hours in 2.5 s), mutation-tested, plus a crash test that `kill -9`s the worker and the Temporal server.",
        ]} />
      </Section>

      <Section id="concepts" title="Concepts, explained simply">
        <P>Each idea comes in three layers: 🧸 the kid version, 🎓 the grown-up version, and 🎯 why it matters here.</P>
        <div className="grid gap-4 md:grid-cols-2">{concepts.map((c) => <Concept key={c.term} c={c} />)}</div>
      </Section>

      <Section id="architecture" title="How it all fits">
        <CodeBlock lang="text" filename="one USD 50,000 request, end to end" code={` procurement agent ──► POST /agent/purchase-requests   Bearer <agent token>
                          │  request_id = workflow id (retry-safe), digest in memo
                          ▼
 Temporal server   PurchaseApprovalWorkflow started · history: [WorkflowExecutionStarted]
                          │
 worker            load_policy ─────────────► snapshot v2026-11 into history
                   rule_for(USD 50,000) ────► 2 approvers, one director/CFO
                   post_approval_request ───► Slack: [Approve] [Reject]  (value = wf + digest)
                   wait_condition(click or timer)   ⏸  can wait 48 h, holds no memory
                          ▲
 Slack ── click ──► POST /slack/interactions   X-Slack-Signature (HMAC over raw body)
                   gateway verifies → signal decide(user, action, digest)  ← stored even with 0 workers
                          │
 worker            decide: status? digest? eligible? → DecisionRecord(accepted, reason)
                   2 distinct approvers incl. senior → satisfied
                   create_purchase_order  Idempotency-Key: po-<workflow id>  → PO-4500017000
                   close_approval_message → "Approved by Omar, Grace. PO-4500017000 created."
                          │
 agent ◄── GET /agent/purchase-requests/<id> → {status: approved, purchase_order, approvals}`} />
        <Box kind="why">The agent never holds procurement credentials. The gateway never decides. The worker never keeps state. Every decision lives in one place, the workflow&apos;s history, which is also the audit trail.</Box>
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
        <Box kind="eli5">You need <b>uv</b> (it installs the right Python by itself) and the <b>Temporal CLI</b>, which includes a complete Temporal server for your laptop. No Slack workspace or ERP is needed: the project ships with realistic fakes.</Box>
        <CodeBlock code={`# macOS
brew install uv temporal
# Linux / WSL 2
curl -LsSf https://astral.sh/uv/install.sh | sh
curl -sSf https://temporal.download/cli.sh | sh     # installs to ~/.temporalio/bin

temporal --version    # temporal version 1.x (Server 1.3x, UI 2.x)`} />
        <Box kind="tip">The first <code>make test</code> downloads Temporal&apos;s small time-skipping test server (once). <code>make demo</code> and <code>make crash</code> use the CLI you just installed.</Box>
      </Section>

      <Section id="project-setup" title="Folder & project setup">
        <CodeBlock code={`uv init --app --package --name approval-gate --python 3.12 07-approval-gate
cd 07-approval-gate
uv add temporalio fastapi "uvicorn[standard]" httpx
uv add --dev pytest pytest-asyncio
mkdir -p config tests scripts`} />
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
make test      # 17 passed in ~8 s
make demo`} />
        <CodeBlock lang="text" filename="make demo (real output)" code={`1. The procurement agent asks to buy 25 laptops (USD 50,000):
   202 {'request_id': 'agent-po-2026-1128-0001', 'status': 'submitted', 'amount': 'USD 50,000.00', 'digest': 'b6be16b6d250c6af'}
   agent retries the same call → 200 duplicate=True (no second workflow)

2. Slack, #purchase-approvals:
┃ Purchase approval: USD 50,000.00
┃ *Vendor*: Northwind Devices Ltd   *Requested by*: \`procurement-agent\` for <@U0OPS0001>
┃ • 25 × Developer laptop, 32 GB @ USD 2,000.00
┃ *Why:* Q1 onboarding: 25 engineers start Jan 6. Quote NW-88213 valid until Dec 5.
┃ Rule: 2 approvers, one a director or CFO (≥ USD 25,000.00) · Request \`agent-po-2026-1128-0001\` · \`b6be16b6d250c6af\`
┃ [ Approve ]  [ Reject ]

3. People click Approve:
   Maya (manager, limit USD 10,000)                     → ignored: amount USD 50,000.00 exceeds your limit of USD 10,000.00
   Sam (director, but the request is on their behalf)   → ignored: can't approve a request made on your own behalf
   Omar (finance)                                       → approved
   Grace (director)                                     → approved

4. What the agent sees: {"done": true, "status": "approved", "purchase_order": "PO-4500017000",
   "approvals": [{"by": "Omar Haddad", ...}, {"by": "Grace Okafor", ...}]}

5. Slack message now:
┃ Approved: USD 50,000.00
┃ *Northwind Devices Ltd* · request \`agent-po-2026-1128-0001\`
┃ Approved by <@U0FIN0001>, <@U0DIR0001>. Purchase order *PO-4500017000* created.

6. Procurement system: 1 order(s)

7. A stale Slack tab still shows the buttons; a late click → This request is already closed. Nothing was changed.`} />
        <H3>Run the pieces yourself and kill them</H3>
        <CodeBlock code={`make temporal     # terminal 1 · state in data/temporal.db · UI http://localhost:8233
make mocks        # terminal 2 · fake Slack :8091, fake procurement :8092
make gateway      # terminal 3 · :8090
make worker       # terminal 4 · start a second one in terminal 5 too
make submit       # the agent asks for USD 50,000
make status       # {"status": "waiting_for_approval", ...}`} />
        <P>{"Open the Temporal UI at `localhost:8233`, find the workflow and read its event history: that list *is* the audit trail. Now press Ctrl-C on the Temporal server, start it again, and refresh: the workflow is still waiting, exactly where it was."}</P>
        <H3>Connect real Slack</H3>
        <Bullets items={[
          "Create a Slack app → **OAuth & Permissions**: add the `chat:write` bot scope, install it, copy the `xoxb-` token. Invite the bot to `#purchase-approvals`.",
          "**Basic Information** → copy the **Signing Secret**.",
          "**Interactivity & Shortcuts** → on, Request URL `https://<your-host>/slack/interactions` (for local testing, a tunnel such as `cloudflared tunnel --url http://localhost:8090`).",
          "Set `SLACK_API_URL=https://slack.com/api`, `SLACK_BOT_TOKEN`, `SLACK_SIGNING_SECRET`, and put your colleagues' real Slack member IDs into `config/directory.json`.",
        ]} />
      </Section>

      <Section id="measurements" title="Measured results">
        <H3>Real crashes (make crash)</H3>
        <CodeBlock lang="text" filename="scripts/crash_test.py (real output)" code={`[  1.36s] temporal (sqlite file), mock slack, mock erp, gateway, worker: all up
[  1.45s] A1 agent submitted crash-a-0001: 202
[  1.88s] A1 Omar approved → Slack shows 'waiting for 1 more (a director or CFO)'
[  1.88s] A2 kill -9 worker            (no worker exists now)
[  1.89s] A3 Grace clicks Approve → HTTP 200 in 8.2 ms: Got it: your approve is recorded.
[  4.90s] A3 agent polls status → running: no worker is online right now; the request is safe and will continue when one returns
[  4.91s] A4 kill -9 temporal server   (the database file is all that's left)
[  5.02s] A4 temporal restarted from the same file
[  5.02s] A5 fresh worker started
[  6.55s] A5 done in 1.52 s → approved, PO-4500017000, approvals ['Omar Haddad', 'Grace Okafor']
[  6.55s] A5 procurement: 1 order(s)
[  6.68s] B1 crash-b-0001: Omar + Lena (CFO) approved; procurement will commit, then stall
[  6.79s] B2 order committed in procurement; kill -9 worker before it learns the PO number
[  6.79s] B3 fresh worker started; Temporal will retry after the 30 s activity timeout
[ 39.15s] B3 done in 32.35 s → approved, PO-4500017001
[ 39.15s] B3 procurement: 3 calls in total, 2 orders (one per request)
[ 39.15s] PASS`} />
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th>Scenario</th><th>Result</th></tr></thead>
            <tbody>
              <tr><td className="font-medium">Click while no worker runs</td><td>Accepted in <b>8 ms</b>, stored as a signal</td></tr>
              <tr><td className="font-medium">Worker and Temporal server killed, both restarted</td><td>Fresh worker finished in <b>1.5 s</b> · 1 PO · both approvals kept</td></tr>
              <tr><td className="font-medium">Worker killed after the PO was saved, before it learned the number</td><td>Retried after the 30 s activity timeout with the same key → <b>same PO</b> · 1 order</td></tr>
              <tr><td className="font-medium">PO API: two 503s, then &quot;saved, response lost&quot; (tests)</td><td>4 calls · <b>1 order</b></td></tr>
              <tr><td className="font-medium">48 h expiry with a 4 h reminder (time-skipping tests)</td><td><b>2.5 s</b> wall clock; history spans 48 h of workflow time</td></tr>
              <tr><td className="font-medium">Full test suite</td><td><b>17 passed in ~8 s</b></td></tr>
            </tbody>
          </table>
        </div>
        <H3>Do the tests actually catch mistakes? (mutation testing)</H3>
        <P>{"We broke each safety property on purpose and ran the suite. Every mutation was caught:"}</P>
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th>Mutation</th><th>Caught by</th></tr></thead>
            <tbody>
              {[
                ["Allow approving your own request", "`test_eligibility`"],
                ["Drop the director/CFO requirement", "`test_four_eyes_needs_a_senior`"],
                ["Idempotency key changes on each retry", "`test_po_service_flaky_still_exactly_one_po` (2 orders)"],
                ["Skip the Slack signature check", "`test_bad_signature_never_reaches_temporal`"],
                ["Skip the request-digest check", "`test_digest_mismatch_is_ignored`"],
                ["Fail open: approve on expiry", "`test_reminder_then_expiry_fails_safe`"],
                ["Allow duplicate workflow starts", "`test_idempotent_submit`"],
              ].map(([m, c]) => <tr key={m}><td>{m}</td><td><Md>{c}</Md></td></tr>)}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="lessons" title="What broke when we ran it">
        <P>{`${lessons.length} problems found by building and running this. Most of them are about testing time and crashes, which is exactly where durable systems are hard.`}</P>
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
        <H3>Experiment 1: break determinism</H3>
        <P>{"In `workflow.py`, replace `workflow.now()` in the `started = ...` line with `datetime.now(timezone.utc)`. Run `make demo`. The worker logs `RestrictedWorkflowAccessError: Cannot access datetime.datetime.now.__call__ from inside a workflow`, and the request never reaches Slack. Temporal doesn't fail the workflow: it retries the workflow task, waiting for you to deploy a fix, and the request stays safe. Workflow code can't read the real clock, because on replay it would get a different answer."}</P>
        <H3>Experiment 2: remove the idempotency key</H3>
        <P>{"In `activities.py`, change the header to `f\"{idempotency_key}-{activity.info().attempt}\"`. Run `make test`: `test_po_service_flaky_still_exactly_one_po` finds **two** purchase orders for one approval. That's the bug that costs real money."}</P>
        <H3>Experiment 3: approve with the power off</H3>
        <CodeBlock code={`make temporal & make mocks & make gateway & make worker &     # or four terminals
make submit
# approve as Omar (finance), using the signed-click helper:
uv run python - <<'EOF'
import asyncio, httpx
from approval_gate.mock_slack import click
async def main():
    async with httpx.AsyncClient(base_url="http://127.0.0.1:8091") as sl, httpx.AsyncClient(base_url="http://127.0.0.1:8090") as gw:
        msg = (await sl.get("/api/_messages")).json()[0]
        print((await click(gw, msg, "approve", "U0FIN0001", "dev-signing-secret")).json())
asyncio.run(main())
EOF
# now kill the worker (Ctrl-C or kill -9), repeat the snippet with U0DIR0001,
# check \`make status\`, then start \`make worker\` again and watch it finish.`} />
        <H3>Experiment 4: shorten the clock</H3>
        <P>{"Set `remind_after_s: 20` and `expire_after_s: 60` in `config/directory.json`, submit, and don't click. Watch the reminder appear in the thread and the message turn into \"Expired, not approved\". Then change it back: the policy snapshot means requests already running keep the old values."}</P>
        <H3>Experiment 5: change the request after approval was asked</H3>
        <P>{"Copy a button value from `/api/_messages`, change one character of the digest, and send it with `click(..., value=...)`. The decision list shows \"ignored: the message clicked was for a different version of this request\"."}</P>
      </Section>

      <Section id="production" title="Taking it to production">
        <Bullets items={[
          "**Temporal**: Temporal Cloud, or a self-hosted cluster on Postgres/Cassandra (the Helm chart). Use mTLS or API keys between workers and the server, and a namespace per environment with a retention period that matches your audit policy.",
          "**Versioning**: requests wait for days, so new code meets old histories. Use Temporal's worker versioning (or `workflow.patched()`) for every change to workflow logic, and run the Replayer against recent production histories in CI.",
          "**Activity timeouts**: lesson #6 in practice. Keep `start_to_close` close to the real worst case and add heartbeats for anything long, so a dead worker is noticed in seconds.",
          "**Procurement without idempotency keys?** Many ERPs lack them. Put your own key in a reference field (e.g. the PO's external reference), and make the activity look it up before creating. Or keep a small outbox table keyed by workflow id.",
          "**Identity**: map Slack user IDs to employees from your identity provider (SCIM / Okta groups) and refresh the directory snapshot per request. Require SSO-enforced Slack workspaces for approvers.",
          "**More channels**: the workflow only knows signals. Add email approval links (signed, short-lived) or a web page calling the same gateway; the policy stays in one place.",
          "**Records**: on completion, write the `Outcome` and the history export to your ERP or a write-once archive. Temporal's retention alone isn't a 7-year record.",
          "**Observability**: Temporal's metrics (schedule-to-start latency, workflow task failures) plus an alert on any workflow stuck longer than its expiry, which should be impossible.",
        ]} />
      </Section>

      <Section id="security-review" title="Audit questions cheat sheet">
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th className="w-2/5">The auditor asks</th><th>Your answer</th></tr></thead>
            <tbody>{reviewQA.map(([q, a]) => <tr key={q}><td className="font-medium">{q}</td><td><Md>{a}</Md></td></tr>)}</tbody>
          </table>
        </div>
      </Section>

      <Section id="interview" title="Interview talking points">
        <Box kind="review" title="Say it in 30 seconds">
          &quot;I built an approval gate for agent actions on Temporal. When a procurement agent wants to spend USD 50,000, a durable workflow posts a Slack approval and waits, for days if needed, for signed clicks. It enforces limits, four eyes and segregation of duties, auto-rejects on expiry, and creates the purchase order exactly once with an idempotency key. I proved crash safety by killing the worker and the Temporal server mid-approval: a click made during the outage was kept, and the order was still created once.&quot;
        </Box>
        <Bullets items={[
          "**Why Temporal and not a database + cron?** The state machine, timers, retries and history come for free, and the workflow reads top to bottom like the business process. With cron you rebuild all of that and its bugs.",
          "**What does \"exactly once\" really mean here?** The activity is at-least-once; the effect is exactly-once because of the idempotency key. Nothing distributed is exactly-once without one.",
          "**Why check eligibility in the workflow if the gateway can?** The workflow is the system of record. Anyone with Temporal access can send a signal, and the gateway's copy of the policy could be stale.",
          "**Hardest part?** Testing time and crashes honestly: time skipping, sticky queues, and a real kill -9 test, not just trusting the framework.",
          "**What would you add next?** Worker versioning for long-lived workflows, heartbeats on slow activities, email approval links as a second channel, and export of every outcome to a write-once archive.",
        ]} />
      </Section>

      <Section id="get-code" title="Get the code">
        <P>The download includes the workflow, gateway, mocks, tests and the crash test. You need uv and the Temporal CLI, nothing else.</P>
        <div className="my-4 flex flex-wrap gap-3">
          <a href={zip} download className="btn btn-primary">⬇ Download ZIP</a>
          {gh ? <a href={gh} className="btn" target="_blank" rel="noreferrer">View on GitHub ↗</a> : null}
        </div>
        {gh ? (
          <CodeBlock code={`git clone ${cloneUrl}
cd ${siteConfig.projectsRepo}/${project.repo}
make setup test demo crash`} />
        ) : (
          <CodeBlock code={`unzip ${project.dir}.zip
cd ${project.dir}
make setup test demo crash`} />
        )}
      </Section>
    </>
  );
}
