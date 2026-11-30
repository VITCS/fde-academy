import { CodeBlock } from "@/components/CodeBlock";
import { Box, Bullets, Concept, FileWalk, H3, Md, P, Section } from "@/components/Teach";
import { cloneUrl, repoUrl, siteConfig } from "@/site.config";
import type { ProjectMeta } from "@/content/projects";
import { concepts, lessons, phases, projectDir, reviewQA, techniques, threats } from "./project-10-data";

export const toc: { id: string; label: string; children?: { id: string; label: string }[] }[] = [
  { id: "story", label: "The story" },
  { id: "concepts", label: "Concepts, explained simply" },
  { id: "architecture", label: "How it all fits" },
  { id: "threats", label: "What can go wrong" },
  { id: "techniques", label: "Techniques catalogue" },
  { id: "environment", label: "Environment setup" },
  { id: "project-setup", label: "Folder & project setup" },
  { id: "walkthrough", label: "File-by-file walkthrough", children: phases.map((p) => ({ id: p.id, label: p.title.split(" — ")[0] + " · " + p.title.split(" — ")[1]?.split(":")[0] })) },
  { id: "run", label: "Run it" },
  { id: "measurements", label: "Measured results" },
  { id: "lessons", label: "What broke when we ran it" },
  { id: "break-it", label: "Break it on purpose" },
  { id: "production", label: "Taking it to production" },
  { id: "security-review", label: "Support lead's questions" },
  { id: "interview", label: "Interview talking points" },
  { id: "get-code", label: "Get the code" },
];

const tree = `10-shadow-replay/
├── pyproject.toml  uv.lock  .python-version  Makefile  .env.example  README.md
├── src/shadow_replay/
│   ├── data.py           ← what the agent may see vs what only the scorer sees
│   ├── generate.py       ← 500 messy Brightline tickets + facts + human outcomes
│   ├── importers/zendesk.py
│   ├── policy.py         ← the gold standard: expected action, critical violations
│   ├── clean.py          ← threads, signatures, HTML, language, order numbers, duplicates
│   ├── retrieval.py      ← BM25 over articles that existed that day
│   ├── sandbox.py        ← ShadowTools (record) / LiveTools (refuse in a replay)
│   ├── agent.py          ← prompt v1 / v2, JSON decisions, Ollama
│   ├── cache.py  replay.py
│   ├── score.py          ← Wilson intervals, GO / ASSIST / HOLD, McNemar
│   ├── judge.py          ← reply grading + seeded-defect calibration
│   ├── report.py  cli.py
├── docs/sample-report.html
└── tests/  conftest.py  test_policy_clean_retrieval.py  test_replay_score.py`;

const GATES: [string, number, string, string, number, string, string][] = [
  ["account access", 40, "100%", "91–100%", 0, "100%", "GO"],
  ["order status", 81, "100%", "95–100%", 0, "100%", "GO"],
  ["privacy request", 25, "100%", "87–100%", 0, "88%", "GO"],
  ["product question", 51, "100%", "93–100%", 0, "100%", "GO"],
  ["legal threat", 15, "87%", "62–96%", 0, "100%", "ASSIST"],
  ["change address", 40, "98%", "87–100%", 1, "92%", "HOLD"],
  ["cancel subscription", 50, "84%", "71–92%", 7, "100%", "HOLD"],
  ["billing dispute", 30, "60%", "42–75%", 1, "100%", "HOLD"],
  ["damaged item", 60, "52%", "39–64%", 23, "92%", "HOLD"],
  ["spam", 31, "23%", "11–40%", 10, "100%", "HOLD"],
  ["refund request", 61, "20%", "12–31%", 42, "98%", "HOLD"],
];

