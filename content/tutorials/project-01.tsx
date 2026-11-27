import { CodeBlock } from "@/components/CodeBlock";
import { Box, Bullets, Concept, FileWalk, H3, Md, P, Section } from "@/components/Teach";
import { cloneUrl, repoUrl, siteConfig } from "@/site.config";
import type { ProjectMeta } from "@/content/projects";
import { concepts, deps, phases, projectDir, reviewQA } from "./project-01-data";

export const toc: { id: string; label: string; children?: { id: string; label: string }[] }[] = [
  { id: "story", label: "The story" },
  { id: "concepts", label: "Concepts, explained simply" },
  { id: "architecture", label: "How it all fits" },
  { id: "environment", label: "Environment setup" },
  { id: "project-setup", label: "Folder & project setup" },
  { id: "walkthrough", label: "File-by-file walkthrough", children: phases.map((p) => ({ id: p.id, label: p.title.split(" — ")[0] + " · " + p.title.split(" — ")[1]?.split(":")[0] })) },
  { id: "run", label: "Run it" },
  { id: "break-it", label: "Break it on purpose" },
  { id: "security-review", label: "Security review cheat sheet" },
  { id: "production", label: "Taking it to production" },
  { id: "interview", label: "Interview talking points" },
  { id: "get-code", label: "Get the code" },
];

const flow: [string, string, string][] = [
  ["Alice", "Broker", "Clicks **Sign in with Acme SSO** (OIDC or SAML)."],
  ["Broker", "IdP", "Redirects Alice to the company login, with PKCE + state + nonce."],
  ["IdP", "Broker", "Alice proves who she is. The IdP sends back a signed ID token or SAML assertion."],
  ["Alice", "Broker", "Approves: \"Calendar Assistant may `calendar:read` + `calendar:write` for 1 hour.\" → a **grant**."],
  ["Agent", "Broker", "Token exchange: grant handle + a JWT signed with the agent's own key."],
  ["Broker", "Agent", "Returns a **5-minute** JWT: `sub`=alice, `act`=agent, `scope`=only what was asked."],
  ["Agent", "API", "Calls `GET /calendar/events` with the Bearer token."],
  ["API", "Broker", "Verifies the signature offline, then asks introspection \"still active?\"."],
  ["IdP", "Broker", "Later, Alice is deprovisioned → a signed security event → **every** token dies."],
];

const actorColor: Record<string, string> = {
  Alice: "bg-amber-100 text-amber-900 dark:bg-amber-900/40 dark:text-amber-200",
  Broker: "bg-indigo-100 text-indigo-900 dark:bg-indigo-900/40 dark:text-indigo-200",
  IdP: "bg-teal-100 text-teal-900 dark:bg-teal-900/40 dark:text-teal-200",
  Agent: "bg-fuchsia-100 text-fuchsia-900 dark:bg-fuchsia-900/40 dark:text-fuchsia-200",
  API: "bg-sky-100 text-sky-900 dark:bg-sky-900/40 dark:text-sky-200",
};

const Actor = ({ name }: { name: string }) => (
  <span className={`inline-block min-w-16 rounded-md px-2 py-0.5 text-center text-xs font-semibold ${actorColor[name]}`}>{name}</span>
);

const sampleToken = `// HEADER: which seal was used
{ "alg": "ES256", "kid": "broker-3f9a1c2e", "typ": "at+jwt" }

// PAYLOAD: what the ticket says
{
  "iss": "http://localhost:4001",          // who printed it (the broker)
  "sub": "u-alice",                         // whose data: the HUMAN
  "act": { "sub": "calendar-assistant" },   // who is acting: the AGENT
  "client_id": "calendar-assistant",
  "aud": "http://localhost:4002",           // the ONLY API that may accept it
  "scope": "calendar:read",                 // the ONLY thing it may do
  "grant_id": "grant_40d5151f",             // which permission slip it came from
  "iat": 1795675180, "nbf": 1795675180,
  "exp": 1795675480,                        // iat + 300 → melts in 5 minutes
  "jti": "cae98f73-…"                       // unique id → can be revoked
}

// SIGNATURE: the wax seal (made with the broker's private key)`;

