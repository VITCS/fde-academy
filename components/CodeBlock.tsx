import { codeToHtml } from "shiki";
import { CopyButton } from "./CopyButton";

async function highlight(code: string, lang: string) {
  "use cache";
  return codeToHtml(code, {
    lang,
    themes: { light: "github-light", dark: "github-dark-dimmed" },
    defaultColor: "light",
  });
}

export async function CodeBlock({
  code,
  lang = "bash",
  filename,
  caption,
}: {
  code: string;
  lang?: string;
  filename?: string;
  caption?: string;
}) {
  const html = await highlight(code, lang);
  return (
    <figure className="my-4 overflow-hidden rounded-xl border border-[var(--line)] bg-[var(--code-bg)]">
      <figcaption className="flex items-center justify-between gap-3 border-b border-[var(--line)] px-3 py-2">
        <span className="truncate font-mono text-xs text-[var(--muted)]">
          {filename ?? (lang === "bash" ? "terminal" : lang)}
          {caption ? <span className="ml-2 font-sans">· {caption}</span> : null}
        </span>
        <CopyButton text={code} />
      </figcaption>
      <div className="code-scroll max-h-[640px] overflow-auto text-[13px] leading-relaxed" dangerouslySetInnerHTML={{ __html: html }} />
    </figure>
  );
}
