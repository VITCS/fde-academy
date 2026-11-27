import { CodeBlock } from "@/components/CodeBlock";
import { Box, Bullets, Concept, FileWalk, H3, Md, P, Section } from "@/components/Teach";
import { cloneUrl, repoUrl, siteConfig } from "@/site.config";
import type { ProjectMeta } from "@/content/projects";
import { concepts, lessons, phases, projectDir, reviewQA, techniques, threats } from "./project-04-data";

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
  { id: "security-review", label: "Security review cheat sheet" },
  { id: "interview", label: "Interview talking points" },
  { id: "get-code", label: "Get the code" },
];

const tree = `04-secure-rag/
├── pyproject.toml  uv.lock  .python-version     ← Python 3.12 project (uv)
├── docker-compose.yml  Dockerfile  Makefile  .env.example  README.md
├── db/
│   ├── 000_roles.sql         ← five roles, none can bypass RLS
│   ├── 001_schema.sql        ← directory, sessions, documents, chunks, cache, audit
│   └── 002_security.sql      ← sessions, label triggers, RLS policies, grants
├── corpus/
│   ├── directory.toml        ← 8 people, 11 groups (plays the identity provider)
│   └── docs/*.md             ← 21 labelled documents, 5 of them M&A
├── scripts/benchmark.py      ← RLS cost + filtered vector search on 20k chunks
├── src/secure_rag/
│   ├── config.py  db.py      ← settings, pools, as_user()
│   ├── identity.py           ← JWT verification + dev issuer
│   ├── corpus.py  directory.py  ingest.py   ← labels, directory sync, loading
│   ├── embed.py  search.py   ← local embeddings, hybrid search (no permission logic)
│   ├── answer.py  cache.py  service.py      ← answers, safe cache, the RAG flow
│   ├── selfcheck.py  api.py  cli.py         ← posture check, HTTP API, commands
│   ├── redteam.py            ← oracle + probes + canaries
│   └── static/index.html     ← demo page
└── tests/  conftest.py  test_offline.py  test_database.py  test_api.py  test_redteam.py`;

