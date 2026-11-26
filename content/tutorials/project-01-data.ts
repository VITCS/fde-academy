import type { ConceptDef, FileEntry } from "@/components/Teach";

export const concepts: ConceptDef[] = [
  {
    term: "Identity & the Identity Provider (IdP)",
    eli5: "Your school has one office that knows every kid's name and photo. When anyone needs to know \"is this really Alice?\", they ask the office. That office is the **IdP**.",
    grown: "An IdP (Okta, Microsoft Entra ID, Ping, Google Workspace) is the system of record for workforce identities. It authenticates users (password, MFA, passkeys) and tells other apps who they are.",
    why: "Enterprises never let a new tool keep its own passwords. If your product can't plug into their IdP, the security review ends in five minutes.",
  },
  {
    term: "SSO (Single Sign-On)",
    eli5: "You show your school ID once in the morning, and then the library, the gym and the lunch line all let you in without asking again.",
    grown: "SSO lets one login session at the IdP grant access to many apps. The apps trust a signed statement from the IdP instead of checking passwords.",
    why: "One place to enforce MFA, one place to turn someone off when they leave. That's what IT and security teams want.",
  },
  {
    term: "OIDC (OpenID Connect)",
    eli5: "A modern way for the office to give you a **sticker** saying \"This is Alice, checked at 9:02\". The sticker is a small piece of JSON with a seal on it.",
    grown: "OIDC is an identity layer on OAuth 2.0. The app redirects to the IdP, gets back a one-time `code`, trades it server-to-server for an **ID token** (a signed JWT), and verifies it.",
    why: "It's the default for new SaaS. We use the safest variant: **Authorization Code + PKCE**, with `state` and `nonce`.",
  },
  {
    term: "SAML 2.0",
    eli5: "The **older** way to do the same thing: instead of a sticker, the office writes a long formal letter in XML and stamps it.",
    grown: "SAML sends a digitally signed XML **Assertion** through the browser (HTTP-POST binding) to the app's **ACS** (Assertion Consumer Service) URL.",
    why: "Banks, hospitals and governments still run on SAML. A Forward Deployed Engineer must speak both. That's why this is a **bridge**.",
  },
  {
    term: "JWT (JSON Web Token)",
    eli5: "A note in three parts: **who wrote it**, **what it says**, and a **wax seal**. Anyone can read it, but nobody can change it without breaking the seal.",
    grown: "`header.payload.signature`, each part base64url encoded. Signed with a private key (we use ES256/RS256), checked with the matching public key.",
    why: "APIs can check a JWT **offline** in microseconds, with no database call. That's why agent access tokens are JWTs.",
  },
  {
    term: "Scopes",
    eli5: "A key card that opens the **minibar** but not the **safe**. Each door is a scope.",
    grown: "Space-separated permission strings in a token (`calendar:read calendar:write`). The API checks the scope its route needs.",
    why: "**Least privilege.** An agent that only needs to read should hold a token that can only read.",
  },
  {
    term: "Delegation & the `act` claim",
    eli5: "Mom writes a note: \"My robot may pick up my parcel.\" The parcel is still Mom's, but the robot is the one carrying it.",
    grown: "The token's `sub` is the human (whose data) and `act.sub` is the agent (who is acting). RFC 8693 defines `act`.",
    why: "Audit logs can say **\"calendar-assistant on behalf of alice\"**. Without this, every action looks like Alice did it herself.",
  },
  {
    term: "Token Exchange (RFC 8693)",
    eli5: "You go to a counter, hand over **your permission slip** and **your robot ID card**, and get back a **5-minute ticket** for one ride.",
    grown: "A standard OAuth grant (`urn:ietf:params:oauth:grant-type:token-exchange`) that trades a `subject_token` (who it's for) and an `actor_token` (who's asking) for a new, narrower token.",
    why: "It's a real standard, not something we made up. Reviewers recognise it, and so do Okta, Auth0 and Entra.",
  },
  {
    term: "Short-lived tokens (5 minutes)",
    eli5: "An ice-cream ticket that **melts** after 5 minutes. Even if someone steals it, it's soon useless.",
    grown: "`exp - iat = 300`. The agent asks for a new token for each task. Long-lived power sits in the revocable **grant**, never in a bearer token.",
    why: "It shrinks the blast radius of a leaked token from \"forever\" to \"a few minutes\". This is the #1 question in agent security reviews.",
  },
  {
    term: "Revocation & Introspection",
    eli5: "If the robot misbehaves, the front desk **cancels** its ticket, and every door checks with the desk before opening.",
    grown: "We keep a record of every issued `jti`. APIs call **introspection** (RFC 7662) to ask \"still active?\". Revoking a grant kills every token minted from it.",
    why: "5 minutes is short, but \"right now\" is shorter. Enterprises want a kill switch they can test.",
  },
  {
    term: "Non-human identity (NHI) & private_key_jwt",
    eli5: "The robot has **its own** ID card, signed with **its own** secret pen, and never borrows Mom's password.",
    grown: "Each agent is a registered OAuth client with a key pair. It authenticates by signing a short JWT assertion (RFC 7523), so no shared secret ever crosses the wire.",
    why: "Agents now outnumber humans in many companies. Managing NHIs (who owns them, what they hold, how to rotate them) is a hot FDE skill.",
  },
  {
    term: "PKCE, state & nonce",
    eli5: "Three secret handshakes so a sneaky kid can't grab your sticker on the way back from the office.",
    grown: "**PKCE** binds the code to the app that asked for it. **state** binds the callback to the browser (stops login CSRF). **nonce** binds the ID token to this login (stops replay).",
    why: "Missing any one of these is an instant finding in a pen test.",
  },
  {
    term: "JWKS & `kid`",
    eli5: "The office pins a poster of its **seal** on the wall so anyone can compare. If it gets a new seal, the poster shows both, and each note says which seal it used.",
    grown: "A JSON Web Key Set is a public URL listing verification keys. `kid` (key id) in each JWT header says which key signed it, so keys can be rotated without downtime.",
    why: "\"How do you rotate signing keys?\" Answer: publish a new key in the JWKS, start signing with it, remove the old one later.",
  },
  {
    term: "Security Event Tokens (SET) & Shared Signals",
    eli5: "When a kid leaves school, the office **phones** every club right away: \"Alice is gone, take back her badges.\"",
    grown: "RFC 8417 SETs are signed JWTs describing security events (RISC `account-disabled`, CAEP `session-revoked`). They are pushed (RFC 8935) by the IdP to apps.",
    why: "This is the **automatic** in automatic revocation. Offboarding in IdP → agent loses access in seconds, not at the next token expiry.",
  },
];

