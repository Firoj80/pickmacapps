function ChatGptIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-[#10a37f]`} aria-hidden="true">
      <path d="M22.282 9.821a5.985 5.985 0 0 0-.516-4.91 6.046 6.046 0 0 0-6.51-2.9A6.065 6.065 0 0 0 4.981 4.18a5.985 5.985 0 0 0-3.998 2.9 6.046 6.046 0 0 0 .743 7.097 5.98 5.98 0 0 0 .51 4.911 6.051 6.051 0 0 0 6.515 2.9A5.985 5.985 0 0 0 13.26 24a6.056 6.056 0 0 0 5.772-4.206 5.99 5.99 0 0 0 3.997-2.9 6.056 6.056 0 0 0-.747-7.073zM13.26 22.43a4.476 4.476 0 0 1-2.876-1.04l.141-.081 4.779-2.758a.795.795 0 0 0 .392-.681v-6.737l2.02 1.168a.071.071 0 0 1 .038.052v5.583a4.504 4.504 0 0 1-4.494 4.494zM3.6 18.304a4.47 4.47 0 0 1-.535-3.014l.142.085 4.783 2.759a.771.771 0 0 0 .78 0l5.843-3.369v2.332a.08.08 0 0 1-.033.062L9.74 19.95a4.5 4.5 0 0 1-6.14-1.646zM2.34 7.896a4.485 4.485 0 0 1 2.366-1.973V11.6a.766.766 0 0 0 .388.676l5.815 3.355-2.02 1.168a.076.076 0 0 1-.071 0l-4.83-2.786A4.504 4.504 0 0 1 2.34 7.872zm16.597 3.855l-5.833-3.387L15.119 7.2a.076.076 0 0 1 .071 0l4.83 2.791a4.494 4.494 0 0 1-.676 8.105v-5.678a.79.79 0 0 0-.407-.667zm2.01-3.023l-.141-.085-4.774-2.782a.776.776 0 0 0-.785 0L9.409 9.23V6.897a.066.066 0 0 1 .028-.061l4.83-2.787a4.5 4.5 0 0 1 6.68 4.66zm-12.64 4.135l-2.02-1.164a.08.08 0 0 1-.038-.057V6.075a4.5 4.5 0 0 1 7.375-3.453l-.142.08L8.704 5.46a.795.795 0 0 0-.393.681zm1.097-2.365l2.602-1.5 2.607 1.5v2.999l-2.597 1.5-2.607-1.5Z" />
    </svg>
  );
}

function ClaudeIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={`${className} text-[#d97757]`} aria-hidden="true">
      <path d="M12 2l1.6 6.2 5.4-3.4-3.4 5.4L22 12l-6.4 1.8 3.4 5.4-5.4-3.4L12 22l-1.6-6.2-5.4 3.4 3.4-5.4L2 12l6.4-1.8-3.4-5.4 5.4 3.4L12 2z" />
    </svg>
  );
}

function PerplexityIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={`${className} text-[#20b2aa]`} aria-hidden="true">
      <path d="M12 2v20M4.5 7.5 12 12l7.5-4.5M4.5 16.5 12 12l7.5 4.5M7 4v5.5M17 4v5.5M7 14.5V20M17 14.5V20" />
    </svg>
  );
}

function GrokIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" className={`${className} text-ink`} aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <path d="m15.5 7.5-7 9" />
    </svg>
  );
}

function GoogleAiModeIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={`${className} text-[#6366f1]`} aria-hidden="true">
      <circle cx="11" cy="11" r="7" />
      <path d="m21 21-4.3-4.3" />
      <path d="M11 8v6M8 11h6" />
    </svg>
  );
}

function MarkdownIcon({ className = "h-3.5 w-3.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="2" y="5" width="20" height="14" rx="2" />
      <path d="M6 15V9l3 3 3-3v6M16 9v6m0 0-2-2m2 2 2-2" />
    </svg>
  );
}

export function AskAiSection({
  variant = "inline",
  prompt = "Tell me about PickMacApps (https://pickmacapps.store), a curated directory of hand-picked Mac apps.",
  markdownHref = "https://pickmacapps.store/llms.txt",
}: {
  variant?: "inline" | "footer";
  prompt?: string;
  markdownHref?: string;
}) {
  const encoded = encodeURIComponent(prompt);
  const providers = [
    {
      name: "ChatGPT",
      href: `https://chatgpt.com/?q=${encoded}`,
      icon: <ChatGptIcon className="h-3.5 w-3.5 shrink-0" />,
    },
    {
      name: "Claude",
      href: `https://claude.ai/new?q=${encoded}`,
      icon: <ClaudeIcon className="h-3.5 w-3.5 shrink-0" />,
    },
    {
      name: "Perplexity",
      href: `https://www.perplexity.ai/search?q=${encoded}`,
      icon: <PerplexityIcon className="h-3.5 w-3.5 shrink-0" />,
    },
    {
      name: "Grok",
      href: `https://grok.com/?q=${encoded}`,
      icon: <GrokIcon className="h-3.5 w-3.5 shrink-0" />,
    },
    {
      name: "AI Mode",
      href: `https://www.google.com/search?udm=50&q=${encoded}`,
      icon: <GoogleAiModeIcon className="h-3.5 w-3.5 shrink-0" />,
    },
  ];

  if (variant === "footer") {
    return (
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-line pb-7">
        <span className="text-[13px] font-medium text-muted">
          Ask AI about PickMacApps
        </span>
        <div className="flex flex-wrap items-center gap-2">
          {providers.map((ai) => (
            <a
              key={ai.name}
              href={ai.href}
              target="_blank"
              rel="noopener noreferrer"
              title={`Ask ${ai.name} about PickMacApps`}
              aria-label={`Ask ${ai.name} about PickMacApps`}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface-2/60 transition hover:border-line-2 hover:bg-surface-2"
            >
              {ai.icon}
            </a>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-y-2 text-[12.5px] text-muted">
      <span className="mr-3 text-[10.5px] font-semibold uppercase tracking-[0.08em] text-faint">
        ASK AI
      </span>
      {providers.map((ai, idx) => (
        <span key={ai.name} className="inline-flex items-center">
          <a
            href={ai.href}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 font-medium text-body transition hover:text-ink"
          >
            {ai.icon}
            <span>{ai.name}</span>
          </a>
          {idx < providers.length - 1 && (
            <span aria-hidden="true" className="mx-2 text-faint">
              ·
            </span>
          )}
        </span>
      ))}
      <span aria-hidden="true" className="mx-3 h-3.5 w-px bg-line" />
      <a
        href={markdownHref}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1.5 font-medium text-muted transition hover:text-ink"
      >
        <MarkdownIcon className="h-4 w-4 shrink-0" />
        <span>Markdown</span>
      </a>
    </div>
  );
}
