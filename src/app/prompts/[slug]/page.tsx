import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { AGENT_PROMPTS } from "@/lib/prompts-data";
import { AskAiSection } from "@/components/ask-ai";
import { PromptCopyBox } from "@/components/prompt-copy-box";

export function generateStaticParams() {
  return AGENT_PROMPTS.map((p) => ({ slug: p.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const item = AGENT_PROMPTS.find((p) => p.slug === slug);
  if (!item) return { title: "Prompt" };
  return {
    title: item.title,
    description: item.summary,
    alternates: { canonical: `/prompts/${slug}` },
  };
}

export default async function PromptDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const item = AGENT_PROMPTS.find((p) => p.slug === slug);
  if (!item) notFound();

  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-12 pb-20 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[760px]">
      <Link
        href="/prompts"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Prompts
      </Link>

      <p className="mt-6 text-[11px] font-bold tracking-[0.08em] text-muted uppercase">
        {item.section}
      </p>
      <h1 className="mt-1.5 text-[30px] font-bold tracking-[-0.03em] text-ink sm:text-[36px]">
        {item.title}
      </h1>
      <p className="mt-2.5 text-[15.5px] leading-relaxed text-muted">{item.summary}</p>

      <div className="mt-5">
        <AskAiSection
          variant="inline"
          prompt={`Explain how to use the PickMacApps prompt "${item.title}" (https://pickmacapps.store/prompts/${item.slug}).`}
        />
      </div>

      <section className="mt-10">
        <p className="text-[11px] font-bold tracking-[0.08em] text-muted uppercase">
          THE PROMPT
        </p>
        <h2 className="mt-1 text-[20px] font-bold tracking-tight text-ink">
          Copy it, paste it with your project open
        </h2>
        <div className="mt-4">
          <PromptCopyBox prompt={item.prompt} />
        </div>
      </section>
      </div>
    </main>
  );
}