const tree = `01-sso-agent-broker/
├── package.json            ← scripts + dependencies
├── tsconfig.json           ← TypeScript rules
├── .gitignore              ← never commit keys or .env
├── .env.example            ← settings template
├── README.md
├── scripts/
│   └── setup.ts            ← npm run setup (secrets + keys)
├── src/
│   ├── config.ts           ← every setting, incl. 5-minute TTL
│   ├── index.ts            ← starts all three services
│   ├── shared/
│   │   ├── keys.ts         ← make/load signing keys
│   │   ├── audit.ts        ← append-only audit log
│   │   └── html.ts         ← page wrapper + HTML escaping
│   ├── idp/                ← MOCK Okta/Entra (delete in prod)
│   │   ├── users.ts
│   │   ├── saml.ts
│   │   └── server.ts
│   ├── broker/             ← ★ the project itself
│   │   ├── policy.ts       ← who may delegate what
│   │   ├── store.ts        ← sessions, grants, tokens
│   │   ├── session.ts      ← browser cookie
│   │   ├── grants.ts       ← permission slips
│   │   ├── token-service.ts← mint 5-minute JWTs
│   │   ├── revocation.ts   ← kill switches
│   │   ├── token-exchange.ts ← RFC 8693
│   │   ├── oidc-login.ts   ← SSO via OIDC
│   │   ├── saml-login.ts   ← SSO via SAML
│   │   ├── security-events.ts ← IdP → broker events
│   │   ├── dashboard.ts    ← consent + live view
│   │   └── server.ts       ← routes wiring
│   ├── resource/
│   │   └── server.ts       ← protected Calendar API
│   └── agent/
│       └── agent.ts        ← the demo AI agent
└── test/
    └── e2e.test.ts         ← 8 security tests`;