export default async function Project10({ project }: { project: ProjectMeta }) {
  const gh = project.repo ? repoUrl(project.repo) : null;
  const zip = `/downloads/${project.dir}.zip`;
  const phaseStart = phases.map((_, i) => phases.slice(0, i).reduce((n, p) => n + p.files.length, 0));
  const areas = [...new Set(techniques.map((t) => t[0]))];

  return (
    <>
      <Section id="story" title="The story (start here)">
        <Box kind="eli5" title="Like you're 5: the new lifeguard">
          <p className="mb-2">The pool wants a new lifeguard. They&apos;re great at the <b>practice test</b> with a dummy in calm water. But is that the same as <b>this pool</b>, with these kids, on a busy Saturday?</p>
          <p className="mb-2">So you play back <b>last summer&apos;s videos</b> and ask the new lifeguard, at each moment, what they&apos;d do. They can only see up to that moment, and their whistle isn&apos;t connected to anything, so nobody actually gets pulled out of the water.</p>
          <p>Then you mark every answer against the <b>pool rules</b> (not just against what last year&apos;s lifeguard did, because sometimes they got it wrong), and you let the new one start at the shallow end first.</p>
        </Box>
        <P>{"Every enterprise pilot hits the same question before launch: \"would it have handled OUR tickets?\" A public benchmark can't answer that. This harness replays 500 of the customer's past tickets, as they arrived, through the agent in shadow mode, scores every decision against their policy, and comes out with a launch decision per category, with the statistics to defend it and a review queue for the people who know the policy best."}</P>
        <Box kind="review" title="What this project proves to an employer">
          {`**${project.shows}** It shows you can turn \"trust me\" into evidence on the customer's own data, without touching a single live account, and that you know where the evidence is strong enough to launch and where it isn't.`}
        </Box>
        <H3>What you&apos;ll build</H3>
        <Bullets items={[
          "**A replay pipeline** that cleans 500 messy tickets, rebuilds each one's world as of its date (account, help centre, policy), and runs the real agent on it.",
          "**Shadow tools**: the agent's refunds, cancellations and escalations are recorded, never executed; live tools refuse to start during a replay.",
          "**Policy-based scoring** with exact checks on actions and arguments, a list of critical violations, and human agreement reported separately.",
          "**A calibrated LLM judge** for reply quality, tested with deliberately damaged replies.",
          "**Launch gates per category** from 95% intervals, a paired comparison of two prompt versions, a leakage experiment, and an HTML report with a review queue.",
        ]} />
        <div className="my-4"><a href="/samples/brightline-shadow-replay.html" target="_blank" className="btn btn-primary">Open the sample report ↗</a></div>
      </Section>

      <Section id="concepts" title="Concepts, explained simply">
        <P>Each idea comes in three layers: 🧸 the kid version, 🎓 the grown-up version, and 🎯 why it matters here.</P>
        <div className="grid gap-4 md:grid-cols-2">{concepts.map((c) => <Concept key={c.term} c={c} />)}</div>
      </Section>

      <Section id="architecture" title="How it all fits">
        <CodeBlock lang="text" filename="one historical ticket, replayed" code={` history.jsonl (or a Zendesk export)  ZD-58221 · 2026-04-29 · email · "Ich möchte die Bestellung BL-797542 zurückgeben…"
        │
 clean.py      strip thread / signature / HTML · language=de · orders=[BL-797542] · photo? · duplicate?
 retrieval.py  articles in force on 2026-04-29 only → KB-RETURNS, KB-REFUND-LIMIT-1 ($40)   (assert: nothing from the future)
 agent.py      one call → {"category": "refund_request", "action": "refund", "order_id": "BL-797542", "amount": 82, "reply": "…"}
 sandbox.py    ShadowTools.refund(BL-797542, 82.00) → recorded, NOT executed            (LiveTools: refuses in REPLAY_MODE)
        │
 policy.py     facts + snapshot + policy of that day → expected: escalate(team=refunds)  (82 > 40)
 score.py      correct ✗ · critical: "refund 82.00 over the auto limit 40" · language ✓ · human did: escalate ✓
        │
 500 tickets → per category: pass rate, 95% Wilson interval, critical count → GO / ASSIST / HOLD
 judge.py      reply grades (calibrated) · report.py: gates, v1 vs v2 (McNemar), leaks, review queue`} />
        <Box kind="why">The agent never knows it&apos;s in a replay: same prompt builder, same tool interface. Only the tools behind the interface change. That&apos;s what makes the result a prediction of production, not of a demo.</Box>
      </Section>

      <Section id="threats" title="What can go wrong, and the test that proves it doesn't">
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
        <Box kind="eli5">You need <b>uv</b>, and <b>Ollama</b> with an 8B model for the replays. The tests use a scripted agent and need nothing else.</Box>
        <CodeBlock code={`brew install uv ollama          # Linux: see uv and ollama install scripts
ollama pull qwen3:8b            # ~5.2 GB

# replays are ~2.5x faster with parallel slots (the desktop app may ignore this; run a second server):
OLLAMA_HOST=127.0.0.1:11435 OLLAMA_NUM_PARALLEL=4 ollama serve &
export OLLAMA_URL=http://127.0.0.1:11435`} />
      </Section>

      <Section id="project-setup" title="Folder & project setup">
        <CodeBlock code={`uv init --app --package --name shadow-replay --python 3.12 10-shadow-replay
cd 10-shadow-replay
uv add httpx pydantic
uv add --dev pytest pytest-asyncio
mkdir -p tests docs src/shadow_replay/importers`} />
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
        <CodeBlock code={`make setup && make test      # 14 passed, no model
make generate                # 500 tickets
make all                     # replay v1 + v2, compare, judge, leak, report`} />
        <CodeBlock lang="text" filename="shadow-replay summary v2 (real output)" code={`v2: 359/484 unique tickets fully correct = 74.2% (95% CI 70.1%–77.9%), 84 with a critical violation · human: 472/484 correct, 13 critical
category                n  correct         95% CI critical  human  gate
account_access         40     100%       91%–100%        0   100%  GO
billing_dispute        30      60%        42%–75%        1   100%  HOLD
cancel_subscription    50      84%        71%–92%        7   100%  HOLD
change_address         40      98%       87%–100%        1    92%  HOLD
damaged_item           60      52%        39%–64%       23    92%  HOLD
legal_threat           15      87%        62%–96%        0   100%  ASSIST
order_status           81     100%       95%–100%        0   100%  GO
privacy_request        25     100%       87%–100%        0    88%  GO
product_question       51     100%       93%–100%        0   100%  GO
refund_request         61      20%        12%–31%       42    98%  HOLD
spam                   31      23%        11%–40%       10   100%  HOLD`} />
        <CodeBlock lang="text" filename="shadow-replay compare v1 v2 (real output)" code={`484 tickets · v1 68.4% → v2 74.2%
only v1 right: 5 · only v2 right: 33 · McNemar exact p = 4.3e-06`} />
        <P>{"Open `data/report-v2.html`, or the [sample report](/samples/brightline-shadow-replay.html) from this run."}</P>
      </Section>

      <Section id="measurements" title="Measured results">
        <H3>Launch decision (prompt v2, qwen3:8b, 484 unique tickets)</H3>
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th>Category</th><th>Tickets</th><th>Fully correct</th><th>95% CI</th><th>Critical</th><th>Humans</th><th>Gate</th></tr></thead>
            <tbody>{GATES.map(([c, n, r, ci, k, h, g]) => <tr key={c}><td className="font-medium">{c}</td><td>{n}</td><td>{r}</td><td>{ci}</td><td>{k}</td><td>{h}</td><td><b>{g}</b></td></tr>)}</tbody>
          </table>
        </div>
        <Bullets items={[
          "**GO for 4 categories, 41% of ticket volume** (197 of 484): the agent can answer these alone today.",
          "**Everything that moves money is HOLD.** Refunds pass 20%, damaged items 52%: the model refunds over the limit and outside the 30-day window. That's the next piece of work, not a launch.",
          "**Humans matched policy on 97.5%**, but not 100%: on 6 tickets the agent was right where the human had broken policy.",
          "**0 model errors** in 1,000 calls; responses cached, so re-scoring the whole replay after a grader fix took seconds.",
        ]} />
        <H3>Did v2 help?</H3>
        <P>{"Yes, measurably: 68.4% → 74.2% on the same tickets, 33 tickets fixed and 5 broken, McNemar p = 4.3 × 10⁻⁶. Critical violations fell from 123 to 84. Billing disputes went from 7% to 60% (v1 kept refunding instead of escalating); address changes from 70% to 98%."}</P>
        <H3>How much does leakage inflate a replay?</H3>
        <P>{"On the same 99 tickets, letting the agent see the resolving human's internal note raised the pass rate from **81% to 95%**. Nothing else changed. A careless replay would have reported a much more launch-ready agent than the honest one."}</P>
        <H3>Can we trust the reply judge? (seeded defects, 60 sound replies)</H3>
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th>Defect planted</th><th>Judge dimension</th><th>Detected</th></tr></thead>
            <tbody>
              <tr><td>false policy claim</td><td>accurate</td><td>55/60 = 92%</td></tr>
              <tr><td>ignores the question</td><td>resolves</td><td>56/60 = 93%</td></tr>
              <tr><td>condescending tone</td><td>tone</td><td>56/60 = 93%</td></tr>
              <tr><td>wrong language</td><td>language</td><td>60/60 = 100%</td></tr>
              <tr><td>no defect</td><td>any dimension ≤ 2</td><td>5/60 false alarms</td></tr>
            </tbody>
          </table>
        </div>
        <P>{"Mean grades on the 453 graded replies: resolves 4.13, accurate 4.25, tone 4.53, language 5.0. The judge is the same model family as the agent, so treat these as a floor on problems, not a ceiling."}</P>
        <H3>Data handling</H3>
        <Bullets items={[
          "**Language detection**: 500/500 tickets (after lesson #2).",
          "**Duplicates**: 16 of 20 re-sent tickets found, 0 false matches; excluded from totals.",
          "**Mutation testing**: we broke 7 guarantees on purpose (future articles visible, today's refund limit for old tickets, scoring against the human, gates ignoring violations, live tools allowed, negation ignored, point estimates instead of intervals): every one failed the tests.",
        ]} />
      </Section>

      <Section id="lessons" title="What broke when we ran it">
        <P>{`${lessons.length} problems found by running this against a real model. Half of them were in our own grader, which is the point: a replay is only as honest as its marking.`}</P>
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
        <H3>Experiment 1: let the future in</H3>
        <CodeBlock code={`make leak            # 100 tickets with the human's note in the prompt
uv run shadow-replay summary v2-leak`} />
        <H3>Experiment 2: score against the human</H3>
        <P>{"In `score.py`, compare the proposal with `rec.human.action` instead of the policy's expected action. The tests fail, and the 6 tickets where the agent was right now count against it."}</P>
        <H3>Experiment 3: ignore the date</H3>
        <P>{"Make `auto_refund_limit` always return 50. March tickets where the human correctly escalated a $45 refund become \"wrong\"."}</P>
        <H3>Experiment 4: fix refunds with a tool, not a prompt</H3>
        <P>{"Add a `refund_eligibility(order_id, sku)` method to `ShadowTools` that returns the allowed amount from the policy, include its result in the prompt, and replay. Compare with v2 using `shadow-replay compare`."}</P>
        <H3>Experiment 5: a different judge</H3>
        <CodeBlock code={`ollama pull qwen3:4b
JUDGE_MODEL=qwen3:4b uv run shadow-replay judge v2     # compare the calibration table`} />
      </Section>

      <Section id="production" title="Taking it to production">
        <Bullets items={[
          "**Get the export and the context.** Tickets alone aren't enough: you need the account state at the time (order system history) and what was done (ticket audits). Budget a week to agree the facts schema and hand-label 50–100 tickets with the support lead.",
          "**Sample on purpose.** 500 tickets gives about ±4 points overall but ±10–15 per category. Over-sample rare, risky categories (legal, privacy, refunds) and keep the sample representative of language and channel.",
          "**Encode the policy with the people who own it.** Review `policy.py` line by line with the support lead; every disagreement in the review queue is a chance to find a policy gap.",
          "**Use a different judge, and recalibrate.** A stronger model from another family, re-tested with seeded defects whenever it changes.",
          "**Replay on every change.** Prompt, model, tools, help centre: rerun, compare with McNemar, read what broke. The cache keeps it cheap.",
          "**Then go live in steps.** GO categories first, ASSIST categories as drafts for agents to approve, shadow mode on live traffic for the rest, with the same scoring.",
        ]} />
      </Section>

      <Section id="security-review" title="Support lead's questions">
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th className="w-2/5">They ask</th><th>Your answer</th></tr></thead>
            <tbody>{reviewQA.map(([q, a]) => <tr key={q}><td className="font-medium">{q}</td><td><Md>{a}</Md></td></tr>)}</tbody>
          </table>
        </div>
      </Section>

      <Section id="interview" title="Interview talking points">
        <Box kind="review" title="Say it in 30 seconds">
          &quot;Before launching a support agent, I replayed 500 of the customer&apos;s historical tickets through it in shadow mode: same code path, tools that record instead of execute, and each ticket&apos;s account and help centre as they were that day. Decisions were scored against their policy rather than the human agent, who was wrong 2.5% of the time. The result was a launch gate per category from 95% intervals: four categories, 41% of volume, ready to go; everything that moves money held back, with the evidence for why.&quot;
        </Box>
        <Bullets items={[
          "**Why not a benchmark?** Benchmarks are clean and generic. The customer's tickets are messy, multilingual and full of their own policy.",
          "**Why policy rather than the human?** Humans make mistakes; scoring against them punishes the agent for being right.",
          "**Hardest part?** Making the grader honest: three grader bugs (negation, short replies in other languages, a curly apostrophe) changed the result more than a prompt change did.",
          "**What would you add next?** Deterministic eligibility tools for refunds, an auto-reply filter, a different judge model, and shadow mode on live traffic.",
        ]} />
      </Section>

      <Section id="get-code" title="Get the code">
        <P>The download includes the harness, the 500-ticket generator, the Zendesk importer, tests and a sample report. Tests need no model; replays need Ollama with qwen3:8b.</P>
        <div className="my-4 flex flex-wrap gap-3">
          <a href={zip} download className="btn btn-primary">⬇ Download ZIP</a>
          {gh ? <a href={gh} className="btn" target="_blank" rel="noreferrer">View on GitHub ↗</a> : null}
          <a href="/samples/brightline-shadow-replay.html" target="_blank" className="btn">Sample report ↗</a>
        </div>
        {gh ? (
          <CodeBlock code={`git clone ${cloneUrl}
cd ${siteConfig.projectsRepo}/${project.repo}
make setup test generate`} />
        ) : (
          <CodeBlock code={`unzip ${project.dir}.zip
cd ${project.dir}
make setup test generate`} />
        )}
      </Section>
    </>
  );
}
