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
    <figure className="my-4 overflow-hidden rounded-[12px] border-[1.5px] border-[var(--edge)] bg-[var(--code-bg)] shadow-[2px_3px_0_var(--drop)]">
      <figcaption className="flex items-center justify-between gap-3 border-b-[1.5px] border-[var(--edge)] bg-[var(--paper-2)] px-3 py-1.5">
        <span className="flex min-w-0 items-center gap-2 truncate font-mono text-xs text-[var(--muted)]">
          <span aria-hidden className="flex flex-none gap-1"><i className="h-2.5 w-2.5 rounded-full border border-[var(--edge)] bg-[var(--rose-t)]" /><i className="h-2.5 w-2.5 rounded-full border border-[var(--edge)] bg-[var(--yellow-t)]" /><i className="h-2.5 w-2.5 rounded-full border border-[var(--edge)] bg-[var(--green-t)]" /></span>
          {filename ?? (lang === "bash" ? "terminal" : lang)}
          {caption ? <span className="ml-2 font-sans">· {caption}</span> : null}
        </span>
        <CopyButton text={code} />
      </figcaption>
      <div className="code-scroll max-h-[640px] overflow-auto text-[13px] leading-relaxed" dangerouslySetInnerHTML={{ __html: html }} />
    </figure>
  );
}
