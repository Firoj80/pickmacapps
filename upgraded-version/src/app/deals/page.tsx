import type { Metadata } from "next";
import { Tag } from "lucide-react";
import { getHomepageData } from "@/lib/catalog";
import { AskAiSection } from "@/components/ask-ai";
import { DealCard } from "@/components/deal-card";

export const metadata: Metadata = {
  title: "Deals — PickMacApps",
  description: "Discounts and indie deals from Mac app makers on PickMacApps.",
};

function dealCodeFor(slug: string, badge?: string): string {
  if (badge && /100% off/i.test(badge)) return "FREE100";
  const prefix = slug.replace(/[^a-z0-9]/gi, "").slice(0, 6).toUpperCase();
  return `${prefix || "MAC"}DEAL`;
}

export default async function DealsPage() {
  const data = await getHomepageData();
  const dealApps = data.apps.filter((app) => Boolean(app.dealBadge));

  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-10 pb-16 sm:px-6 sm:pt-14 lg:px-8">
      {/* Header */}
      <div className="max-w-2xl">
        <span className="inline-flex h-10 w-10 items-center justify-center rounded-[11px] bg-emerald-500 text-white shadow-xs">
          <Tag className="h-5 w-5" />
        </span>

        <h1 className="mt-4 text-[34px] font-bold tracking-[-0.03em] text-ink sm:text-[40px]">
          Deals
        </h1>
        <p className="mt-2 text-[15.5px] leading-relaxed text-muted">
          Discounts from Mac app makers, curated for PickMacApps visitors.{" "}
          <span className="text-body font-medium">{dealApps.length} running now.</span>
        </p>

        {/* Reusable Inline ASK AI / Markdown Strip */}
        <div className="mt-5">
          <AskAiSection
            variant="inline"
            prompt="Summarize the active Mac app deals and discounts listed on https://pickmacapps.store/deals."
            markdownHref="https://pickmacapps.store/llms.txt"
          />
        </div>
      </div>

      {/* 3-Column Deal Cards Grid */}
      <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {dealApps.map((app) => (
          <DealCard
            key={app.slug}
            app={app}
            code={dealCodeFor(app.slug, app.dealBadge)}
          />
        ))}
      </div>

      {/* Bottom Maker CTA */}
      <div className="mt-14 text-center text-[13.5px] text-muted">
        Make a Mac app?{" "}
        <a
          href="https://pickmacapps.store/sponsor"
          className="font-semibold text-accent hover:underline"
        >
          Add a deal to your listing
        </a>
        . It shows here and on your app page.
      </div>
    </main>
  );
}
