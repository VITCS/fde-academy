import { CodeBlock } from "@/components/CodeBlock";
import { Box, Bullets, Concept, FileWalk, H3, Md, P, Section } from "@/components/Teach";
import { cloneUrl, repoUrl, siteConfig } from "@/site.config";
import type { ProjectMeta } from "@/content/projects";
import { concepts, lessons, phases, projectDir, reviewQA, techniques, threats } from "./project-09-data";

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
  { id: "security-review", label: "CFO questions cheat sheet" },
  { id: "interview", label: "Interview talking points" },
  { id: "get-code", label: "Get the code" },
];

const tree = `09-finops-roi/
├── pyproject.toml  uv.lock  .python-version  Makefile  .env.example  README.md
├── config/prices.json        ← rates with effective dates, APIs, shared costs, licences, platform
├── src/finops_roi/
│   ├── money.py              ← integer pico-dollars, largest-remainder rounding
│   ├── pricing.py            ← the versioned price book
│   ├── otlp.py               ← OpenTelemetry GenAI spans → LLM calls
│   ├── store.py  ingest.py   ← SQLite schema; dedupe, exact cost, data quality
│   ├── attribution.py        ← costs per department, history-aware; shared + licences
│   ├── value.py              ← difference-in-differences + team bootstrap
│   ├── roi.py                ← ROI, reconciliation, quality, k-anonymous teams
│   ├── dashboard.py          ← one self-contained HTML page
│   ├── server.py  server_main.py  config.py  cli.py
│   └── simulate.py           ← Northwind Mutual, with known true effects
├── deploy/otel-collector.yaml
├── docs/sample-report.html
├── scripts/prove.py          ← 30 companies: coverage and bias
└── tests/  conftest.py  test_money_pricing_otlp.py  test_attribution_value_roi.py  test_server.py`;

