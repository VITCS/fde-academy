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

## Publish the project code

All projects live in one repo, [VITCS/fde-projects](https://github.com/VITCS/fde-projects), one folder each.
The site's "View on GitHub" links and `git clone` instructions point there.

```bash
npm run export:06   # refreshes ../fde-projects/fde-06-… (commits there) and public/downloads/06-….zip
cd ../fde-projects && git push
```

To point the links at a fork, set `NEXT_PUBLIC_GITHUB_OWNER=<owner>` at build time (an empty value hides them).

## Deploy

- **Docker (your own server):** see [Deploy with Docker](#deploy-with-docker) below.
- **Vercel:** import the repo; no extra settings needed.

## Add the next project

1. Build the code in `projects/07-…/` with its own README and tests.
2. Add a tutorial in `content/tutorials/project-07.tsx` (+ `-data.ts`) and a walkthrough in `content/flows/project-07.ts`.
3. Flip its entry in `content/projects.ts` to `status: "live"` with `dir` and `repo`.
4. Register it in `app/projects/[slug]/page.tsx`, `content/course.ts` and `content/flows/index.ts`, add an `export:07` script, and run it.

## Deploy with Docker

On any server with Docker and the Compose plugin:

```bash
git clone https://github.com/VITCS/fde-academy.git && cd fde-academy
cp .env.example .env            # optional: PORT, NEXT_PUBLIC_GITHUB_OWNER, DOMAIN
docker compose up -d --build    # → http://<server>:3000
```

With HTTPS (point your domain's DNS at the server and open ports 80 and 443 first):

```bash
DOMAIN=academy.example.com docker compose --profile https up -d --build
```

Caddy obtains and renews the certificate automatically. In this mode you can drop the
`ports` mapping of `web` so the site is reachable only through Caddy.

Update after pulling new commits: `git pull && docker compose up -d --build`.
The image runs Next.js's standalone server as a non-root user on a read-only filesystem.

