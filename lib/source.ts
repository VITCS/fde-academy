// Reads the REAL project source files at build time, so the code shown in the
// tutorial is always exactly the code in the downloadable repo.
import fs from "node:fs";
import path from "node:path";

const root = path.join(process.cwd(), "projects");

export function readProjectFile(projectDir: string, file: string): string {
  return fs.readFileSync(path.join(root, projectDir, file), "utf8").trimEnd();
}

export function langFor(file: string): string {
  const base = path.basename(file);
  const ext = path.extname(file).slice(1);
  if (base === "Dockerfile") return "dockerfile";
  if (base === "Makefile") return "makefile";
  if (base.endsWith(".env.example") || base === ".gitignore") return "ini";
  if (base.endsWith(".env")) return "bash"; // shell-style KEY=value files
  const byExt: Record<string, string> = {
    ts: "ts", tsx: "tsx", js: "js", mjs: "js", json: "json", md: "md",
    sh: "bash", yaml: "yaml", yml: "yaml", tpl: "yaml", tf: "hcl", hcl: "hcl", tfvars: "hcl",
    example: "hcl", // terraform.tfvars.example
    py: "python", toml: "toml", cpy: "cobol", cbl: "cobol", sql: "sql", html: "html",
  };
  return byExt[ext] ?? "text";
}

/** Count lines so learners know how much they're about to type. */
export const lineCount = (code: string) => code.split("\n").length;
