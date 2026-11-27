"use client";

import { useState } from "react";

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
        } catch {
          // Fallback for browsers that block the async clipboard API.
          const ta = document.createElement("textarea");
          ta.value = text;
          document.body.appendChild(ta);
          ta.select();
          document.execCommand("copy");
          ta.remove();
        }
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
      className={`rounded-md border-[1.5px] border-[var(--edge)] px-2.5 py-0.5 font-mono text-[11px] font-bold transition ${copied ? "bg-[var(--green-t)] text-[var(--node-ink)]" : "bg-[var(--card)] text-[var(--ink)] hover:bg-[var(--accent-btn)]"}`}
      aria-label={copied ? "Copied" : `${label} code`}
    >
      {copied ? "Copied ✓" : label}
    </button>
  );
}