export default async function Project09({ project }: { project: ProjectMeta }) {
  const gh = project.repo ? repoUrl(project.repo) : null;
  const zip = `/downloads/${project.dir}.zip`;
  const phaseStart = phases.map((_, i) => phases.slice(0, i).reduce((n, p) => n + p.files.length, 0));
  const areas = [...new Set(techniques.map((t) => t[0]))];

  return (
    <>
      <Section id="story" title="The story (start here)">
        <Box kind="eli5" title="Like you're 5: the lemonade stand">
          <p className="mb-2">You bought a <b>new juicer</b> for the lemonade stand. Mum asks: was it worth it?</p>
          <p className="mb-2">&quot;We used it 200 times!&quot; doesn&apos;t answer her. &quot;Each cup takes 2 minutes less&quot; is better, but maybe you were getting faster anyway. So you look at your friend&apos;s stand, which <b>didn&apos;t</b> get a juicer: they got a bit faster too. Only the extra speed is the juicer&apos;s.</p>
          <p>Then you count everything the juicer really cost (the juicer, the electricity, the new cups), and you write it on one page that adds up to the penny. Now Mum can decide to buy a second one.</p>
        </Box>
        <P>{"Enterprise AI contracts rarely die because the model is bad. They die at renewal, when a budget owner who never used the tool asks \"what are we getting for this?\" and gets a usage chart. This project is the answer an FDE brings to that meeting: exact cost per department, time saved measured in the customer's own systems against teams that didn't have the tool yet, and ROI with an honest interval, in their metrics, on one page."}</P>
        <Box kind="review" title="What this project proves to an employer">
          {`**${project.shows}** It takes cost engineering (telemetry, exact money, versioned prices, attribution), causal measurement (a counterfactual, control groups, honest uncertainty), and the judgment to say "not proven" for a department when the data says so.`}
        </Box>
        <H3>What you&apos;ll build</H3>
        <Bullets items={[
          "**A telemetry pipeline**: OpenTelemetry GenAI spans in over OTLP, deduplicated, priced at the rate of the day in exact integer pico-dollars.",
          "**Attribution** of every cost (tokens, APIs, a GPU node, a vector DB, licences, the platform fee) to the department that caused it, history-aware, with a visible Unattributed line.",
          "**A time-saved estimator** (difference-in-differences for a staggered rollout) on the customer's own handle times, with a team bootstrap and small-sample intervals.",
          "**A dashboard** per department: cost vs value, ROI with interval, their KPI, a verdict, reconciliation against the invoice, data quality. Plus JSON and CSV.",
          "**Proof**: 13 tests (every guarantee mutation-tested), and a coverage study on 30 simulated companies with known answers.",
        ]} />
        <div className="my-4"><a href="/samples/northwind-roi-report.html" target="_blank" className="btn btn-primary">Open the sample dashboard ↗</a></div>
      </Section>

      <Section id="concepts" title="Concepts, explained simply">
        <P>Each idea comes in three layers: 🧸 the kid version, 🎓 the grown-up version, and 🎯 why it matters here.</P>
        <div className="grid gap-4 md:grid-cols-2">{concepts.map((c) => <Concept key={c.term} c={c} />)}</div>
      </Section>

      <Section id="architecture" title="How it all fits">
        <CodeBlock lang="text" filename="from an LLM call to a line in the CFO's report" code={` AI apps ── OTLP ──► collector (keep GenAI spans, delete content, tag batch jobs)
                         │  POST /v1/traces
                         ▼
 otlp.py      gen_ai.request.model · usage.input/output/cache tokens · user.id · app.task.id
 ingest.py    span id seen? → duplicate · price of THAT day → cost in pico-$ (stored)
 attribution  user + date → team → department (directory history)   no user → Unattributed
              + metered APIs + GPU node / vector DB by usage + licences + platform by seat-days

 customer systems ── POST /v1/tasks ──► handle time per ticket / claim / contract (THEIR data)
 value.py     fit team + week effects on work done WITHOUT the tool
              predict rollout teams' counterfactual minutes → hours saved
              resample teams → 95% interval (small-sample t)

 roi.py       value = hours × their loaded rate · ROI = value / cost − 1 · verdict
              reconcile vs invoice · data quality · teams < 5 people merged
 dashboard    one HTML page · /api/report (JSON) · /api/report.csv`} />
        <Box kind="why">Cost comes from our telemetry; value comes from the customer&apos;s systems. Keeping those two sources separate is what makes the number credible: we never grade our own homework with our own usage data.</Box>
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
        <Box kind="eli5">Just <b>uv</b>. No model, no GPU, no cloud account: the project ships with a simulated customer whose true answers are known, so you can check the pipeline gets them right.</Box>
        <CodeBlock code={`# macOS
brew install uv
# Linux / WSL 2
curl -LsSf https://astral.sh/uv/install.sh | sh`} />
      </Section>

      <Section id="project-setup" title="Folder & project setup">
        <CodeBlock code={`uv init --app --package --name finops-roi --python 3.12 09-finops-roi
cd 09-finops-roi
uv add fastapi "uvicorn[standard]" pydantic
uv add --dev pytest httpx
mkdir -p config tests scripts deploy docs`} />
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
make test        # 13 passed
make simulate    # ~3 s
make report`} />
        <CodeBlock lang="text" filename="make report (real output)" code={`Northwind Mutual · 2026-01 to 2026-06
total cost $75,185.05 · measured value $367,294 (95% CI $262,419–$477,410) · ROI +389% [+249%, +535%]

department                 cost      value     ROI           95% CI   handle time  verdict
Legal                     6,666     95,032  +1326%  [+797%, +1898%]        -20.6%  pays for itself
Customer Support         16,707     96,787   +479%   [+423%, +537%]        -18.4%  pays for itself
Claims                   12,763     69,014   +441%   [+316%, +570%]        -12.9%  pays for itself
Underwriting             10,532     44,229   +320%   [+119%, +529%]         -8.9%  pays for itself
Finance Operations       17,778     53,959   +204%   [+139%, +270%]        -12.7%  pays for itself
Engineering              10,634      8,273    -22%    [-131%, +90%]         -2.4%  not proven

unattributed cost $104.77 · reconciliation:
  2026-03  invoice $112.23  ours $112.13  (-0.09%)   at today's prices: -7.7%
  2026-04  invoice $220.67  ours $220.34  (-0.15%)   at today's prices: -7.6%
  2026-05  invoice $254.79  ours $254.13  (-0.26%)   at today's prices: -3.7%
  2026-06  invoice $275.14  ours $274.27  (-0.32%)   at today's prices: -0.3%`} />
        <H3>The dashboard</H3>
        <CodeBlock code={`make serve      # http://127.0.0.1:8099 · JSON at /api/report · CSV at /api/report.csv`} />
        <P>{"Or open the [sample dashboard](/samples/northwind-roi-report.html), generated from the run above. It's a single HTML file with no scripts: print it to PDF for a QBR."}</P>
        <H3>Send it real telemetry</H3>
        <CodeBlock code={`# any OpenTelemetry SDK, pointed at the service:
export OTEL_EXPORTER_OTLP_TRACES_ENDPOINT=http://127.0.0.1:8099/v1/traces
export OTEL_EXPORTER_OTLP_PROTOCOL=http/json
export OTEL_EXPORTER_OTLP_HEADERS="authorization=Bearer dev-ingest-token"
# and on every model-call span: user.id and app.task.id`} />
      </Section>

      <Section id="measurements" title="Measured results">
        <H3>Does the method find the truth? (make prove: 30 companies × 6 departments)</H3>
        <CodeBlock lang="text" filename="scripts/prove.py (real output)" code={`30 simulated companies × 6 departments = 180 estimates
95% interval contains the true hours saved: 95% of the time
mean error  DiD -1.9% · before/after +152.9% · vendor claim +386.1%

department             coverage      DiD  before/after   vendor
Claims                      97%    -0.8%        +89.4%    +128%
Customer Support            97%    -0.3%        +63.8%    +354%
Engineering                 97%    -1.4%       +490.8%   +1375%
Finance Operations          97%    -0.0%       +101.8%    +369%
Legal                      100%    -2.9%        +55.8%     -45%
Underwriting                83%    -5.7%       +115.5%    +136%`} />
        <Bullets items={[
          "**Difference-in-differences is right on average** (−1.9%, slightly conservative) and its interval covers the truth 95% of the time overall.",
          "**Before/after overstates by 153% on average**, and by 491% for Engineering, where the true effect is tiny: almost all of the \"saving\" is the company-wide trend.",
          "**The vendor-style claim is wrong in both directions**: +1,375% for Engineering, −45% for Legal, where a single use saves far more than 15 minutes. It's not even a consistent over-estimate.",
          "**Underwriting covers 83%**: it has the fewest tasks per week, so its interval is the least reliable. That's worth saying out loud to the customer.",
        ]} />
        <H3>Do the costs add up?</H3>
        <Bullets items={[
          "**Against the invoice**: −0.09% to −0.32% per month, which is the 0.3% of telemetry the simulator drops on purpose.",
          "**Pricing at today's rate** instead of the rate on the day: −7.7% for the months before the price cut.",
          "**Departments + Unattributed = total**, to the cent, every time (tested).",
          "**Volume**: 233,770 tasks and about 109,000 LLM calls simulated in about 3 s; the full report with 400 bootstrap resamples per department in about 5 s.",
        ]} />
        <H3>Do the tests catch mistakes? (mutation testing)</H3>
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th>We broke…</th><th>Caught</th></tr></thead>
            <tbody>
              {["Deduplication (retried spans counted twice)", "Versioned prices (always today's price)", "History-aware attribution (charge the current team)", "Largest-remainder rounding (round each part)", "Control teams (fit on rollout teams only = before/after)", "Small-team merging", "Cached-token normalisation (bill cached tokens twice)"].map((m) => <tr key={m}><td>{m}</td><td>✓</td></tr>)}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="lessons" title="What broke when we ran it">
        <P>{`${lessons.length} problems found by running this. Most are about statistics, which is exactly where ROI claims usually go wrong without anyone noticing.`}</P>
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
        <H3>Experiment 1: no control teams</H3>
        <P>{"In `simulate.py`, change the rollout so every team adopts (`waves = [WAVES[i % 2] for i in range(d.teams)]`). Run `make simulate report`. Weeks where everyone has the tool can't be compared with anyone; watch the estimate lose its footing."}</P>
        <H3>Experiment 2: a bigger trend</H3>
        <P>{"Set the trend to `math.exp(-0.02 * week)` and rerun `make prove` with `RUNS=10`. Difference-in-differences stays accurate; before/after gets much worse."}</P>
        <H3>Experiment 3: forget the licences</H3>
        <P>{"Set `usd_per_user_month` to 0 and the platform fee to 0 in `config/prices.json`, then `make report`. Watch ROI jump to thousands of percent. Now imagine presenting that to a CFO."}</P>
        <H3>Experiment 4: a price change you didn&apos;t record</H3>
        <P>{"Delete the second `frontier-large` entry from the price book and `make simulate report`: the reconciliation table shows exactly which months now disagree with the invoice."}</P>
        <H3>Experiment 5: send a span twice</H3>
        <CodeBlock code={`make serve &
python3 -c "import json;print(json.dumps({'resourceSpans':[{'scopeSpans':[{'spans':[{'traceId':'t','spanId':'demo1','startTimeUnixNano':'1772000000000000000','attributes':[{'key':'gen_ai.request.model','value':{'stringValue':'frontier-small'}},{'key':'gen_ai.usage.input_tokens','value':{'intValue':'1000'}},{'key':'gen_ai.usage.output_tokens','value':{'intValue':'200'}},{'key':'user.id','value':{'stringValue':'u0001'}}]}]}]}]}))" > span.json
for i in 1 2; do curl -s localhost:8099/v1/traces -H 'authorization: Bearer dev-ingest-token' -H 'content-type: application/json' -d @span.json; echo; done
# first: accepted 1 · second: duplicates 1`} />
      </Section>

      <Section id="production" title="Taking it to production">
        <Bullets items={[
          "**Agree the method before the rollout.** Which KPI per department, which hourly rate, which teams are held back and for how long. Write it down with the sponsor; it's much harder to agree after the numbers exist.",
          "**Instrument once, at the collector.** Every app exports OTLP; the collector keeps GenAI spans, strips content and adds missing attribution (see `deploy/otel-collector.yaml`).",
          "**Get the task data from the system of record.** Ticketing, case management, the contract system. Handle time is one metric; cycle time, first-contact resolution or error rates may matter more to a given department.",
          "**Load the real contract.** Committed-use discounts, tiered pricing and credits belong in the price book; reconcile monthly and investigate anything over 1%.",
          "**Scale the storage when needed.** SQLite is fine for one customer for a year. For many customers or years, the same schema maps to Postgres, DuckDB or the customer's warehouse.",
          "**Watch for spillovers.** If control teams start using the tool unofficially, or treated teams pick up their colleagues' work, the comparison weakens. Track usage by team to spot it.",
          "**Report quarterly, with the interval.** A CFO who sees \"not proven\" for one department and \"pays for itself\" for five trusts all six numbers.",
        ]} />
      </Section>

      <Section id="security-review" title="CFO questions cheat sheet">
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th className="w-2/5">The CFO asks</th><th>Your answer</th></tr></thead>
            <tbody>{reviewQA.map(([q, a]) => <tr key={q}><td className="font-medium">{q}</td><td><Md>{a}</Md></td></tr>)}</tbody>
          </table>
        </div>
      </Section>

      <Section id="interview" title="Interview talking points">
        <Box kind="review" title="Say it in 30 seconds">
          &quot;I built a FinOps pipeline that attributes every AI cost, from tokens to licences, to the department that caused it, priced exactly at the rate of the day and reconciled against the invoice. Value is measured in the customer&apos;s own systems: a difference-in-differences estimate against teams that hadn&apos;t received the tool yet, with team-level bootstrap intervals. I validated it on 30 simulated companies with known answers: within 2% on average, 95% interval coverage, while before/after was off by 150%.&quot;
        </Box>
        <Bullets items={[
          "**Why not before/after?** Everyone gets faster for reasons that have nothing to do with AI. Without a comparison group, you credit the AI with all of it.",
          "**Why the customer's data and not your telemetry?** Telemetry proves usage, not value. Value has to be measured where the work is recorded.",
          "**Hardest part?** Honest uncertainty with few teams: the first intervals were all zero-width or started at zero, and only the coverage study showed the fix worked.",
          "**What would you add next?** More KPIs per department (quality, not just speed), cohort views of adoption, and automated monthly true-up against invoices.",
        ]} />
      </Section>

      <Section id="get-code" title="Get the code">
        <P>The download includes the pipeline, the dashboard, the simulator, tests, the coverage study and a collector config. Only uv is needed.</P>
        <div className="my-4 flex flex-wrap gap-3">
          <a href={zip} download className="btn btn-primary">⬇ Download ZIP</a>
          {gh ? <a href={gh} className="btn" target="_blank" rel="noreferrer">View on GitHub ↗</a> : null}
          <a href="/samples/northwind-roi-report.html" target="_blank" className="btn">Sample dashboard ↗</a>
        </div>
        {gh ? (
          <CodeBlock code={`git clone ${cloneUrl}
cd ${siteConfig.projectsRepo}/${project.repo}
make setup test simulate report`} />
        ) : (
          <CodeBlock code={`unzip ${project.dir}.zip
cd ${project.dir}
make setup test simulate report`} />
        )}
      </Section>
    </>
  );
}
