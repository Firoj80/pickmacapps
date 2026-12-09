"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function PromptCopyBox({ prompt }: { prompt: string }) {
  const [copied, setCopied] = useState(false);

  return (
    <div className="overflow-hidden rounded-2xl border border-line bg-surface">
      <div className="flex items-center justify-between border-b border-line bg-surface-2 px-4 py-2.5 text-[12px] text-muted">
        <span>
          {prompt.split("\n").length} lines · {prompt.split(/\s+/).filter(Boolean).length} words
        </span>
        <button
          type="button"
          onClick={async () => {
            await navigator.clipboard.writeText(prompt);
            setCopied(true);
            setTimeout(() => setCopied(false), 1800);
          }}
          className="inline-flex items-center gap-1.5 rounded-full bg-accent px-3.5 py-1 text-[12px] font-semibold text-white transition hover:bg-accent-hover cursor-pointer"
        >
          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? "Copied" : "Copy prompt"}
        </button>
      </div>
      <pre className="overflow-x-auto whitespace-pre-wrap p-5 font-mono text-[13px] leading-relaxed text-ink">
        {prompt}
      </pre>
    </div>
  );
}
