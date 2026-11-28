import type { ConceptDef, FileEntry } from "@/components/Teach";

export const projectDir = "09-finops-roi";

export const concepts: ConceptDef[] = [
  {
    term: "Why enterprise AI gets cancelled",
    eli5: "If your parents pay for piano lessons and **never hear you play**, the lessons stop, even if you're getting good.",
    grown: "Renewals are decided by a budget owner who didn't use the tool. Usage dashboards (\"10,000 prompts!\") don't answer their question: did this make my department better, by how much, at what cost?",
    why: "An FDE who can show cost and value per department, in the customer's own metrics, is the reason an account renews and expands.",
  },
  {
    term: "Cost attribution",
    eli5: "When the family orders pizza, you write down **who ate which slices**, so everyone pays their share.",
    grown: "Every cost line (tokens, API calls, GPU time, licences) is assigned to the department that caused it, through the person and the date. Costs that can't be assigned go into a visible \"Unattributed\" bucket, never silently spread around.",
    why: "\"AI costs $75k\" starts an argument. \"Legal spent $6.7k and saved $95k\" starts a renewal.",
  },
  {
    term: "OpenTelemetry GenAI conventions",
    eli5: "Everyone fills in the **same form** for every AI call: which model, how many words in, how many out.",
    grown: "OpenTelemetry defines standard span attributes for model calls: `gen_ai.request.model`, `gen_ai.usage.input_tokens`, `gen_ai.usage.output_tokens`, cache reads and writes. We add `user.id` and `app.task.id` for attribution.",
    why: "Any app, in any language, using any SDK, can feed the same pipeline. No vendor lock-in, and it's what the customer's platform team already runs.",
  },
  {
    term: "Exact money",
    eli5: "If you add up **a million tiny crumbs** with a wobbly scale, the total comes out wrong. Count the crumbs instead.",
    grown: "Floats drift. Costs are integers in pico-dollars (10⁻¹² USD), so `tokens × price per million` is exact. Rounding to cents happens once, with the largest-remainder method, so the parts add up to the total.",
    why: "The first thing a finance analyst does is add your department column. If it's a cent off, they stop trusting every other number.",
  },
  {
    term: "Versioned prices",
    eli5: "Ice cream got cheaper on Friday. Thursday's ice cream still **cost Thursday's price**.",
    grown: "Each model has a list of rates with effective dates. A call is priced with the rate in force at its timestamp, and the cost is stored at ingest so later price changes don't rewrite history.",
    why: "Pricing everything at today's rate was off by 7.7% against the invoice in the months before our example price cut.",
  },
  {
    term: "Slowly changing dimensions",
    eli5: "Sam was in the **red team in March** and the **blue team in April**. March's pizza goes on the red team's bill.",
    grown: "The directory keeps history: one row per person per period, with `valid_from` and `valid_to`. Costs and tasks join on the date, so a reorg doesn't move last quarter's numbers.",
    why: "Otherwise a single heavy user changing teams makes one department's ROI jump and another's collapse, retroactively.",
  },
  {
    term: "Total cost of ownership",
    eli5: "A puppy doesn't just cost the **puppy**: there's food, the vet, the lead.",
    grown: "Tokens are the cheap part. Real cost includes per-seat licences, metered APIs (OCR, search), shared infrastructure (a GPU node, a vector database) and the platform or contract fee.",
    why: "With tokens only, our dashboard claimed 4,000% ROI. Nobody believes that, and they're right.",
  },
  {
    term: "Counterfactual",
    eli5: "To know if the umbrella helped, you'd have to know **how wet you'd have got without it**.",
    grown: "Time saved isn't observable. It's the difference between what happened and what would have happened without the tool, which we have to estimate.",
    why: "Every ROI claim is a counterfactual claim. The only question is whether you estimate it honestly.",
  },
  {
    term: "Difference-in-differences",
    eli5: "Two classes both got faster at sums this term. The class with the **new app** got faster *than the other class*: that extra bit is the app.",
    grown: "Compare the change in teams that got the tool with the change in teams that didn't (yet), over the same weeks. Anything that hit everyone (seasons, a backlog clearing, new hires ramping up) cancels out.",
    why: "Before/after comparisons overstated savings by 153% on average in our simulations, because everyone was getting faster anyway.",
  },
  {
    term: "Staggered rollout and control teams",
    eli5: "Give the new app to **some classes first** and keep a couple waiting. Then you can compare.",
    grown: "Rolling out in waves, with at least two teams per department held back, creates the comparison groups the estimate needs. We use the imputation estimator (Borusyak, Jaravel & Spiess), which handles waves correctly.",
    why: "This is a deployment decision, made on day one. An FDE who asks for it gets provable ROI; one who doesn't gets a debate.",
  },
  {
    term: "Confidence intervals that tell the truth",
    eli5: "Instead of \"you saved exactly 2,016 hours\", you say \"**between 1,819 and 2,217**, most likely\".",
    grown: "Tasks within a team move together, so we resample whole teams (cluster bootstrap) and, with only 5–8 teams per department, widen the interval with a small-sample t correction. Checked on 180 simulated estimates: it contains the truth 95% of the time.",
    why: "\"Not proven\" is a valid, trust-building answer. Engineering's interval includes zero, and the dashboard says so.",
  },
  {
    term: "Measuring without surveillance",
    eli5: "You count how many **pizzas the class** ate, not how many slices each child had.",
    grown: "No prompt or completion text is stored. Nothing is reported per person, and teams smaller than five people are merged before anything is shown.",
    why: "Works councils and unions can block a rollout. A design that can't be turned into productivity monitoring removes their strongest objection.",
  },
];

