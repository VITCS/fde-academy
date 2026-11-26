// Reads the REAL project source files at build time, so the code shown in the
// tutorial is always exactly the code in the downloadable repo.
import fs from "node:fs";
import path from "node:path";

const root = path.join(process.cwd(), "projects");

export function readProjectFile(projectDir: string, file: string): string {
  return fs.readFileSync(path.join(root, projectDir, file), "utf8").trimEnd();
}

export function langFor(file: string): string {
  const ext = path.extname(file).slice(1);
  if (file.endsWith(".env.example") || file.endsWith(".gitignore")) return "ini";
  return ({ ts: "ts", tsx: "tsx", json: "json", md: "md", mjs: "js" } as Record<string, string>)[ext] ?? "text";
}

/** Count lines so learners know how much they're about to type. */
export const lineCount = (code: string) => code.split("\n").length;