export const deps: [string, string, string][] = [
  ["express", "runtime", "A tiny web server. Each of our three services is an Express app."],
  ["cookie-parser", "runtime", "Reads the browser cookie that remembers who is signed in."],
  ["jose", "runtime", "The best-known JWT/JWK library for JavaScript. It signs, verifies and fetches JWKS. No native code."],
  ["xml-crypto", "runtime", "Creates and checks XML digital signatures. This is what makes SAML trustworthy."],
  ["@xmldom/xmldom", "runtime", "Parses XML text into a tree we can search, for SAML."],
  ["typescript", "dev", "Adds types, so mistakes like a misspelled claim name show up before you run anything."],
  ["tsx", "dev", "Runs `.ts` files directly, with no build step. Also runs our tests."],
  ["@types/*", "dev", "Type information for Express, cookie-parser and Node."],
];

const D = "01-sso-agent-broker";
export const projectDir = D;

export interface FilePhase {
  id: string;
  title: string;
  intro: string;
  files: FileEntry[];
}

export const phases: FilePhase[] = [
  {
    id: "phase-foundation",
    title: "Phase A — Foundation: settings, keys, logs",
    intro: "Before any security logic, we need a place for settings, a way to make cryptographic keys, and an audit trail. Everything else stands on these.",
    files: [
      {
        path: "package.json",
        role: "The project's ID card: name, scripts you can run, and libraries it needs.",
        eli5: "A shopping list plus a list of buttons. `npm install` buys everything on the list. `npm run dev` presses the \"dev\" button.",
        why: [
          "`\"type\": \"module\"` turns on modern `import` syntax everywhere.",
          "`engines.node >= 20.12` because we use `process.loadEnvFile`, which is built into Node from 20.12, so we don't need the `dotenv` package.",
          "`setup` / `dev` / `agent` / `test` scripts give learners **one memorable command per step**.",
          "Only 5 runtime dependencies. Fewer dependencies means less for a security reviewer to audit (supply-chain risk).",
        ],
      },
      {
        path: "tsconfig.json",
        role: "Tells TypeScript how strict to be and what modern JavaScript to target.",
        eli5: "The rulebook for the spell-checker. We set it to **strict**, so it nags us about every possible mistake.",
        why: [
          "`strict: true` catches `undefined` bugs, like reading `payload.sub` when it might be missing.",
          "`module/moduleResolution: NodeNext` matches how Node really loads ES modules. That's why imports end in `.js` even in `.ts` files.",
          "`noEmit` because `tsx` runs the code. `tsc` is only used to **check** types (`npm run typecheck`).",
        ],
      },
      {
        path: ".gitignore",
        role: "Files git must never commit.",
        eli5: "A \"do not pack\" list for your suitcase. Private keys and secrets stay home.",
        why: [
          "`.keys/` holds **private keys**. Committing them is the classic leak that gets companies breached.",
          "`.env` holds secrets. We commit `.env.example` (no real values) instead, so people know which settings exist.",
        ],
      },
      {
        path: ".env.example",
        role: "A template of every setting, with no real secrets.",
        eli5: "A form with blank boxes. `npm run setup` copies it and fills the boxes with random secrets.",
        why: [
          "URLs are configurable, so the same code runs on localhost, in Docker or in the cloud.",
          "`OIDC_CLIENT_SECRET` is what the broker uses to prove itself to the IdP. `RESOURCE_CLIENT_SECRET` is what the API uses to call introspection.",
        ],
      },
      {
        path: "src/config.ts",
        role: "Every setting in one file, including the most important number in the project: `ACCESS_TOKEN_TTL_SECONDS = 300`.",
        eli5: "The control panel of the whole machine. Want tokens to last 2 minutes instead of 5? Turn one knob here.",
        why: [
          "`process.loadEnvFile(\".env\")` reads secrets from the environment, never from code (one of the 12-factor app rules).",
          "Security constants are **named and commented** (`MAX_ASSERTION_AGE_SECONDS`, `REVOKE_GRANT_ON_ESCALATION`). Reviewers can check policy without reading logic.",
          "OIDC calls the app a **client id** and SAML calls it an **entity id**. Both live here so the bridge has one source of truth.",
          "`SET_ACCOUNT_DISABLED` is a standard RISC event URI, not a made-up string.",
        ],
      },
      {
        path: "src/shared/keys.ts",
        role: "Generates, saves and loads the three signing key pairs (IdP, broker, agent).",
        eli5: "Each service gets a **secret pen** (private key) to sign notes and a **public stamp sample** (public key) so others can check its signatures.",
        why: [
          "**RS256** (RSA) for the IdP because SAML tooling expects RSA. **ES256** (elliptic curve) for the broker and agent because the keys are small and fast.",
          "Each key gets a `kid` so verifiers can pick the right key during **rotation**.",
          "Files are written with `mode: 0o600`, so only your user account can read them.",
          "We save both JWK (for `jose`) and PEM (for `xml-crypto`). Same key, two formats.",
          "`ensureKeys` is **idempotent**: running it twice never overwrites a key, so tokens you already issued stay valid.",
        ],
        watch: "In production, private keys live in a KMS or HSM (AWS KMS, GCP KMS, Azure Key Vault) and never touch disk. Files are fine for learning.",
      },
      {
        path: "scripts/setup.ts",
        role: "`npm run setup`: creates `.env` with random secrets and generates the keys.",
        eli5: "The \"unpack the box and charge the batteries\" step you do once before playing.",
        why: [
          "`randomBytes(24)` gives cryptographically secure secrets. Never use `Math.random()` for secrets.",
          "It imports `keys.ts` **after** writing `.env` (a dynamic `await import`), so `KEYS_DIR` from the new `.env` is respected.",
          "It's safe to rerun: it skips anything that already exists.",
        ],
      },
      {
        path: "src/shared/audit.ts",
        role: "An append-only audit trail of who did what, for whom, and when.",
        eli5: "A diary that only lets you **add** pages, never tear them out.",
        why: [
          "Every event has `actor` (agent or user) and `onBehalfOf` (the human). That's the delegation story in one log line.",
          "We print one JSON object per line, the format Splunk, Datadog and Elastic ingest without any parsing work.",
          "We keep only 500 events in memory, so the demo can't eat all your RAM.",
        ],
      },
      {
        path: "src/shared/html.ts",
        role: "The plain-HTML page wrapper and an `esc()` function for the demo UIs.",
        eli5: "A picture frame for every page, plus a rule: **never** let someone's name sneak in code.",
        why: [
          "`esc()` HTML-escapes every value we print. A user named `<script>` can't run JavaScript (this stops XSS, cross-site scripting).",
          "No React in the project on purpose: the lesson is security, and the UI stays out of the way.",
        ],
      },
    ],
  },
  {
    id: "phase-idp",
    title: "Phase B — The mock enterprise IdP (Okta/Entra stand-in)",
    intro: "To test SSO without signing up for anything, we build a tiny but honest IdP. It speaks real OIDC and real signed SAML, and it can send real security events. Later you swap it for Okta or Entra by changing one URL.",
    files: [
      {
        path: "src/idp/users.ts",
        role: "The fake company directory: two employees with different groups.",
        eli5: "The school office's list of kids. Alice is in the \"calendar power users\" club and Bob isn't.",
        why: [
          "**Groups** drive permissions later. Bob can't delegate `calendar:write` because he isn't in `calendar-power-users`.",
          "`active: false` models **deprovisioning** (an employee leaves, or a laptop is stolen).",
          "`id` is immutable (`u-alice`). Emails change, ids must not. We key everything on `id`.",
        ],
      },
      {
        path: "src/idp/saml.ts",
        role: "Builds a SAML Response and digitally signs the Assertion inside it.",
        eli5: "Writing the formal XML letter (\"This is Alice, she's in these clubs\"), then pressing the wax seal on it.",
        why: [
          "The Assertion includes `Issuer`, `Audience` (who it's for), `NotBefore`/`NotOnOrAfter` (a 5-minute window) and attributes (`uid`, `email`, `groups`).",
          "We sign with **RSA-SHA256** and **exclusive canonicalisation**, the modern, interoperable choice. SHA-1 is broken.",
          "The signature goes **inside** the Assertion (an enveloped signature), so the Assertion is self-protecting.",
          "Every value passes through `esc()`, so a group named `</saml:Attribute>` can't break the XML.",
        ],
      },
      {
        path: "src/idp/server.ts",
        role: "The IdP web server: OIDC discovery, authorize, token, JWKS, SAML login, and an admin console that **deprovisions** users.",
        eli5: "The school office's front desk. It checks who you are, hands out stickers (OIDC) or letters (SAML), and phones everyone when a kid leaves.",
        why: [
          "`/.well-known/openid-configuration`: apps **discover** endpoints instead of hard-coding them. Real IdPs work exactly like this.",
          "`/authorize` rejects unknown `redirect_uri`s. An open redirect is how attackers steal codes.",
          "We **only** allow `response_type=code` with **PKCE S256**. The implicit flow is deprecated in OAuth 2.1.",
          "Codes are random, last 60 seconds, and are deleted on first use, **even if the checks fail**.",
          "`timingSafeEqual` compares secrets without leaking timing hints.",
          "Deprovisioning signs a **Security Event Token** (`typ: secevent+jwt`) and POSTs it to the broker (RFC 8935 push delivery).",
        ],
        watch: "This IdP has no passwords or MFA. You pick a user from a list. That's fine for a mock and never OK for anything real.",
      },
    ],
  },
  {
    id: "phase-broker-core",
    title: "Phase C — Broker core: policy, grants, tokens, revocation",
    intro: "The heart of the project. A user approves a **grant** (a permission slip). The agent trades that grant for **5-minute tokens**. Revocation can kill either one.",
    files: [
      {
        path: "src/broker/policy.ts",
        role: "Scope catalogue, agent registry, and the golden rule: **agent ∩ user**.",
        eli5: "The rulebook: the robot can only get keys to doors that **both** the robot is allowed through **and** Mom is allowed through.",
        why: [
          "`requiresGroup` ties scopes to IdP groups, so enterprise IT keeps control through the tools they already use.",
          "Each agent has `allowedScopes` (a ceiling), `allowedAudiences` (which APIs) and its own public key, which is a **registered non-human identity**.",
          "`delegableScopes` is an intersection, so a robot can **never** hold more power than the person who sent it. Say this sentence in interviews.",
          "`isAgentId` uses `Object.hasOwn` so a crafted id like `__proto__` can't match.",
        ],
      },
      {
        path: "src/broker/store.ts",
        role: "In-memory storage for sessions, grants, issued tokens and a replay cache.",
        eli5: "The broker's notebook. It writes down every ticket it ever handed out, so it can cancel any of them.",
        why: [
          "We record **every issued `jti`**. Without this you can't revoke a JWT before it expires.",
          "`markSeenOnce` is a generic replay guard for agent assertions, SAML assertion IDs and security event ids.",
          "A cleanup timer removes expired entries. `unref()` means it never keeps the process alive.",
          "We use Maps instead of a database so the demo needs no setup. In production use Redis for revocation (fast, with TTLs) and Postgres for grants and audit.",
        ],
      },
      {
        path: "src/broker/session.ts",
        role: "The browser session cookie for the signed-in human.",
        eli5: "A wristband the broker puts on you after the office checks your ID, so you don't have to sign in on every page.",
        why: [
          "`httpOnly`: JavaScript can't read the cookie, so an XSS bug can't steal it.",
          "`sameSite: \"lax\"`: other sites can't submit forms using your cookie, which blocks CSRF.",
          "`secure` in production means the cookie is sent over HTTPS only.",
          "`endAllSessionsFor` lets automatic revocation sign a user out everywhere.",
        ],
      },
      {
        path: "src/broker/grants.ts",
        role: "Creates delegation grants and finds them by their secret handle.",
        eli5: "The permission slip Mom signs. The robot gets a **secret code** for the slip. The broker keeps only a **fingerprint** of the code, like a password.",
        why: [
          "Scopes are **re-checked on the server**. Never trust the checkboxes a browser sends.",
          "The grant lifetime is clamped between 1 minute and 8 hours (`MAX_GRANT_TTL_SECONDS`).",
          "The handle is 256 random bits, shown **once**, stored as a **SHA-256 hash**. If the database leaks, the handles don't.",
          "The `dgr_` prefix makes leaked handles easy to spot with secret scanners (GitHub does this for `ghp_` tokens).",
        ],
      },
      {
        path: "src/broker/token-service.ts",
        role: "Mints the 5-minute agent access token.",
        eli5: "The ticket machine. It prints \"Robot may READ Alice's calendar until 12:05\", seals it, and writes it in the notebook.",
        why: [
          "`typ: at+jwt` follows the RFC 9068 access-token profile, so an ID token can't be confused with an access token.",
          "`sub` is the human, `act.sub` is the agent and `client_id` is the software: the full delegation chain.",
          "`aud` pins the token to **one API**. A token for the Calendar API is useless at the Payroll API.",
          "`exp = min(now + 300, grant expiry)`: a token never outlives its permission slip.",
          "`jti` is a unique id per token, which makes revocation possible.",
        ],
      },
      {
        path: "src/broker/revocation.ts",
        role: "Revoke one token, a whole grant, or everything for a user. Also answers \"is this token still active?\".",
        eli5: "The big red buttons: cancel one ticket, tear up the permission slip, or (when someone leaves school) cancel **everything** they ever signed.",
        why: [
          "Revoking a grant **cascades** to every token minted from it.",
          "`revokeEverythingForUser` also ends the user's broker sessions.",
          "`isTokenActive` checks token, grant **and** expiry. Any one failing means \"no\".",
          "Every revocation is audited with a **reason**. Reviewers will ask why access was removed.",
        ],
      },
      {
        path: "src/broker/token-exchange.ts",
        role: "RFC 8693 token exchange. The agent proves who it is, shows its grant, and gets a down-scoped token. Asking for too much trips an alarm.",
        eli5: "The ticket counter. The robot shows its own ID card **and** Mom's permission slip. Ask for less than the slip allows: fine. Ask for more: the slip gets shredded on the spot.",
        why: [
          "The agent authenticates with **private_key_jwt** (RFC 7523): a 60-second JWT signed by its own key, with `aud` = our token endpoint. No shared password.",
          "Assertions are single-use (`jti` replay cache), so a captured assertion can't be reused.",
          "The grant must belong to **this** agent. A stolen handle is useless without the agent's private key.",
          "The audience must be one the agent is registered for (`invalid_target` otherwise).",
          "**Down-scoping**: the agent asks only for what this task needs (`calendar:read`), even if the grant has more.",
          "**Tripwire**: requesting any scope outside the grant revokes the whole grant. That's an automatic response to a possibly prompt-injected agent.",
          "Errors use standard OAuth codes (`invalid_grant`, `invalid_scope`, …), so any OAuth client knows how to react.",
        ],
      },
    ],
  },
  {
    id: "phase-broker-login",
    title: "Phase D — The SSO bridge: OIDC and SAML login",
    intro: "Now the broker learns to sign humans in through either protocol. Both paths end in the same session, which is why we call it a **bridge**.",
    files: [
      {
        path: "src/broker/oidc-login.ts",
        role: "OIDC relying party: Authorization Code + PKCE, with state, nonce and full ID-token verification.",
        eli5: "The broker sends you to the office with three secret handshakes, gets a one-time code back, swaps it for a sealed sticker, and checks every part of the seal.",
        why: [
          "**Discovery** is cached, and the `issuer` in the document must equal `IDP_URL` (mix-up protection).",
          "`createRemoteJWKSet` fetches and caches the IdP's public keys, and refetches them on an unknown `kid`, so rotation just works.",
          "`state` is stored server-side **and** in a short cookie. Both must match (login-CSRF defence).",
          "The code is exchanged **back-channel** with client authentication (HTTP Basic), never in the browser.",
          "`jwtVerify` checks the signature, `iss`, `aud`, `exp` and the algorithm allow-list (`RS256` only, so no `alg: none` tricks). Then we check `nonce` ourselves.",
        ],
      },
      {
        path: "src/broker/saml-login.ts",
        role: "SAML ACS endpoint with defences against XML Signature Wrapping and replay.",
        eli5: "Opening the formal letter, checking the wax seal, and reading **only the part under the seal**. A sneaky kid might staple a fake page next to the real one.",
        why: [
          "We require **exactly one** Assertion and **one** Signature. Extra ones are a wrapping-attack smell.",
          "We read user data from `getSignedReferences()`, **the exact bytes the signature covers**, not from the original document. This is the key XSW defence.",
          "We check `Issuer`, `Audience`, and `NotBefore`/`NotOnOrAfter` with a 30-second clock-skew allowance.",
          "`RelayState` plays the role of OIDC's `state`. The assertion `ID` goes into the replay cache.",
          "The cookie notes explain `SameSite=None; Secure` for real cross-site IdPs, a common production gotcha.",
        ],
        watch: "Hand-rolled SAML is where real breaches happen. In production prefer a maintained SAML library or your IdP vendor's SDK, and keep these tests.",
      },
    ],
  },
  {
    id: "phase-broker-events",
    title: "Phase E — Automatic revocation, UI and wiring",
    intro: "Here the broker learns to **listen** to the IdP, shows humans a consent screen and dashboard, and exposes the standard OAuth endpoints.",
    files: [
      {
        path: "src/broker/security-events.ts",
        role: "Receives signed Security Event Tokens from the IdP and revokes everything for disabled users.",
        eli5: "The phone on the wall. When the office calls to say \"Alice left\", the broker cancels all of Alice's robot tickets right away.",
        why: [
          "We verify the signature with the IdP's JWKS, plus `iss`, `aud` and `typ: secevent+jwt`. A login ID token can't be passed off as an event.",
          "The event `jti` goes into the replay cache, so duplicate deliveries are answered with `202` and nothing else happens.",
          "This mirrors **Shared Signals (SSF) / CAEP / RISC**, which Okta, Entra and Google already support.",
        ],
      },
      {
        path: "src/broker/dashboard.ts",
        role: "The human pages: sign-in, the consent screen, live grants and tokens with revoke buttons, and the audit log.",
        eli5: "The control room. You see every robot ticket counting down, and you can press a red button on any of them.",
        why: [
          "The consent screen shows **only** scopes the user is allowed to delegate. The others are disabled, with the reason shown.",
          "Revoke endpoints check **ownership** (`g.userId === s.userId`). Without this check, anyone could revoke anyone's grants (an IDOR bug).",
          "Signing out does **not** revoke agent grants. This is a deliberate, documented product decision (the agent finishes its task).",
          "The live section refreshes every 3 seconds, so you can watch the 5-minute timers.",
        ],
      },
      {
        path: "src/broker/server.ts",
        role: "Wires all broker routes together and exposes `/token`, `/introspect`, JWKS and metadata.",
        eli5: "The broker's building map: which door leads to which room.",
        why: [
          "`securityEvents` is mounted **before** `urlencoded`, because it needs the raw JWT body.",
          "RFC 8414 metadata lets clients discover the token endpoint, JWKS and supported auth methods.",
          "`Cache-Control: no-store` on `/token`: tokens must never sit in a cache.",
          "Introspection authenticates the caller and answers **only** `active: false` on failure, without explaining why.",
        ],
      },
    ],
  },
  {
    id: "phase-api-agent",
    title: "Phase F — The protected API and the AI agent",
    intro: "Finally, the two parties at the end of the chain: the API that guards the data, and the agent that wants it.",
    files: [
      {
        path: "src/resource/server.ts",
        role: "The Acme Calendar API. It checks the token offline, asks the broker whether it was revoked, then checks the scope.",
        eli5: "The minibar's lock. It checks the seal, phones the desk to ask \"still OK?\", and checks the ticket says **minibar**.",
        why: [
          "**Check 1, offline:** signature, `iss`, `aud`, `exp`, `typ` and the algorithm allow-list. It's fast and has no network hop.",
          "**Check 2, online:** introspection catches tokens revoked before they expire. The trade-off is one network hop per request. At scale you'd cache this for a few seconds or receive revocation pushes.",
          "**Check 3, scope:** `403 insufficient_scope` is a different error from `401 invalid_token`. Standard RFC 6750 `WWW-Authenticate` headers tell clients which one happened.",
          "Data is filtered by `sub` (the **human**), so the agent sees only Alice's events.",
          "`createdBy` records **\"calendar-assistant on behalf of alice\"**, so humans can see who did what.",
        ],
      },
      {
        path: "src/index.ts",
        role: "Starts all three services in one process.",
        eli5: "One power switch that turns on the office, the ticket counter and the minibar at the same time.",
        why: [
          "One command (`npm run dev`) instead of three terminals keeps it beginner-friendly.",
          "`loadKey(\"broker\")` fails fast with \"Run npm run setup first\" instead of a confusing crash later.",
        ],
      },
      {
        path: "src/agent/agent.ts",
        role: "The demo AI agent CLI, with `--watch` and `--escalate` modes.",
        eli5: "The robot butler. It shows its ID, gets a short ticket, does one job, and comes back for a new ticket next time.",
        why: [
          "It asks for the **least** scope first (`calendar:read`), then `calendar:write` only for the write. That's least privilege in action.",
          "It tries a write with a read token **on purpose**, so you see the `403`.",
          "`decodeJwt` is used only to **peek** at claims for printing. Decoding is **not** verifying.",
          "`--watch` loops every 15 seconds so you can revoke in the dashboard and watch it fail live.",
          "`--escalate` simulates a prompt-injected agent asking for `mail:send`.",
        ],
      },
    ],
  },
  {
    id: "phase-tests",
    title: "Phase G — Proving it: end-to-end security tests",
    intro: "Security claims without tests are just opinions. This file boots everything and attacks it.",
    files: [
      {
        path: "test/e2e.test.ts",
        role: "8 end-to-end tests: the happy path, SAML tampering, scope ceilings, forged and replayed assertions, manual revocation, the tripwire, deprovisioning, and forged events.",
        eli5: "A practice fire drill. We pretend to be the bad guy and check that every alarm rings.",
        why: [
          "It uses separate ports (51xx) and a **temp key folder**, so it never touches your dev setup.",
          "A tiny `Browser` class follows redirects and keeps cookies, so we test the **real** HTTP flows, not mocks.",
          "It asserts `exp - iat === 300`. The project's headline promise is a test.",
          "The SAML test flips `u-bob` to `u-alice` inside a signed assertion and expects a `401`.",
          "Paste this list into a security questionnaire: each test is evidence for a control.",
        ],
      },
    ],
  },
];