export interface FilePhase { id: string; title: string; intro: string; files: FileEntry[] }

export const phases: FilePhase[] = [
  {
    id: "p9-setup",
    title: "Phase A — Project setup and the price book",
    intro: "Python 3.12 with **uv**. FastAPI for the ingest endpoints and the dashboard; everything else (exact money, the estimator, the bootstrap) is the standard library.",
    files: [
      {
        path: "pyproject.toml",
        role: "Dependencies and the `finops-roi` command.",
        eli5: "The shopping list: three items.",
        why: [
          "No numpy, pandas or statsmodels: the estimator is ~100 lines of plain Python, so you can read every step a finance team might question.",
          "SQLite (standard library) holds everything. A customer's six months fit comfortably; move to Postgres or a warehouse when it doesn't.",
        ],
      },
      {
        path: "Makefile",
        role: "One command per step.",
        eli5: "Labelled buttons.",
        why: ["`make simulate`, `make report` and `make serve` show the whole story in seconds. `make prove` checks the statistics on 30 simulated companies."],
      },
      {
        path: "config/prices.json",
        role: "Rates with effective dates, metered APIs, shared costs, licences, the platform fee.",
        eli5: "The price list on the wall, including the old prices.",
        why: [
          "These are **example** rates with placeholder model names. Use the customer's contract: list prices are rarely what an enterprise pays.",
          "`frontier-large` has two entries: output drops from $15 to $12 per million tokens on 2026-05-15. Calls before that date keep the old price.",
          "Licences and the platform fee are where most of the cost is. Leave them out and ROI is fiction (lesson #3).",
        ],
      },
    ],
  },
  {
    id: "p9-cost",
    title: "Phase B — Telemetry in, exact cost out",
    intro: "From an OpenTelemetry span to an exact, attributed cost.",
    files: [
      {
        path: "src/finops_roi/money.py",
        role: "Integer pico-dollars, largest-remainder rounding, exact allocation.",
        eli5: "Counting crumbs, not weighing them.",
        why: [
          "`token_cost_pico` refuses prices with more than 6 decimals instead of silently rounding.",
          "`to_cents_exact`: floor every part, then give the leftover cents to the largest remainders. The departments always add up to the total.",
          "`allocate` does the same for shared costs (a $1,650 GPU node split 7:2:1), so the shares add up to the bill exactly.",
        ],
      },
      {
        path: "src/finops_roi/pricing.py",
        role: "The versioned price book.",
        eli5: "Look up the price on the day you bought it.",
        why: [
          "`rate(model, on)` uses a binary search over effective dates. No price for that date raises an error: an unpriced call is counted in data quality, not priced at zero.",
          "Cached input, cache writes and batch discounts are separate terms: providers bill them differently.",
        ],
      },
      {
        path: "src/finops_roi/otlp.py",
        role: "Parses OTLP/HTTP JSON and picks out LLM calls.",
        eli5: "Reading the standard form everyone filled in.",
        why: [
          "Only spans with `gen_ai.usage.input_tokens` are LLM calls; HTTP and database spans are skipped.",
          "OTLP JSON encodes 64-bit integers as strings: `_value` converts them.",
          "Input tokens are normalised to **uncached** tokens, because cached and cache-write tokens have their own price. Providers disagree on whether \"input\" includes cached tokens: check one invoice line before trusting any pipeline.",
          "Impossible counts (cached > input) are rejected with a reason, and OTLP's `partialSuccess` reports them back to the exporter.",
        ],
      },
      {
        path: "src/finops_roi/store.py",
        role: "The SQLite schema: telemetry, the customer's data, finance data.",
        eli5: "Three drawers, for three different owners.",
        why: [
          "`events.span_id` is the primary key: an exporter retry inserts nothing the second time.",
          "`tasks` come from the customer's ticketing system, not from our telemetry. Value is measured in THEIR data.",
          "`directory` has `valid_from`/`valid_to`: history, not a snapshot.",
        ],
      },
      {
        path: "src/finops_roi/ingest.py",
        role: "Stores calls with their cost; counts duplicates, gaps and unpriced models.",
        eli5: "The front desk that stamps every receipt and spots copies.",
        why: [
          "Cost is computed once, at ingest, with the price of the day, and stored. Re-pricing is an explicit operation, never a side effect.",
          "Every anomaly increments a counter in `ingest_log`, shown on the dashboard as data quality.",
        ],
      },
      {
        path: "src/finops_roi/attribution.py",
        role: "Costs per month per department, including licences, the platform fee and shared infrastructure.",
        eli5: "Splitting the pizza bill.",
        why: [
          "The SQL join is on the person AND the date range: a cost lands on the team the person was in that day.",
          "Licences are pro-rated by the days a person's team had the tool; the platform fee is shared by those seat-days.",
          "The GPU node is split by local-model tokens and the vector DB by embedding tokens, per month, exactly.",
        ],
      },
    ],
  },
  {
    id: "p9-value",
    title: "Phase C — Measuring time saved",
    intro: "The statistical heart of the project. Read the docstring of `value.py` first; it explains the method in plain words.",
    files: [
      {
        path: "src/finops_roi/value.py",
        role: "The imputation difference-in-differences estimator, with a cluster bootstrap and a small-sample correction.",
        eli5: "Comparing the classes with the app against the classes without it, week by week.",
        why: [
          "Tasks are grouped into team-week cells (a few hundred per department instead of hundreds of thousands of tasks), so the estimator and the bootstrap run in a second or two.",
          "`_fit` estimates team and week effects by alternating projections, on untreated work only. No matrix library needed.",
          "`_att` predicts counterfactual minutes for treated team-weeks, with a smearing factor to go from log to plain minutes (lesson #4), and returns log(actual / counterfactual).",
          "The interval resamples whole teams and uses a t distribution with (teams − 1) degrees of freedom (lesson #5).",
          "The before/after and \"15 minutes per use\" estimates are computed too, only to show on the dashboard how wrong they are.",
        ],
        watch: "The effect is intent-to-treat: averaged over every task of teams that have the tool, used or not. That's the right number for a licence decision, and it's smaller than \"time saved when used\".",
      },
    ],
  },
  {
    id: "p9-report",
    title: "Phase D — ROI, reconciliation and the dashboard",
    intro: "Turning numbers into the page a sponsor reads in two minutes and a finance analyst checks for an hour.",
    files: [
      {
        path: "src/finops_roi/roi.py",
        role: "Per-department cost, value, ROI with intervals, payback, KPIs; reconciliation; data quality; teams.",
        eli5: "The report card.",
        why: [
          "Value = hours saved × the department's loaded hourly rate, **their** number. ROI intervals come straight from the hours interval.",
          "KPIs are in their units: \"first-pass contract review 74.6 min vs 94.7 without the tool\".",
          "`reconcile` compares our cost with the invoice per provider per month, and also shows what pricing at today's rate would give.",
          "`teams` merges any team under 5 people before anything is shown.",
        ],
      },
      {
        path: "src/finops_roi/dashboard.py",
        role: "One self-contained HTML page with inline SVG charts.",
        eli5: "A poster you can pin on any wall.",
        why: [
          "No JavaScript, no CDN: it opens on a locked-down laptop, attaches to an email, and prints to PDF for a quarterly business review.",
          "Every department gets a verdict: \"Pays for itself\" only when the whole interval is above zero; \"Not proven yet\" when it spans zero.",
          "\"Three ways to count hours saved\" puts the vendor claim and before/after next to the honest number. That table wins the argument.",
        ],
      },
      {
        path: "src/finops_roi/server.py",
        role: "OTLP ingest, task feed, the dashboard, JSON and CSV.",
        eli5: "The post box and the notice board.",
        why: [
          "`POST /v1/traces` is a standard OTLP/HTTP endpoint: point any exporter or collector at it.",
          "The report is cached until new data arrives, because the bootstrap takes seconds.",
          "Separate tokens for ingest and for reading the report.",
        ],
      },
      {
        path: "src/finops_roi/cli.py",
        role: "`finops-roi simulate | report | serve`.",
        eli5: "The remote control.",
        why: ["`report` prints the department table, verdicts and reconciliation in the terminal."],
      },
      {
        path: "deploy/otel-collector.yaml",
        role: "An OpenTelemetry Collector pipeline in front of the service.",
        eli5: "A sorting office: keeps the AI letters, throws away the contents, adds missing names.",
        why: [
          "Filters to GenAI spans only and deletes prompt/completion attributes, so content never reaches the FinOps service even if an SDK records it.",
          "Adds a `user.id` for batch services that run without a user, so their cost lands on a team instead of \"Unattributed\".",
          "Retries are safe because the service deduplicates by span id.",
        ],
      },
    ],
  },
  {
    id: "p9-proof",
    title: "Phase E — Proving the method",
    intro: "A simulator with a known answer, unit tests, and a coverage study across 30 simulated companies.",
    files: [
      {
        path: "src/finops_roi/simulate.py",
        role: "Northwind Mutual: six departments, 35 teams, 178 people, half a year, with known true effects.",
        eli5: "A practice exam where we wrote the answers first.",
        why: [
          "Everything that fools naive methods is built in: a company-wide speed-up trend, seasonal peaks, an adoption ramp, people changing teams.",
          "Everything that breaks cost pipelines too: retried spans, spans without a user, 0.3% lost telemetry, a mid-May price cut, batch jobs.",
          "The true hours saved are written to `truth.json` and never read by the estimator.",
        ],
      },
      {
        path: "scripts/prove.py",
        role: "30 simulated companies: coverage and bias for all three methods.",
        eli5: "Taking the practice exam 30 times to check the marking is fair.",
        why: ["Reports how often the 95% interval contains the truth, and the average error of difference-in-differences, before/after and the vendor claim."],
      },
      {
        path: "tests/conftest.py",
        role: "A tiny noiseless company where the true effect is exactly recoverable.",
        eli5: "A sum where you already know the answer.",
        why: ["With no noise, the estimator must return exactly −20%; before/after must not."],
      },
      {
        path: "tests/test_money_pricing_otlp.py",
        role: "Exact money, versioned prices, OTLP parsing, deduplication.",
        eli5: "Checking the till.",
        why: ["Includes the cached-token normalisation and an impossible span (cached > input)."],
      },
      {
        path: "tests/test_attribution_value_roi.py",
        role: "History-aware attribution, the estimator, cents that add up, small-team merging.",
        eli5: "Checking the pizza bill and the report card.",
        why: ["`test_no_effect_means_no_savings`: with zero true effect, our estimate is zero while before/after still claims savings."],
      },
      {
        path: "tests/test_server.py",
        role: "The API end to end.",
        eli5: "Posting a letter and reading the notice board.",
        why: ["Auth, ingest, duplicate detection, the JSON report, the HTML verdict and the CSV export."],
      },
    ],
  },
];