export default async function Project01({ project }: { project: ProjectMeta }) {
  const gh = project.repo ? repoUrl(project.repo) : null;
  const zip = `/downloads/${project.dir}.zip`;
  // Running file number across phases (01, 02, …), computed up front.
  const phaseStart = phases.map((_, i) => phases.slice(0, i).reduce((n, p) => n + p.files.length, 0));

  return (
    <>
      <Section id="story" title="The story (start here)">
        <Box kind="eli5" title="Like you're 5: the hotel and the robot butler">
          <p className="mb-2">Alice is staying at a big hotel. She has a <b>robot butler</b> 🤖 that can fetch things for her.</p>
          <p className="mb-2">The hotel will never give the robot Alice&apos;s own room key. That would let it open <i>everything</i>, forever. So instead:</p>
          <ol className="list-decimal space-y-1 pl-6">
            <li>Alice shows her passport at the <b>front desk</b> (that&apos;s the company <b>IdP</b>, like Okta).</li>
            <li>She tells the <b>concierge</b> (our <b>broker</b>): &quot;My robot may open my <b>minibar</b>, but not my <b>safe</b>, for one hour.&quot;</li>
            <li>Every time the robot needs the minibar, the concierge prints a <b>key card that melts after 5 minutes</b> and opens <b>only</b> the minibar.</li>
            <li>If the robot asks for the safe, the concierge <b>tears up Alice&apos;s note</b>. If Alice checks out, <b>every</b> robot card stops working at once.</li>
          </ol>
        </Box>
        <P>That&apos;s the whole project. Swap &quot;hotel&quot; for &quot;enterprise&quot;, &quot;robot butler&quot; for &quot;AI agent&quot; and &quot;key card&quot; for &quot;JWT&quot;, and you have exactly what large companies ask for before they let AI agents near their data.</P>
        <Box kind="review" title="What this project proves to an employer">
          {`**${project.shows}** Forward Deployed Engineers sit with enterprise customers. The first blocker is almost always the security review: "How does your agent authenticate? What can it access? How do we turn it off?" After this project you can answer every one of those questions with working code.`}
        </Box>
        <H3>What you&apos;ll build</H3>
        <Bullets items={[
          "A **mock enterprise IdP** that speaks real **OIDC** and real signed **SAML**, and sends **security events**.",
          "A **delegation broker** that signs users in through either protocol, shows a **consent** screen, and issues **5-minute, scoped JWTs** to agents via **RFC 8693 token exchange**.",
          "**Automatic revocation** in three forms: token expiry, a scope-escalation **tripwire**, and **IdP deprovisioning** pushed in real time.",
          "A protected **Calendar API** that verifies tokens, checks revocation and enforces scopes.",
          "A demo **AI agent** CLI with its own cryptographic identity.",
          "**8 end-to-end security tests** that attack all of the above.",
        ]} />
      </Section>

      <Section id="concepts" title="Concepts, explained simply">
        <P>Each idea comes in three layers: 🧸 the kid version, 🎓 the grown-up version, and 🎯 why it matters in this project. Skim them now and come back when a file uses one.</P>
        <div className="grid gap-4 md:grid-cols-2">
          {concepts.map((c) => <Concept key={c.term} c={c} />)}
        </div>
        <H3 id="jwt-anatomy">Anatomy of the token we issue</H3>
        <P>This is a real decoded agent token from this project. Read the comments top to bottom. Every line is a security decision.</P>
        <CodeBlock code={sampleToken} lang="jsonc" filename="decoded agent access token" />
      </Section>

      <Section id="architecture" title="How it all fits">
        <P>Three services and one agent. Follow the numbers. This is the exact sequence the code runs.</P>
        <ol className="my-4 space-y-2">
          {flow.map(([from, to, what], i) => (
            <li key={i} className="flex flex-wrap items-center gap-2 rounded-lg border border-[var(--line)] bg-[var(--sheet)] px-3 py-2 text-[15px]">
              <span className="w-5 font-mono text-xs text-[var(--muted)]">{i + 1}</span>
              <Actor name={from} /> <span aria-hidden className="text-[var(--muted)]">→</span> <Actor name={to} />
              <span className="min-w-0 flex-1 basis-64"><Md>{what}</Md></span>
            </li>
          ))}
        </ol>
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th>Service</th><th>Port</th><th>Plays the role of</th></tr></thead>
            <tbody>
              <tr><td>Mock IdP</td><td><code className="inline-code">4000</code></td><td>Okta / Entra ID / Ping. Login, groups, offboarding.</td></tr>
              <tr><td>Delegation broker</td><td><code className="inline-code">4001</code></td><td>The thing you&apos;re building: SSO bridge + token service.</td></tr>
              <tr><td>Calendar API</td><td><code className="inline-code">4002</code></td><td>Any enterprise API the agent needs (CRM, ticketing, data warehouse…).</td></tr>
              <tr><td>Agent CLI</td><td>n/a</td><td>Your AI agent: LangGraph, Claude Agent SDK, a cron job…</td></tr>
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="environment" title="Environment setup (before we start)">
        <Box kind="eli5">Before baking a cake you check you have an oven, a bowl and a spoon. Here, the oven is <b>Node.js</b>, the recipe book is <b>git</b>, and the spoon is a <b>code editor</b>.</Box>
        <H3>1. Install Node.js 20.12 or newer (22 LTS recommended)</H3>
        <P>Node runs JavaScript and TypeScript outside the browser. We need 20.12+ because we use its built-in `.env` loader. The easiest way is **nvm** (Node Version Manager), which lets you switch versions per project.</P>
        <p className="mt-3 text-sm font-semibold">macOS / Linux</p>
        <CodeBlock code={`curl -o- https://raw.githubusercontent.com/nvm-sh/nvm/v0.40.3/install.sh | bash
# close and reopen your terminal, then:
nvm install 22
nvm use 22`} />
        <p className="mt-3 text-sm font-semibold">Windows</p>
        <P>Install [nvm-windows](https://github.com/coreybutler/nvm-windows/releases) or the LTS installer from [nodejs.org](https://nodejs.org). Then in PowerShell:</P>
        <CodeBlock code={`nvm install 22
nvm use 22`} lang="powershell" filename="PowerShell" />
        <H3>2. Install git and a code editor</H3>
        <Bullets items={[
          "**git**: macOS: `xcode-select --install` · Windows: [git-scm.com](https://git-scm.com) · Linux: `sudo apt install git`.",
          "**VS Code** (or any editor): [code.visualstudio.com](https://code.visualstudio.com). Turn on the TypeScript tooling it ships with.",
          "**Optional:** `jq` for pretty JSON in the terminal (`brew install jq` / `apt install jq`).",
        ]} />
        <H3>3. Check everything</H3>
        <CodeBlock code={`node -v    # v20.12.0 or higher
npm -v     # 10+
git --version`} />
        <Box kind="tip">No Okta or Entra account is needed. The project ships its own mock IdP. You&apos;ll see how to swap in a real one in <a className="link" href="#production">Taking it to production</a>.</Box>
      </Section>

      <Section id="project-setup" title="Folder & project setup">
        <P>Prefer to read first and type later? Jump to [Get the code](#get-code) and download the finished repo. To build it yourself, follow along.</P>
        <H3>1. Create the folder and initialise npm</H3>
        <CodeBlock code={`mkdir 01-sso-agent-broker && cd 01-sso-agent-broker
git init
npm init -y`} />
        <Box kind="eli5">`mkdir` makes an empty toy box. `git init` gives it a memory, so it remembers every change. `npm init` writes the label on the box (`package.json`).</Box>
        <H3>2. Install the libraries</H3>
        <CodeBlock code={`npm install express cookie-parser jose xml-crypto @xmldom/xmldom
npm install -D typescript tsx @types/express @types/cookie-parser @types/node`} />
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th>Package</th><th>Kind</th><th>Why we need it</th></tr></thead>
            <tbody>
              {deps.map(([name, kind, why]) => (
                <tr key={name}><td><code className="inline-code">{name}</code></td><td>{kind}</td><td><Md>{why}</Md></td></tr>
              ))}
            </tbody>
          </table>
        </div>
        <Box kind="why">Security teams audit dependencies. Five runtime packages, all widely used and well maintained, is an easy conversation. We skip heavy auth frameworks on purpose: you&apos;ll see every check with your own eyes.</Box>
        <H3>3. Create the folders</H3>
        <CodeBlock code={`mkdir -p scripts src/shared src/idp src/broker src/resource src/agent test`} />
        <H3>4. The finished layout</H3>
        <P>By the end of the walkthrough your folder looks like this. Each file is explained below in the order you should create it.</P>
        <CodeBlock code={tree} lang="text" filename="project tree" />
      </Section>

      <Section id="walkthrough" title="File-by-file walkthrough">
        <P>Every code block below is the **real file** from the repo, read straight from disk when this site is built. Click **Copy**, paste it into the same path in your project, and read the 🎯 notes to see why each line is there.</P>
        {phases.map((phase, pi) => (
          <div key={phase.id} id={phase.id} className="scroll-mt-24">
            <h3 className="mt-10 mb-2 font-mono text-[19px] font-bold">{phase.title}</h3>
            <P>{phase.intro}</P>
            <div className="divide-y divide-[var(--line)]">
              {phase.files.map((f, fi) => (
                <FileWalk key={f.path} dir={projectDir} f={f} index={phaseStart[pi] + fi + 1} />
              ))}
            </div>
          </div>
        ))}
      </Section>

      <Section id="run" title="Run it">
        <H3>1. One-time setup</H3>
        <CodeBlock code={`npm install
npm run setup`} />
        <CodeBlock lang="text" filename="expected output" code={`✔ created .env with random secrets
✔ generated keys: idp, broker, agent-calendar-assistant → …/.keys

Next: run "npm run dev" and open http://localhost:4001`} />
        <H3>2. Start the three services</H3>
        <CodeBlock code={`npm run dev`} />
        <CodeBlock lang="text" filename="expected output" code={`🏢 Mock IdP (OIDC + SAML) → http://localhost:4000
🔐 Delegation broker     → http://localhost:4001
📅 Calendar API          → http://localhost:4002`} />
        <H3>3. Sign in and delegate</H3>
        <Bullets items={[
          "Open [http://localhost:4001](http://localhost:4001) and click **Sign in with Acme SSO (OIDC)**.",
          "On the Acme SSO page pick **Alice**. You land back on the broker, signed in.",
          "Under **Delegate to Calendar Assistant**, keep both scopes ticked, choose 1 hour, and click **Approve delegation**.",
          "Copy the `npm run agent -- dgr_…` line it shows you. You won't see it again.",
        ]} />
        <H3>4. Run the agent (in a second terminal)</H3>
        <CodeBlock code={`npm run agent -- dgr_PASTE_YOUR_HANDLE_HERE`} />
        <CodeBlock lang="text" filename="expected output" code={`[12:09:40 PM] 🤖 calendar-assistant starting a task
  ✔ got token jti=cae98f73… scope="calendar:read" for u-alice (expires in 300s)
  → GET /calendar/events: 200 {"actingFor":"alice@acme.test","agent":"calendar-assistant","events":[…]}
  → POST /calendar/events: 403 {"error":"insufficient_scope","error_description":"Requires calendar:write"}
  ✔ got token jti=536040b1… scope="calendar:write" for u-alice (expires in 300s)
  → POST /calendar/events: 201 {"id":4,…,"createdBy":"calendar-assistant on behalf of alice@acme.test"}`} />
        <P>Go back to the dashboard. Both tokens show up with a live countdown from **4m 59s**, and the audit log shows every step with `actor` and `for u-alice`.</P>
        <H3>5. Run the tests</H3>
        <CodeBlock code={`npm test`} />
        <CodeBlock lang="text" filename="expected output" code={`▶ Enterprise SSO & Agent Delegation Broker
  ✔ OIDC login → consent → 5-minute scoped token → API call
  ✔ SAML login works and a tampered assertion is rejected
  ✔ users can't delegate scopes they don't have themselves
  ✔ a stolen grant handle is useless without the agent's key; assertions can't be replayed
  ✔ manual revocation kills a live token immediately
  ✔ automatic revocation: scope-escalation tripwire
  ✔ automatic revocation: IdP deprovisioning pushes a security event
  ✔ forged security events are ignored
ℹ tests 8 · pass 8 · fail 0`} />
      </Section>

      <Section id="break-it" title="Break it on purpose">
        <P>The best way to understand security is to try to beat it. Each experiment maps to a promise the project makes.</P>
        <H3>Experiment 1: the kill switch</H3>
        <CodeBlock code={`npm run agent -- dgr_YOUR_HANDLE --watch`} />
        <P>While it loops every 15 seconds, click **Revoke token** or **Revoke grant + all its tokens** in the dashboard. The next call fails with `401 Token has been revoked` or `invalid_grant`.</P>
        <H3>Experiment 2: the prompt-injected agent</H3>
        <CodeBlock code={`npm run agent -- dgr_YOUR_HANDLE --escalate`} />
        <CodeBlock lang="text" filename="expected output" code={`😈 Asking for mail:send, which the user never granted…
  ✖ broker said 400 invalid_scope: Not granted: mail:send
Now try a normal request — the grant should be dead:
  ✖ broker said 400 invalid_grant: Grant is revoked`} />
        <H3>Experiment 3: the employee leaves</H3>
        <P>Start the agent with `--watch`, open [http://localhost:4000](http://localhost:4000) (the IdP admin console) and click **Deprovision** next to Alice. Within one loop the agent is locked out, and Alice&apos;s broker session is gone too. Click **Reactivate** to undo it.</P>
        <H3>Experiment 4: Bob can&apos;t give what he doesn&apos;t have</H3>
        <P>Sign out, sign in with **SAML** as **Bob**. `calendar:write` is greyed out because Bob isn&apos;t in `calendar-power-users`.</P>
        <H3>Experiment 5: peek inside a token</H3>
        <P>Paste any token the agent prints into [jwt.io](https://jwt.io) and match each claim against the [anatomy above](#jwt-anatomy). Only paste tokens from your local demo, never production tokens.</P>
      </Section>

      <Section id="security-review" title="Security review cheat sheet">
        <P>These are the questions an enterprise CISO&apos;s team really asks, and where this codebase answers each one. Copy this table into your next security questionnaire.</P>
        <div className="overflow-x-auto">
          <table className="data">
            <thead><tr><th className="w-2/5">Reviewer asks</th><th>Your answer</th></tr></thead>
            <tbody>
              {reviewQA.map(([q, a]) => <tr key={q}><td className="font-medium">{q}</td><td><Md>{a}</Md></td></tr>)}
            </tbody>
          </table>
        </div>
      </Section>

      <Section id="production" title="Taking it to production">
        <H3>Swap the mock IdP for a real one</H3>
        <Bullets items={[
          "**Okta**: Applications → Create App Integration → OIDC Web Application. Sign-in redirect URI: `https://broker.yourco.com/callback/oidc`. Copy the Client ID/Secret into `.env`, and set `IDP_URL` to `https://YOUR_ORG.okta.com/oauth2/default`.",
          "**Microsoft Entra ID**: App registrations → New → Web redirect URI as above. `IDP_URL=https://login.microsoftonline.com/<tenant-id>/v2.0`. Add a `groups` claim in Token configuration.",
          "**SAML**: register `https://broker.yourco.com/saml/acs` as the ACS URL and `…/saml` as the Entity ID. Load the IdP's signing certificate from its metadata XML instead of `.keys/idp.json`.",
          "Delete `src/idp/` and its line in `src/index.ts`.",
        ]} />
        <Box kind="warn">Real IdPs name things differently: groups may arrive as object IDs (Entra), email may need the `email` scope, and SAML attribute names are often URIs. Map them in `oidc-login.ts` / `saml-login.ts`.</Box>
        <H3>Harden the rest</H3>
        <Bullets items={[
          "**Storage:** grants and audit go in Postgres. The revocation list and replay caches go in Redis with TTL = token lifetime.",
          "**Keys:** sign with a KMS/HSM. Publish two keys in the JWKS during rotation.",
          "**Transport:** HTTPS everywhere, `NODE_ENV=production` for secure cookies, and mTLS between the API and the broker.",
          "**Revocation at scale:** cache introspection results for a few seconds, or push revocations to APIs.",
          "**Shared Signals:** subscribe to your IdP's SSF/CAEP stream for `session-revoked`, `credential-change` and `account-disabled`.",
          "**Agent registry:** store agents in a database with an owner, purpose, key-rotation date and allowed scopes. Review them quarterly, like service accounts.",
          "**Rate limits and alerting** on `token.escalation_attempt` and `token.denied` audit events.",
        ]} />
      </Section>

      <Section id="interview" title="Interview talking points">
        <Box kind="review" title="Say it in 30 seconds">
          &quot;I built an OIDC/SAML bridge that lets employees delegate narrow powers to AI agents. Agents authenticate with their own keys, trade a revocable grant for 5-minute RFC 8693 tokens scoped to the intersection of agent and user permissions, and lose access in seconds when the IdP deprovisions the user or the agent tries to escalate. It&apos;s covered by end-to-end tests including SAML signature-wrapping and replay attacks.&quot;
        </Box>
        <Bullets items={[
          "**Why 5 minutes and not 1 hour?** Blast radius. Long-lived power sits in the grant, which is revocable and audited. Bearer tokens stay short.",
          "**Why not just give the agent the user's OAuth token?** Then the agent has all of the user's power, the API can't tell human from agent, and you can't revoke one without the other.",
          "**Why introspect if JWTs are self-contained?** Self-contained means no live revocation. We do both: an offline check for speed, an online check for revocation.",
          "**What would you change for 10k agents?** Redis revocation, an introspection cache or push, KMS signing, and agent registration via an admin API with owners and expiry.",
          "**How does this map to MCP / agent frameworks?** The agent's tool layer calls `getToken(scope)` before each tool call, so every tool runs on its own least-privilege, 5-minute token.",
        ]} />
      </Section>

      <Section id="get-code" title="Get the code">
        <P>Everything above is one runnable repo. Download it, install, and you&apos;re running in under two minutes.</P>
        <div className="my-4 flex flex-wrap gap-3">
          <a href={zip} download className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-medium text-white hover:opacity-90">⬇ Download ZIP</a>
          {gh ? <a href={gh} className="rounded-lg border border-[var(--line)] px-4 py-2 text-sm font-medium hover:border-[var(--accent)]" target="_blank" rel="noreferrer">View on GitHub ↗</a> : null}
        </div>
        {gh ? (
          <CodeBlock code={`git clone ${cloneUrl}
cd ${siteConfig.projectsRepo}/${project.repo}
npm install && npm run setup && npm run dev`} />
        ) : (
          <CodeBlock code={`unzip ${project.dir}.zip
cd ${project.dir}
npm install && npm run setup && npm run dev`} />
        )}
        <Box kind="tip">Stuck? Run `npm test` first. If all 8 tests pass, your environment is fine and the problem is in the steps you changed. Check that ports 4000–4002 are free (`lsof -i :4001` on macOS/Linux).</Box>
      </Section>
    </>
  );
}
