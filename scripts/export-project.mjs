// Copies projects/<dir> into the fde-projects repo (one repo, one folder per project),
// commits it there, and writes the downloadable zip.
//
//   node scripts/export-project.mjs 05-mcp-erp-bridge fde-05-mcp-erp-bridge
//
// The repo lives next to this site at ../fde-projects (GitHub: <owner>/fde-projects).
// Push it with:  cd ../fde-projects && git push
import { cpSync, existsSync, mkdirSync, readdirSync, rmSync } from "node:fs";
import { execFileSync } from "node:child_process";
import path from "node:path";

const [dir, folder] = process.argv.slice(2);
if (!dir || !folder) {
  console.error("Usage: node scripts/export-project.mjs <project-dir> <folder-in-fde-projects>");
  process.exit(1);
}

const siteRoot = process.cwd();
const src = path.join(siteRoot, "projects", dir);
const repoRoot = path.resolve(siteRoot, "..", "fde-projects");
const dest = path.join(repoRoot, folder);
const zip = path.join(siteRoot, "public", "downloads", `${dir}.zip`);
// Generated, huge, or secret: never exported (each project's .gitignore agrees).
const SKIP = new Set(["node_modules", ".keys", ".env", ".git", ".DS_Store", "dist", ".cache", ".terraform",
  ".venv", "data", "__pycache__", ".pytest_cache"]);

if (!existsSync(src)) throw new Error(`No such project: ${src}`);
const git = (...args) => execFileSync("git", args, { cwd: repoRoot, encoding: "utf8" }).trim();
if (!existsSync(path.join(repoRoot, ".git"))) throw new Error(`${repoRoot} is not a git repo (clone <owner>/fde-projects there first)`);

// Mirror the files: clear the project folder, then copy fresh.
mkdirSync(dest, { recursive: true });
for (const entry of readdirSync(dest)) rmSync(path.join(dest, entry), { recursive: true, force: true });
cpSync(src, dest, { recursive: true, filter: (p) => !SKIP.has(path.basename(p)) });

git("add", "-A", "--", folder);
if (git("status", "--porcelain", "--", folder)) {
  git("commit", "-m", `Sync ${folder} from FDE Academy`, "--", folder);
  console.log(`✔ committed ${folder} in ${repoRoot}`);
} else {
  console.log(`• no changes in ${folder}`);
}

// The zip is exactly what is committed for this folder.
mkdirSync(path.dirname(zip), { recursive: true });
git("archive", "--format=zip", `--prefix=${dir}/`, "-o", zip, `HEAD:${folder}`);
console.log(`✔ wrote ${path.relative(siteRoot, zip)}`);