export const threats: [string, string, string, string][] = [
  ["Exporter retries send a span twice", "Inflated cost", "Span id is the primary key; duplicates counted, not stored", "`test_ingest_dedupes_retries_and_counts_gaps`"],
  ["Cached tokens billed at the full input rate", "Overstated cost", "Normalise to uncached input; cached and cache-write priced separately", "`test_otlp_parsing_normalises_cached_tokens`"],
  ["Mid-month price change applied to the whole month", "Mismatch with the invoice (up to 7.7%)", "Rate in force at each call's timestamp, stored at ingest", "`test_price_in_force_on_the_day`, reconciliation"],
  ["Float rounding", "Departments don't add up to the total", "Integer pico-dollars + largest-remainder rounding", "`test_cents_add_up_exactly`, `test_report_adds_up_to_the_cent`"],
  ["Someone changes team", "Last quarter's numbers move", "Directory history joined on the date", "`test_costs_follow_people_when_they_move`"],
  ["Calls without a user id", "Costs silently spread or lost", "Visible \"Unattributed\" bucket; collector can tag batch jobs", "same test, data-quality panel"],
  ["ROI from tokens only", "Absurd ROI, lost credibility", "Licences, platform fee, APIs and shared infrastructure included", "`test_report_adds_up_to_the_cent` (seats)"],
  ["Crediting a general trend to the AI", "Savings overstated (+153% on average)", "Difference-in-differences against teams without the tool", "`test_estimator_recovers_a_known_effect_despite_a_trend`"],
  ["Claiming savings that don't exist", "A renewal built on fiction", "Zero effect gives zero savings; interval decides the verdict", "`test_no_effect_means_no_savings`"],
  ["Overconfident intervals", "\"Proven\" when it isn't", "Team bootstrap + small-sample t; coverage checked at 95%", "`make prove`"],
  ["The dashboard becomes employee monitoring", "Works council blocks the rollout", "No content stored, nothing per person, teams < 5 merged", "`test_small_teams_are_merged`"],
  ["Prompts leak into the cost pipeline", "Sensitive data in a finance tool", "Collector deletes content attributes; schema has no text columns", "`deploy/otel-collector.yaml`, schema"],
];