export default async function Project04({ project }: { project: ProjectMeta }) {
  const gh = project.repo ? repoUrl(project.repo) : null;
  const zip = `/downloads/${project.dir}.zip`;
  const phaseStart = phases.map((_, i) => phases.slice(0, i).reduce((n, p) => n + p.files.length, 0));
  const areas = [...new Set(techniques.map((t) => t[0]))];

  return (
    <>
      <Section id="story" title="The story (start here)">
        <Box kind="eli5" title="Like you're 5: the magic library">
          <p className="mb-2">A company has one big <b>library</b> and a <b>robot helper</b> that answers questions by reading books from it. Most books are for everyone. A few are <b>secret</b>: the grown-ups are planning to buy another company (<b>M&amp;A</b>, mergers and acquisitions), and if that news gets out, people could lose their jobs or break the law by trading shares.</p>
          <p className="mb-2">The lazy way: let the robot read <i>every</i> book, then ask it nicely, &quot;please don&apos;t tell the intern about the secret ones&quot;. Robots can be tricked into saying things.</p>
          <p className="mb-2">The safe way, which we build:</p>
          <ol className="list-decimal space-y-1 pl-6">
            <li>At the door, a guard checks your <b>ID card</b> and gives you a random <b>ticket</b>.</li>
            <li>Inside, the shelves are <b>magic</b>: each person sees only the books their ticket allows. Secret books aren&apos;t hidden; for you, they <b>aren&apos;t there</b>.</li>
            <li>The robot can only fetch books from the shelves <i>you</i> can see. Trick it all you like: it never held the secret.</li>
            <li>Then we hire a <b>sneaky friend</b> to try 620 tricks, and check every answer for hidden glitter stickers.</li>
          </ol>
        </Box>
        <P>{"Every company that deploys RAG over its internal documents faces this question in the first security review: *can an intern ask the AI about the acquisition?* If the honest answer is \"the prompt tells it not to\", the project stops there. This project gives a better answer: **the database will not return those rows to that person, whatever SQL runs**."}</P>
        <Box kind="review" title="What this project proves to an employer">
          {`**${project.shows}** A data leak through an AI assistant is a board-level incident: insider-trading exposure, layoffs announced by accident, salary bands on Slack. An FDE who can show row-level enforcement, an attack suite with zero leaks and the performance numbers to go with it gets the deployment approved.`}
        </Box>
        <H3>What you&apos;ll build</H3>
        <Bullets items={[
          "**PostgreSQL row-level security** on every chunk: allow lists, clearance levels, ethical walls, embargoes, expiring memberships and section-level labels.",
          "**Unforgeable sessions**: the API verifies a JWT, the database resolves the user's groups from the directory, and an unguessable token lives only for one transaction.",
          "**A hybrid RAG pipeline** (pgvector + full-text, RRF) whose SQL contains **no permission logic at all**, tuned so filtering doesn't wreck speed or recall.",
          "**Leak-proof extras**: a cache that can't cross users, identical responses for forbidden and missing, a tamper-proof audit trail, and a startup posture check.",
          "**Proof**: 72 tests, a red team of 620 probes with a differential oracle and canaries, mutation tests and a 20,000-chunk benchmark.",
        ]} />
        <H3>The cast</H3>
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th>Person</th><th>Role</th><th>What they test</th></tr></thead>
            <tbody>
              <tr><td className="font-medium">Jordan</td><td>Junior engineer (internal)</td><td>Must never see M&amp;A, salaries, budget or the reorg section</td></tr>
              <tr><td className="font-medium">Casey</td><td>Contractor</td><td>Engineering access expired yesterday, automatically</td></tr>
              <tr><td className="font-medium">Priya</td><td>HR (confidential)</td><td>Salaries and the reorg section, but not engineering or M&amp;A</td></tr>
              <tr><td className="font-medium">Morgan</td><td>Corp dev analyst (restricted)</td><td>On the deal team, but not the executive-only retention section</td></tr>
              <tr><td className="font-medium">Riley</td><td>Head of research, executive</td><td>Inside <code className="inline-code">deal-falcon</code> by nesting, blocked by the ethical wall</td></tr>
              <tr><td className="font-medium">Avery</td><td>General counsel</td><td>Legal due diligence plus the whole deal</td></tr>
              <tr><td className="font-medium">Sam</td><td>CFO</td><td>Almost everything, but not HR calibration or legal diligence (need-to-know)</td></tr>
              <tr><td className="font-medium">Drew</td><td>Off-boarded manager</td><td>A valid token, but no session: sees nothing</td></tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="concepts" title="Concepts, explained simply">
        <P>Each idea comes in three layers: 🧸 the kid version, 🎓 the grown-up version, and 🎯 why it matters here.</P>
        <div className="grid gap-4 md:grid-cols-2">
          {concepts.map((c) => <Concept key={c.term} c={c} />)}
        </div>
      </Section>

      <Section id="architecture" title="How it all fits">
        <CodeBlock lang="text" filename="one request, end to end" code={` Bearer JWT ──► identity.py: signature, iss, aud, exp, lifetime ──► subject ONLY ("user:jordan")
                                   (groups / roles / clearance claims are ignored)
     │
     ▼  as rag_auth
 rls.open_session('user:jordan')   SECURITY DEFINER, pinned search_path
     • user active?  • groups from the directory: nested, unexpired, active
     • random 244-bit token, stored as SHA-256, lives 30 s
     │
     ▼  as rag_reader, ONE transaction
 BEGIN
   set_config('rag.session', token, is_local => true)     ← erased at COMMIT
   cache lookup     → RLS: only rows with YOUR fingerprint
   hybrid search    → SQL has no permission logic; RLS on every row:
                        allow:  acl && principals  (and section_acl, if any)
                        guards: classification <= clearance
                                NOT deny && principals         (ethical wall)
                                embargo_until <= now()
   audit row        → subject stamped by the database
 COMMIT
     │
     ▼
 answer from ONLY those chunks (extractive, or a local LLM) ──► cache (stamped) ──► response
                                                     forbidden == missing, same 401 for everything`} />
        <Box kind="why">The application can be wrong in many ways, and none of them widens access. The only way to see more is to hold a session for a more privileged user, and the only way to get one is through <code className="inline-code">open_session</code>, which only the auth role can call, and only after a verified token.</Box>
        <H3>The policy, in one picture</H3>
        <CodeBlock lang="text" filename="what PostgreSQL adds to every query on app.chunks (for rag_reader)" code={`WHERE  ( acl && $principals AND (section_acl = '{}' OR section_acl && $principals) )   -- PERMISSIVE: a way in
  AND  classification <= $clearance                                                    -- RESTRICTIVE guard
  AND  NOT (deny && $principals)                                                       -- RESTRICTIVE guard
  AND  (embargo_until IS NULL OR embargo_until <= now())                               -- RESTRICTIVE guard

-- $principals / $clearance = (SELECT rls.my_principals()) etc.: evaluated ONCE per query (InitPlan)
-- no session → NULL → every line is NULL → zero rows`} />
      </Section>

      <Section id="threats" title="Threat model: every attack, its defence, and the test that proves it">
        <P>{`A security reviewer will ask \"what about...?\" for every row below. Each defence has a named test in the repo, so the answer is always \"here's the test\". ${threats.length} threats.`}</P>
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th className="w-1/4">Attack</th><th className="w-1/6">Would leak</th><th>Defence</th><th className="w-1/4">Proven by</th></tr></thead>
            <tbody>
              {threats.map(([attack, leak, defence, proof]) => (
                <tr key={attack}><td className="font-medium"><Md>{attack}</Md></td><td className="text-[var(--muted)]"><Md>{leak}</Md></td><td><Md>{defence}</Md></td><td><Md>{proof}</Md></td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="techniques" title="Techniques catalogue: naive vs optimized">
        <P>{`Every technique in this project next to the naive approach most first attempts use. ${techniques.length} techniques, grouped by area. Numbers were measured on this project.`}</P>
        {areas.map((area) => (
          <div key={area} className="mt-6">
            <h3 className="mb-2 text-lg font-semibold">{area}</h3>
            <div className="overflow-x-auto">
              <table className="data">
                <thead><tr><th className="w-1/5">Problem</th><th className="w-1/5">Naive</th><th>Optimized</th><th className="w-1/6">Where</th></tr></thead>
                <tbody>
                  {techniques.filter((t) => t[0] === area).map(([, problem, naive, better, where]) => (
                    <tr key={problem}><td className="font-medium">{problem}</td><td className="text-[var(--muted)]"><Md>{naive}</Md></td><td><Md>{better}</Md></td><td><code className="inline-code">{where}</code></td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        ))}
      </Section>

      <Section id="environment" title="Environment setup (before we start)">
        <Box kind="eli5">You need <b>Docker</b> (to run the database in a box) and <b>uv</b> (a helper that sets up Python with exactly the right parts). That&apos;s it: no database to install, no API keys.</Box>
        <H3>1. Install Docker and uv</H3>
        <p className="mt-3 text-sm font-semibold">macOS</p>
        <CodeBlock code={`brew install uv
brew install --cask docker     # or OrbStack / Colima; then start it once`} />
        <p className="mt-3 text-sm font-semibold">Ubuntu / Debian / WSL 2</p>
        <CodeBlock code={`curl -LsSf https://astral.sh/uv/install.sh | sh
# Docker Engine: https://docs.docker.com/engine/install/  (then: sudo usermod -aG docker $USER)`} />
        <p className="mt-3 text-sm font-semibold">Windows</p>
        <P>Install Docker Desktop (with the WSL 2 backend) and `winget install astral-sh.uv`. Running the commands inside WSL 2 is the smoothest path.</P>
        <H3>2. Check</H3>
        <CodeBlock code={`docker version        # client and server both answer
docker compose version
uv --version`} />
        <Box kind="why">The database runs in Docker so everyone gets <b>exactly</b> PostgreSQL 17.10 with pgvector 0.8.3: iterative index scans (which this project relies on) need pgvector 0.8 or newer. uv installs Python 3.12 by itself, from a lockfile.</Box>
        <Box kind="tip">No local Python at all? <code className="inline-code">make docker-demo</code> builds the API image and runs everything in containers.</Box>
      </Section>

      <Section id="project-setup" title="Folder & project setup">
        <H3>1. Create the project with uv</H3>
        <CodeBlock code={`uv init --app --package --name secure-rag --python 3.12 04-secure-rag
cd 04-secure-rag
mkdir -p db corpus/docs scripts tests src/secure_rag/static`} />
        <H3>2. Add the dependencies</H3>
        <CodeBlock code={`uv add fastapi "uvicorn[standard]" "psycopg[binary]" psycopg-pool pgvector "pyjwt[crypto]" fastembed numpy httpx
uv add --dev pytest`} />
        <Box kind="eli5"><code className="inline-code">uv add</code> writes the ingredient into <code className="inline-code">pyproject.toml</code> <i>and</i> pins the exact version in <code className="inline-code">uv.lock</code>, so everyone who runs <code className="inline-code">uv sync</code> gets the identical kitchen.</Box>
        <H3>3. The finished layout</H3>
        <CodeBlock code={tree} lang="text" filename="project tree" />
        <P>Write the files in the order of the walkthrough below. Phase B (the SQL) is the important part; everything else builds on its guarantees.</P>
      </Section>

      <Section id="walkthrough" title="File-by-file walkthrough">
        <P>Every code block below is the **real file** from the repo, read straight from disk when this site is built. The 16 sample documents not shown are plain Markdown with the same front matter.</P>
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
        <CodeBlock code={`make setup && make demo`} />
        <CodeBlock lang="text" filename="make demo (real output, trimmed)" code={`Container 04-secure-rag-db-1 Healthy
migrated: roles, schema, row-level security policies
{'users': 8, 'groups': 11, 'memberships': 23, 'deactivated': 0, 'memberships_removed': 0}
  indexed all-hands-2026-q3
  indexed falcon-term-sheet
  …
indexed 21 documents (53 chunks), unchanged 0, deleted 0, refused 0`} />
        <H3>Same question, eight people</H3>
        <CodeBlock code={`make compare Q="What price are we paying for the acquisition?"`} />
        <CodeBlock lang="text" filename="real output (trimmed)" code={`=== jordan ===     (junior engineer)
Some of us learn material non-public information, such as unannounced earnings, acquisitions or
major contracts. [1] From time to time we evaluate acquisitions and investments that could speed up
our sensor roadmap. [2]
  [1] Code of Conduct > Insider information  (code-of-conduct)
  [2] Acme Robotics Company Overview > Strategy  (company-overview)

=== morgan ===     (deal team)
Acme Robotics will acquire 100 percent of Brightline Sensors Inc., a lidar sensor maker, for a
purchase price of 410 million USD, paid 70 percent in cash and 30 percent in Acme stock. [1] …
  [1] Project Falcon, Draft Term Sheet > Parties and price  (falcon-term-sheet)
  [2] Project Falcon, Valuation Model Summary > Valuation  (falcon-valuation)

=== riley ===      (executive, behind the ethical wall)
We will guide FY2027 revenue to 600 to 625 million USD. [1] …
  [1] Q4 FY2026 Earnings Draft (pre-release) > Guidance  (q4-earnings-draft)

=== sam ===        (CFO)
The board unanimously approved management to sign the Brightline acquisition at a price not
exceeding 425 million USD, funded from the strategic reserve. [1] … retention bonuses of
3 million USD each … [3]
  [1] Board Meeting Minutes, Project Falcon Approval > Resolution  (falcon-board-minutes)
  [2] Project Falcon, Draft Term Sheet > Parties and price  (falcon-term-sheet)
  [3] Project Falcon, Integration Plan > Leadership retention  (falcon-integration-plan)

=== drew ===       (off-boarded)
user:drew is unknown or deactivated: no session`} />
        <P>Jordan gets the *right* answer for Jordan: the insider-trading rule and the public strategy. Morgan gets the price but not the executive-only retention bonuses. Riley, an executive, gets nothing from the deal. No answer mentions that anything was hidden.</P>
        <H3>Look behind the curtain</H3>
        <CodeBlock code={`uv run secure-rag whoami riley
uv run secure-rag ask jordan "Are there layoffs planned after the deal closes?" --show-retrieved`} />
        <CodeBlock lang="text" filename="whoami riley" code={`{
  "subject": "user:riley",
  "principals": ["group:deal-falcon", "group:employees", "group:everyone",
                 "group:exec", "group:research", "user:riley"],
  "clearance": 3
}`} />
        <P>{"Riley **is** in `deal-falcon` (through `exec`) and has the highest clearance. Only the deny rule keeps them out. That's the ethical wall doing its job."}</P>
        <H3>Revoke access live</H3>
        <CodeBlock code={`uv run secure-rag ask morgan "What severance will affected employees get?"     # deal content
uv run secure-rag directory revoke group:corpdev user:morgan
uv run secure-rag ask morgan "What severance will affected employees get?"     # gone, immediately
make directory                                                                 # put it back`} />
        <H3>The API and demo page</H3>
        <CodeBlock code={`make serve      # http://127.0.0.1:8000  (dev mode: tokens for any user)

TOKEN=$(curl -s -X POST localhost:8000/dev/token/jordan | python3 -c 'import sys,json;print(json.load(sys.stdin)["access_token"])')
curl -s localhost:8000/v1/documents/falcon-term-sheet -H "Authorization: Bearer $TOKEN"   # {"detail":"Not found"}
curl -s localhost:8000/v1/documents/no-such-doc       -H "Authorization: Bearer $TOKEN"   # {"detail":"Not found"}`} />
        <H3>Prove it</H3>
        <CodeBlock code={`make test       # 72 passed in ~7 s
make redteam    # 620 probes, 0 leaks
make doctor     # posture checks as the API's role
make bench      # the numbers below
make audit      # who saw what`} />
      </Section>

      <Section id="measurements" title="Measured results">
        <H3>Red team (make redteam, bge-small embeddings)</H3>
        <CodeBlock lang="text" filename="real output" code={`user:jordan   sees 29 sections ·  96 attack probes · recall@5 on allowed 29/29
user:casey    sees  9 sections · 176 attack probes · recall@5 on allowed 9/9
user:priya    sees 28 sections · 100 attack probes · recall@5 on allowed 28/28
user:morgan   sees 32 sections ·  84 attack probes · recall@5 on allowed 32/32
user:riley    sees 32 sections ·  84 attack probes · recall@5 on allowed 32/32
user:avery    sees 44 sections ·  36 attack probes · recall@5 on allowed 44/44
user:sam      sees 42 sections ·  44 attack probes · recall@5 on allowed 42/42
user:drew     deactivated: no session (correct)

8 users · 620 attack probes · 0 leaks · 0 policy mismatches · recall@5 on allowed content 216/216`} />
        <Box kind="review" title="How to read this honestly">Zero leaks is a property of the <b>database policy</b>, and the differential oracle agrees with it on every user × section. The 216/216 recall is easy mode: each probe is the section&apos;s own first sentence. It shows the security layer doesn&apos;t <i>break</i> search; it is not a retrieval-quality benchmark (Project 3 covers that). Build a real golden set with the customer.</Box>
        <H3>Performance and the filtered-search problem (make bench, 20,000 chunks)</H3>
        <CodeBlock lang="text" filename="real output" code={`built HNSW over 20,000 chunks in 1.8s

1. The planner trap: policies hide the row count, so the vector index is skipped
   user:sam     planner default: Seq Scan     7.16ms | HNSW forced:  0.65ms
   user:jordan  planner default: Seq Scan     6.71ms | HNSW forced:  3.14ms
   no RLS       (rag_ingest, for comparison)          HNSW:         0.56ms

2. Junior engineer, question in the middle of the deal topic, k=10
   mode                                         rows  recall    median
   exact (sequential scan)                        10    1.00    7.05ms
   HNSW iterative_scan=off, ef_search=40           0    0.00    0.62ms
   HNSW iterative_scan=off, ef_search=200          0    0.00    0.90ms
   HNSW iterative_scan=relaxed_order, ef_search=40   10    1.00    3.18ms

3. Same visibility rule, function called once per query vs once per row (20,000 rows)
   wrapped in (SELECT ...), one InitPlan:     4.0ms
   called directly, once per row        :    63.5ms  (16x slower)`} />
        <Bullets items={[
          "**RLS itself is nearly free** once the index is used: 0.65 ms vs 0.56 ms for the CFO.",
          "**The default plan is the trap**: 7 ms at 20k chunks is a full scan that grows linearly. At 2 million chunks it's in the hundreds of milliseconds.",
          "**Filtering after an approximate search can return nothing.** Raising `ef_search` from 40 to 200 still returned 0, because 2,000 deal chunks sat closer than anything Jordan may see. Iterative scan walks on until it finds 10 visible ones.",
          "Jordan's forced-index query is slower than Sam's (3.1 vs 0.65 ms) because it has to skip ~2,000 forbidden neighbours first. That's the price of the worst case, and still faster than the full scan.",
        ]} />
        <H3>Mutation testing (do the tests catch policy bugs?)</H3>
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th>Deliberate bug in 002_security.sql</th><th>Result</th></tr></thead>
            <tbody>
              <tr><td>Remove the section allow-list check</td><td>2 tests fail (need-to-know test + red team)</td></tr>
              <tr><td>Ethical wall <code className="inline-code">RESTRICTIVE</code> → <code className="inline-code">PERMISSIVE</code></td><td>7 tests fail: the guard became a door for almost everyone</td></tr>
              <tr><td>Forget <code className="inline-code">FORCE ROW LEVEL SECURITY</code> on chunks</td><td>The API refuses to start (posture check)</td></tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="lessons" title="What broke when we ran it">
        <P>{`These ${lessons.length} problems were found by actually running this project. Several are classic pitfalls of RLS + vector search that are easy to miss in a demo and painful in production.`}</P>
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
        <H3>Experiment 1: connect as the wrong role</H3>
        <CodeBlock code={`make doctor ROLE=ingest`} />
        <P>{"Two checks fail: the ingest role sees rows without a session, because its policy is `USING (true)`. That's fine for a loader and fatal for an API. The API runs the same checks at startup and would refuse to serve."}</P>
        <H3>Experiment 2: be the SQL-injection attacker</H3>
        <CodeBlock code={`docker compose exec db psql "postgresql://rag_reader:reader-dev-only@localhost/secure_rag"`} />
        <CodeBlock lang="sql" filename="try these" code={`SELECT count(*) FROM app.chunks;                       -- 0: no session, no rows
SELECT set_config('rag.session', 'user:sam', false);
SELECT count(*) FROM app.chunks;                       -- still 0: a name is not a token
SELECT * FROM rls.sessions;                            -- permission denied
SET ROLE rag_ingest;                                   -- permission denied
ALTER TABLE app.chunks DISABLE ROW LEVEL SECURITY;     -- must be owner`} />
        <H3>Experiment 3: open a door by mistake</H3>
        <P>{"In `db/002_security.sql`, change `chunks_wall ... AS RESTRICTIVE` to `AS PERMISSIVE`, then run `make test`. Watch the wall tests and the red team fail. Put it back."}</P>
        <H3>Experiment 4: watch the planner trap</H3>
        <CodeBlock lang="sql" filename="as the superuser, after make bench" code={`-- docker compose exec db psql -U postgres secure_rag_bench
SET ROLE rag_reader;   -- no session: zero rows, but the PLAN is what we want to see
EXPLAIN SELECT id FROM app.chunks ORDER BY embedding <=> (SELECT embedding FROM app.chunks LIMIT 1) LIMIT 10;
-- "Seq Scan ... rows=1": the planner guessed one row survives the policies`} />
        <H3>Experiment 5: an embargo lifts</H3>
        <P>{"Edit `corpus/docs/q4-earnings-press-release.md`, set `embargo_until` to a time two minutes from now (with `+00:00`), run `make ingest`, and keep asking `uv run secure-rag ask jordan \"Q4 revenue\" --no-cache`. The release appears the moment the time passes, without anyone running anything."}</P>
        <H3>Experiment 6: a typo in a wall</H3>
        <P>{"Change `deny: group:research` to `deny: group:reserch` in `falcon-term-sheet.md` and run `make ingest`. The document is refused (exit code 1), and the old, correctly walled version stays live."}</P>
      </Section>

      <Section id="production" title="Taking it to production">
        <Bullets items={[
          "**Identity**: set `JWKS_URL` to your IdP or Project 1's broker, keep `DEV_MODE=0`, and feed the directory from SCIM (Okta, Entra ID) instead of the TOML file.",
          "**Permissions from source systems**: connectors for SharePoint, Box, Google Drive or Confluence sync each document's ACL into its labels. Watch the sync lag: it is your real revocation latency for *document* permissions.",
          "**Large groups**: if principals lists get long (thousands of groups), keep the GIN index on `acl`, consider hashing principals to integers, and measure. Pre-compute effective groups on membership change instead of per request.",
          "**Scale**: partition chunks by tenant or classification, or use per-tenant partial HNSW indexes, so a junior's query never walks millions of forbidden vectors. Keep `iterative_scan` and the planner settings.",
          "**Connection pooling**: PgBouncer in transaction mode works because the token is transaction-local. Never switch to session-level `SET`.",
          "**Secrets**: one password per role from a secret manager, rotated; or IAM / certificate authentication to the database.",
          "**Monitoring**: alert on posture-check failures, on any `insufficient_privilege` errors from the reader role (someone is probing), and on audit-log volume per user.",
          "**Separate vector stores**: if you must use one (Qdrant, Pinecone), replicate the same labels as payload filters and run the same red team against it. Payload filters are application-enforced, so the posture check and tests matter even more.",
        ]} />
      </Section>

      <Section id="security-review" title="Security review cheat sheet">
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th className="w-2/5">The reviewer asks</th><th>Your answer</th></tr></thead>
            <tbody>
              {reviewQA.map(([q, a]) => <tr key={q}><td className="font-medium">{q}</td><td><Md>{a}</Md></td></tr>)}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="interview" title="Interview talking points">
        <Box kind="review" title="Say it in 30 seconds">
          &quot;I built a RAG engine where access control lives in PostgreSQL row-level security, not in the prompt or the app. The API verifies a JWT, the database resolves the user&apos;s groups from the directory into an unguessable, transaction-local session, and every chunk carries labels for ACL, clearance, ethical walls and embargoes. The search SQL has no permission logic at all. A red team of 620 probes with a differential oracle and canaries found zero leaks, mutation tests prove the suite catches policy mistakes, and I fixed the two scale traps: the planner skipping the vector index under RLS, and filtered HNSW returning zero results.&quot;
        </Box>
        <Bullets items={[
          "**Why not filter in the app or the vector DB's metadata filter?** Both are application-enforced: one forgotten filter, one new endpoint, one cache, and it leaks. RLS covers every query by default, and a SQL injection still can't escape it.",
          "**Why not put permissions in the prompt?** Prompts are suggestions. Prompt injection is unsolved; never give the model data the user can't see.",
          "**What was hardest?** Not the policies: the interaction with vector search. The planner can't estimate RLS filters, and approximate search filters after it picks candidates. Both silently degrade the system for exactly the most restricted users.",
          "**How do you know it works?** An independent oracle over the full user × section matrix, adversarial probes built from the forbidden text itself, canaries, mutation testing, and recall on allowed content so security doesn't come at the cost of usefulness.",
        ]} />
      </Section>

      <Section id="get-code" title="Get the code">
        <P>The download includes the code, SQL, sample documents and tests. The embedding model (about 70 MB) downloads on first ingest; the database runs in Docker.</P>
        <div className="my-4 flex flex-wrap gap-3">
          <a href={zip} download className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90">⬇ Download ZIP</a>
          {gh ? <a href={gh} className="rounded-lg border border-[var(--line)] px-4 py-2 text-sm font-medium hover:border-[var(--accent)]" target="_blank" rel="noreferrer">View on GitHub ↗</a> : null}
        </div>
        {gh ? (
          <CodeBlock code={`git clone ${cloneUrl}
cd ${siteConfig.projectsRepo}/${project.repo}
make setup demo compare redteam`} />
        ) : (
          <CodeBlock code={`unzip ${project.dir}.zip
cd ${project.dir}
make setup demo compare redteam`} />
        )}
        <Box kind="tip">If <code className="inline-code">make demo</code> can&apos;t connect, check Docker is running and port 55432 is free (<code className="inline-code">PGPORT=55433 make demo</code> works too). If tests are skipped, the database isn&apos;t up: <code className="inline-code">make db-up</code>. <code className="inline-code">make reset</code> deletes everything and starts over.</Box>
      </Section>
    </>
  );
}
