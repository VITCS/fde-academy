// Turns projects/<dir> into (1) a standalone git repo and (2) a downloadable zip.
//
//   node scripts/export-project.mjs 01-sso-agent-broker fde-01-sso-agent-broker
//
// The standalone repo lands in ../fde-projects/<repo>. Push it to GitHub with:
//   cd ../fde-projects/<repo> && git remote add origin git@github.com:<you>/<repo>.git && git push -u origin main
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const [dir, repo] = process.argv.slice(2);
if (!dir || !repo) {
  console.error("Usage: node scripts/export-project.mjs <project-dir> <repo-name>");
  process.exit(1);
}

const siteRoot = process.cwd();
const src = path.join(siteRoot, "projects", dir);
const dest = path.resolve(siteRoot, "..", "fde-projects", repo);
const zip = path.join(siteRoot, "public", "downloads", `${dir}.zip`);
// Generated, huge, or secret: never exported (each project's .gitignore agrees).
const SKIP = new Set(["node_modules", ".keys", ".env", ".git", ".DS_Store", "dist", ".cache", ".terraform",
  ".venv", "data", "__pycache__", ".pytest_cache"]);

if (!existsSync(src)) throw new Error(`No such project: ${src}`);
mkdirSync(dest, { recursive: true });

// Mirror the files: clear everything except .git, then copy fresh.
for (const entry of readdirSync(dest)) {
  if (entry !== ".git") rmSync(path.join(dest, entry), { recursive: true, force: true });
}
cpSync(src, dest, { recursive: true, filter: (p) => !SKIP.has(path.basename(p)) });

const git = (...args) => execFileSync("git", args, { cwd: dest, encoding: "utf8" }).trim();
if (!existsSync(path.join(dest, ".git"))) {
  git("init", "-b", "main");
  // Reuse the site repo's commit identity (repo-local, never global).
  for (const key of ["user.name", "user.email"]) {
    try {
      const v = execFileSync("git", ["config", key], { cwd: siteRoot, encoding: "utf8" }).trim();
      if (v) git("config", key, v);
    } catch { /* not set: git will ask */ }
  }
}
git("add", "-A");
if (git("status", "--porcelain")) {
  git("commit", "-m", `Sync ${dir} from FDE Academy`);
  console.log(`✔ committed changes in ${dest}`);
} else {
  console.log(`• no changes to commit in ${dest}`);
}

mkdirSync(path.dirname(zip), { recursive: true });
git("archive", "--format=zip", `--prefix=${dir}/`, "-o", zip, "HEAD");
console.log(`✔ wrote ${path.relative(siteRoot, zip)}`);