export const techniques: [string, string, string, string, string][] = [
  ["Cost", "Counting tokens", "Parse each provider's usage object", "OpenTelemetry GenAI spans: one pipeline for every app and SDK", "otlp.py"],
  ["Cost", "Adding up money", "Floats", "Integer pico-dollars; round once, largest remainder", "money.py"],
  ["Cost", "Price changes", "Today's price list", "Effective-dated rates, price stored at ingest", "pricing.py"],
  ["Cost", "Shared infrastructure", "Ignore it, or split evenly", "Split by the usage that drives it, exactly", "attribution.py"],
  ["Cost", "What \"cost\" includes", "Tokens", "Tokens + APIs + infrastructure + licences + platform", "attribution.py"],
  ["Attribution", "Who spent it", "Today's org chart", "Directory history, joined on the date", "attribution.py"],
  ["Attribution", "Unknown spender", "Spread it around", "A visible Unattributed line; fix at the collector", "roi.py, otel-collector.yaml"],
  ["Value", "Time saved", "\"15 min per AI use\"", "Handle times from the customer's systems", "value.py"],
  ["Value", "What would have happened anyway", "Before/after", "Difference-in-differences vs teams without the tool", "value.py"],
  ["Value", "Waves of rollout", "One before/after date", "Imputation estimator for staggered adoption", "value.py"],
  ["Value", "Uncertainty", "None, or task-level standard errors", "Team bootstrap + small-sample t; coverage verified", "value.py, prove.py"],
  ["Trust", "Do the numbers match finance?", "Hope", "Monthly reconciliation against the invoice", "roi.py"],
  ["Trust", "Is the method right?", "Trust me", "Simulator with known answers, 30-run coverage study", "simulate.py, prove.py"],
  ["Trust", "Privacy", "Per-user dashboards", "No content, no per-person numbers, k ≥ 5 teams", "roi.py"],
];

