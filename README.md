# FDE Academy

A Next.js site that teaches 12 Forward Deployed Engineer projects step by step.
Every idea is explained like you're five, every file is shown in full with a copy
button, and every project is a standalone repo you can download and run.

## Run the site locally

```bash
npm install
npm run dev        # http://localhost:3000
npm run build && npm start   # production build
```

## How it's organised

```
app/                      routes (home + /projects/[slug])
components/               CodeBlock (shiki, build-time), CopyButton, Teach (ELI5 boxes, file walkthrough)
content/projects.ts       the 12 projects' metadata
content/tutorials/        one tutorial per project (page sections + data)
projects/<dir>/           the REAL runnable code for each project
public/downloads/         zip of each project (generated)
scripts/export-project.mjs  projects/<dir> → ../fde-projects/<repo> git repo + zip
site.config.ts            site name + GitHub owner for clone links
```

The tutorial pages read files from `projects/<dir>` **at build time**, so the
code learners copy is always byte-for-byte the code in the repo.

## Publish each project as its own GitHub repo

```bash
npm run export:01   # refreshes ../fde-projects/fde-01-sso-agent-broker and public/downloads/01-sso-agent-broker.zip
cd ../fde-projects/fde-01-sso-agent-broker
git remote add origin git@github.com:<you>/fde-01-sso-agent-broker.git
git push -u origin main
```

Then set your GitHub username so the "View on GitHub" and `git clone` instructions appear:

```bash
# .env.local (or your host's environment variables)
NEXT_PUBLIC_GITHUB_OWNER=<you>
```

## Deploy

- **Vercel:** import the repo, no extra settings. Add `NEXT_PUBLIC_GITHUB_OWNER` in Project → Settings → Environment Variables.
- **Your own server:** `npm ci && npm run build && npm start` behind nginx or Caddy (Node 20+). Or `docker build` with the standard Next.js Dockerfile.

## Add the next project

1. Build the code in `projects/02-…/` with its own `package.json`, README and tests.
2. Add a tutorial in `content/tutorials/project-02.tsx` (copy project-01 as a template).
3. Flip its entry in `content/projects.ts` to `status: "live"` with `dir` and `repo`.
4. Register it in `app/projects/[slug]/page.tsx`, add an `export:02` script, and run it.
