import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Tag } from "lucide-react";
import { getBackendDealApps } from "@/lib/catalog";
import { DealsGridClient } from "@/components/deals-grid-client";
import { AskAiSection } from "@/components/ask-ai";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Mac App Deals & Discounts",
  description:
    "Exclusive coupon codes, member discounts, and launch deals on curated macOS apps on PickMacApps.",
  alternates: { canonical: "/deals" },
  openGraph: {
    title: "Mac App Deals & Discounts | PickMacApps",
    description:
      "Exclusive coupon codes, member discounts, and launch deals on curated macOS apps.",
    url: "/deals",
    type: "website",
    images: [{ url: "/api/og?type=deals", width: 1200, height: 630, alt: "Mac App Deals on PickMacApps" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Mac App Deals & Discounts | PickMacApps",
    description:
      "Exclusive coupon codes, member discounts, and launch deals on curated macOS apps.",
    images: ["/api/og?type=deals"],
  },
};

export const revalidate = 3600;

async function DealsContent() {
  const dealApps = await getBackendDealApps();

  return (
    <>
      <JsonLdScript
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Deals", path: "/deals" },
        ])}
      />

      <Link
        href="/apps"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>All Mac apps</span>
      </Link>

      <div className="mt-5 flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface text-emerald-500">
          <Tag className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-[32px] font-extrabold tracking-[-0.03em] text-ink sm:text-[40px]">
            Mac app deals
          </h1>
          <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-muted">
            Verified discount codes and member offers directly from Mac app makers.
          </p>
          <p className="mt-2 text-[12.5px] font-medium text-faint">
            {dealApps.length} {dealApps.length === 1 ? "deal" : "deals"} available
          </p>
        </div>
      </div>

      <div className="mt-5">
        <AskAiSection
          variant="inline"
          prompt="Summarize the active Mac app deals and discount codes on https://pickmacapps.store/deals."
          markdownHref="https://pickmacapps.store/llms-full.txt"
        />
      </div>

      {dealApps.length > 0 ? (
        <DealsGridClient apps={dealApps} />
      ) : (
        <div className="mt-10 rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
          <p className="text-[15px] font-semibold text-ink">
            No active deals right now.
          </p>
          <p className="mt-1 text-[13.5px] text-muted">
            Makers can add a member discount code when submitting or editing their app.
          </p>
          <Link
            href="/submit"
            className="mt-4 inline-flex rounded-full bg-accent px-4 py-2 text-[13px] font-semibold text-white hover:bg-accent-hover"
          >
            Submit an app
          </Link>
        </div>
      )}
    </>
  );
}

export default function DealsPage() {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-10 pb-16 sm:px-6 sm:pt-14 lg:px-8">
      <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-surface" />}>
        <DealsContent />
      </Suspense>
    </main>
  );
}