export const lessons: [string, string, string][] = [
  [
    "Every confidence interval started at zero",
    "The first run gave sensible estimates (Support 1,420 hours vs a true 1,475) but every 95% interval was `[0, …]`. With one control team out of four, about a third of the bootstrap resamples didn't contain the control team at all. Without anyone to compare against, the estimate collapsed to zero.",
    "Redraw any resample that leaves treated weeks with no comparison team. And, more importantly, see the next lesson.",
  ],
  [
    "With three teams, you can't measure uncertainty at all",
    "Resampling within each rollout cohort fixed the zeros, but the intervals shrank to nothing: Legal `[759, 759]`. With three teams per department, each cohort was a single team, and resampling one team always returns that team.",
    "This is a deployment lesson, not a code fix. We redesigned the simulated rollout to look like a large enterprise: 4–8 teams per department, two held back as controls. On a real customer, ask for that on day one, before the tool reaches everyone.",
  ],
  [
    "The dashboard claimed 4,000% ROI",
    "Tokens, metered APIs and shared infrastructure for six months came to $9,303 against $382,060 of value. Legal showed +32,060%. Nobody would believe it, and the first question would be \"where are the licences?\".",
    "Add per-seat licences (pro-rated from each team's rollout date) and the platform fee (shared by seat-days). Total cost became $75,185, ROI +389%, and Engineering turned out to cost more than it saves. LLM tokens alone were about 1% of the real cost.",
  ],
  [
    "The estimate overstated savings by 3–5%",
    "Across 30 simulated companies, difference-in-differences was biased by about +3% overall and +5% for Support. The model works on log minutes, so exp(prediction) is a geometric mean; hours saved are sums of plain minutes. When the tool helps only some of a team's tasks, the two diverge.",
    "Predict counterfactual minutes directly: exp(team + week) times a smearing factor (arithmetic / geometric mean in untreated cells). Bias went to −1.9%, slightly conservative, which is the right side to err on for a CFO.",
  ],
  [
    "The 95% interval covered the truth only 78% of the time",
    "Percentile bootstrap intervals with 5–8 clusters are too narrow; the coverage study made that measurable instead of theoretical.",
    "Use the bootstrap standard error × √(G/(G−1)) with a t distribution on G−1 degrees of freedom. Coverage: 95% across 180 estimates. Engineering's interval now includes zero, which is the honest verdict.",
  ],
  [
    "The report started in March",
    "Months came from the cost table, and there's no AI cost before the rollout. The baseline months, which the whole comparison rests on, disappeared from the report.",
    "Take the months from the customer's task data, so the report always shows the baseline before any spend.",
  ],
];

