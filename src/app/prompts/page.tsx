import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { AGENT_PROMPTS, PROMPT_SECTIONS } from "@/lib/prompts-data";
import { AskAiSection } from "@/components/ask-ai";
import { TerminalPromptIcon } from "@/components/developer-icons";

export const metadata: Metadata = {
  title: "Prompts for your coding agent",
  description:
    "Copy one, paste it into Claude Code, Cursor or Codex with your Mac app’s project open, and the agent does the work.",
  alternates: { canonical: "/prompts" },
};

export default function PromptsPage() {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-12 pb-20 sm:px-6 lg:px-8">
      {/* Header */}
      <div className="max-w-2xl">
        <div className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-[#F43F5E]/20 bg-[#F43F5E]/15">
          <TerminalPromptIcon className="h-7 w-7" />
        </div>
        <h1 className="text-[34px] font-bold tracking-[-0.03em] text-ink sm:text-[40px]">
          Prompts for your coding agent
        </h1>
        <p className="mt-2.5 text-[15.5px] leading-relaxed text-muted">
          Copy one, paste it into Claude Code, Cursor or Codex with your Mac app’s project open, and the agent does the work. They cover your listing, your site, and the app itself.
        </p>

        <div className="mt-4 flex flex-wrap gap-2">
          {[
            "9 prompts, free",
            "No sign-in",
            "Claude Code, Cursor, Codex",
            "Reads first, asks before changing",
          ].map((pill) => (
            <span
              key={pill}
              className="rounded-full border border-line bg-surface px-3 py-1 text-[12px] font-medium text-body"
            >
              {pill}
            </span>
          ))}
        </div>

        <div className="mt-5">
          <AskAiSection
            variant="inline"
            prompt="Tell me about the developer coding-agent prompts on PickMacApps (https://pickmacapps.store/prompts)."
          />
        </div>
      </div>

      {/* 4 Prompt Sections */}
      <div className="mt-12 space-y-12">
        {PROMPT_SECTIONS.map((sec) => {
          const items = AGENT_PROMPTS.filter((p) => p.section === sec.eyebrow);
          return (
            <section key={sec.eyebrow}>
              <p className="text-[11px] font-bold tracking-[0.08em] text-muted uppercase">
                {sec.eyebrow}
              </p>
              <h2 className="mt-1 text-[22px] font-bold tracking-tight text-ink">
                {sec.title}
              </h2>
              <p className="mt-1 text-[14px] text-muted">{sec.subtitle}</p>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                {items.map((item) => (
                  <Link
                    key={item.slug}
                    href={`/prompts/${item.slug}`}
                    className="group flex flex-col justify-between rounded-2xl border border-line bg-surface p-5 transition hover:-translate-y-0.5 hover:border-line-2 hover:shadow-md"
                  >
                    <div>
                      <h3 className="text-[15.5px] font-semibold text-ink group-hover:text-accent">
                        {item.title}
                      </h3>
                      <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">
                        {item.summary}
                      </p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1 text-[12.5px] font-semibold text-accent">
                      Open prompt
                      <ArrowRight className="h-3.5 w-3.5 transition group-hover:translate-x-0.5" />
                    </span>
                  </Link>
                ))}
              </div>
            </section>
          );
        })}
      </div>

      {/* How it works */}
      <section className="mt-16 border-t border-line pt-12">
        <p className="text-[11px] font-bold tracking-[0.08em] text-muted uppercase">
          HOW IT WORKS
        </p>
        <h2 className="mt-1 text-[22px] font-bold tracking-tight text-ink">
          Copy, paste, check
        </h2>
        <div className="mt-6 grid grid-cols-1 gap-5 sm:grid-cols-3">
          {[
            {
              step: "1",
              title: "Copy",
              desc: "Pick a prompt and copy it with one click.",
            },
            {
              step: "2",
              title: "Paste with your project open",
              desc: "The agent reads your code and answers with a plan. Nothing changes until you say OK.",
            },
            {
              step: "3",
              title: "Check the result",
              desc: "Each prompt ends with what should hold when it’s done, and most lead to the next step on PickMacApps.",
            },
          ].map((s) => (
            <div key={s.step} className="rounded-2xl border border-line bg-surface p-5">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-surface-2 text-[12px] font-bold text-ink">
                {s.step}
              </span>
              <h3 className="mt-3 text-[14.5px] font-semibold text-ink">{s.title}</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom 2 Callout Cards */}
      <section className="mt-12 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Link
          href="/submit#mcp"
          className="rounded-2xl border border-line bg-surface p-5 transition hover:border-line-2"
        >
          <h3 className="text-[15.5px] font-semibold text-ink">List with the same agent</h3>
          <p className="mt-1 text-[13px] text-muted">
            Your own MCP link, from Submit, lets it list your app on PickMacApps and send it for review.
          </p>
        </Link>
        <Link
          href="/mcp"
          className="rounded-2xl border border-line bg-surface p-5 transition hover:border-line-2"
        >
          <h3 className="text-[15.5px] font-semibold text-ink">Ask it about Mac apps</h3>
          <p className="mt-1 text-[13px] text-muted">
            The public MCP lets any assistant look up apps, prices, requirements and alternatives on PickMacApps.
          </p>
        </Link>
      </section>
    </main>
  );
}
