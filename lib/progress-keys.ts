// What a progress entry may look like. Shared by the API (validation) and the client (sync).
//   flow:<slug>              → highest walkthrough step seen (0-based integer)
//   sec:<slug>:<sectionId>   → "1" when the reader marked the section done, "0" when unmarked
import { course } from "@/content/course";

const bySlug = new Map(course.filter((c) => c.live).map((c) => [c.slug, c]));

export function validEntry(key: string, value: string): boolean {
  const [kind, slug, section, ...rest] = key.split(":");
  const c = bySlug.get(slug ?? "");
  if (!c || rest.length) return false;
  if (kind === "flow" && section === undefined) {
    const n = Number(value);
    return Number.isInteger(n) && n >= -1 && n < Math.max(1, c.steps.length);
  }
  if (kind === "sec" && section) return (value === "1" || value === "0") && c.sections.some((s) => s.id === section);
  return false;
}