export const reviewQA: [string, string][] = [
  ["Does your cost match our invoice?", "Within 0.1–0.3% per month in our example; the difference is telemetry that never arrived. The reconciliation table shows it per provider per month, and you can true-up to the invoice if you prefer."],
  ["Why is the value lower than the vendor said?", "The vendor counted 15 minutes per AI use. We measured handle times in your systems and subtracted what would have happened anyway, using teams that didn't have the tool. On simulated data with known answers, the vendor method overstated by 386% on average; ours was within 2%."],
  ["How sure are you?", "Every number has a 95% interval, checked on 30 simulated companies to contain the truth 95% of the time. A department is marked \"pays for itself\" only when the whole interval is positive."],
  ["Is hours saved the same as money saved?", "No. Hours are capacity. They become money when you decide what to do with them: absorb growth without hiring, cut overtime, faster turnaround. The report values them at your loaded hourly rate so you can compare with cost."],
  ["Which hourly rate do you use?", "Yours: the loaded cost per hour per department from your finance team, in the configuration, visible in the report."],
  ["Can managers see individual employees?", "No. No prompts are stored, nothing is reported per person, and teams under five people are merged."],
  ["What do we need to provide?", "Task records with handle times from your ticketing or case system, the directory history, the rollout dates, your contract rates, and an agreement to hold back a couple of teams per department during rollout."],
  ["What about Engineering?", "Its interval runs from −131% to +90%. Not proven. Either the effect is small, or handle time per PR isn't the right metric for them. Worth a conversation before renewing those seats."],
];