export const reviewQA: [string, string][] = [
  ["How do agents authenticate? Any shared secrets?", "Each agent has its own key pair and uses private_key_jwt (RFC 7523). Assertions last 60s, are single-use and are audience-bound. See `token-exchange.ts`."],
  ["How long do agent tokens live?", "300 seconds, enforced in `config.ts` and proven by a test. They are also capped at the grant's expiry."],
  ["Can an agent exceed the user's permissions?", "No. Delegable scopes = agent ceiling ∩ user entitlements (IdP groups), re-checked on the server. See `policy.ts` and `grants.ts`."],
  ["What if an agent is prompt-injected and asks for more?", "The escalation tripwire revokes the whole grant and all its tokens, with an audit event. See `token-exchange.ts`."],
  ["How fast is access removed when an employee leaves?", "Seconds. The IdP pushes a signed RISC account-disabled SET, and the broker revokes all grants, tokens and sessions. See `security-events.ts`."],
  ["Can you revoke a JWT before expiry?", "Yes. Every `jti` is recorded, and the API introspects on each request. See `revocation.ts` and `resource/server.ts`."],
  ["How are signing keys protected and rotated?", "There is a `kid` on every key and a public JWKS. Files are 0600 in the demo, KMS/HSM in production. Rotation = add a new key to the JWKS, switch signing, retire the old key."],
  ["Is there an audit trail for agent actions?", "Yes. JSON-lines events with `actor` (agent) and `onBehalfOf` (human) for every grant, token, API call and revocation."],
  ["Which standards do you follow?", "OIDC Core, SAML 2.0, OAuth 2.0 + PKCE (RFC 7636), Token Exchange (RFC 8693), JWT access tokens (RFC 9068), Introspection (RFC 7662), SET (RFC 8417/8935), Bearer (RFC 6750)."],
  ["What about SAML signature wrapping?", "We require exactly one Assertion and one Signature, read only the signed bytes, check issuer, audience and time window, and keep a replay cache. Covered by a tamper test."],
];
