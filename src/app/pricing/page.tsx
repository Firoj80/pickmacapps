import { Suspense } from "react";
import { unstable_cache } from "next/cache";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, ChevronRight } from "lucide-react";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import {
  getFastTrackPrice,
  getLaunchPlanPrices,
  LAUNCH_PLANS,
  type LaunchPlan,
} from "@/lib/dodo";
import { getHomepageData } from "@/lib/catalog";
import {
  applyPromoDiscountCents,
  getPromoOffer,
  type PromoOfferConfig,
} from "@/lib/site-metrics";
import { InlineAlert } from "@/components/inline-alert";
import { OptimizedImage } from "@/components/optimized-image";
import { PromoCouponBox } from "@/components/promo-coupon-box";
import { SubmitMascotIcon } from "@/components/submit-mascot-icon";
import {
  EnvelopeFilledIcon,
  Grid2x2FilledIcon,
  SparkleFilledIcon,
  WindowCardFilledIcon,
} from "@/components/developer-icons";

export const metadata: Metadata = {
  title: "Pricing · PickMacApps",
  description:
    "Launching is free. A launch package puts your app first on the home page and every list it’s in, with a gold mark by its name.",
  alternates: { canonical: "/pricing" },
  openGraph: {
    title: "Pricing · PickMacApps",
    description:
      "Launching is free. A launch package puts your app first on the home page and every list it’s in, with a gold mark by its name.",
    url: "/pricing",
    images: [{ url: "/api/og?type=pricing", width: 1200, height: 630, alt: "Pricing on PickMacApps" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Pricing · PickMacApps",
    description:
      "Launching is free. A launch package puts your app first on the home page and every list it’s in, with a gold mark by its name.",
    images: ["/api/og?type=pricing"],
  },
};

function GoldMarkSvg({ className = "h-[17px] w-[17px] shrink-0" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="17"
      height="17"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"
        fill="#F59E0B"
      />
      <path
        d="M12 6.8 13.25 10.75 17.2 12l-3.95 1.25L12 17.2l-1.25-3.95L6.8 12l3.95-1.25L12 6.8Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

function ListedTierIcon() {
  return (
    <span
      className="flex h-10 w-10 items-center justify-center rounded-[12px] border border-line bg-gradient-to-b from-surface to-surface-2 shadow-xs"
      aria-hidden="true"
    >
      <SubmitMascotIcon className="h-6 w-6" />
    </span>
  );
}

function FastTrackTierIcon() {
  return (
    <span
      className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-gradient-to-b from-[#3B82F6] to-[#2563EB] text-white shadow-md shadow-blue-500/25"
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path
          d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"
          fill="#FFFFFF"
        />
        <path
          d="m9 12 2 2 4-4"
          stroke="#2563EB"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function FeaturedTierIcon() {
  return (
    <span
      className="flex h-10 w-10 items-center justify-center rounded-[12px] bg-gradient-to-b from-[#FFE042] to-[#FFAE00] text-white shadow-md shadow-amber-500/25"
      aria-hidden="true"
    >
      <svg viewBox="0 0 24 24" fill="none" className="h-5 w-5">
        <path
          d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"
          fill="#FFFFFF"
        />
        <path
          d="m9 12 2 2 4-4"
          stroke="#D97706"
          strokeWidth="2.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function formatWholeOrCents(priceCents: number): string {
  return `$${Math.round(priceCents / 100)}`;
}

async function LaunchPricingCards({ promoOffer }: { promoOffer: PromoOfferConfig }) {
  const prices: Partial<Record<LaunchPlan, number>> = {};
  let fastTrackCents: number | undefined;
  let priceError = "";
  try {
    const [currentPrices, fastTrack] = await Promise.all([
      getLaunchPlanPrices(),
      getFastTrackPrice().catch(() => null),
    ]);
    for (const price of currentPrices) {
      prices[price.plan] = price.priceCents;
    }
    if (fastTrack) fastTrackCents = fastTrack.priceCents;
  } catch {
    priceError = "Live launch prices are temporarily unavailable.";
  }

  const monthPriceCents = prices.month;
  const monthDiscounted =
    monthPriceCents !== undefined
      ? applyPromoDiscountCents(monthPriceCents, promoOffer)
      : null;
  const monthDisplayCents = monthDiscounted ? monthDiscounted.finalCents : monthPriceCents;
  const monthHasDiscount = Boolean(monthDiscounted && monthDiscounted.discountPercent > 0);

  return (
    <>
      <ul className="mx-auto mt-12 grid max-w-[1040px] grid-cols-1 gap-4 md:grid-cols-3">
        {/* 1. LISTED (FREE) */}
        <li className="flex flex-col rounded-[22px] border border-line bg-surface p-2">
          <div className="flex flex-col rounded-[16px] border border-line bg-surface-2/70 p-5">
            <ListedTierIcon />
            <h2 className="mt-5 text-[18px] font-semibold tracking-tight text-ink">Listed</h2>
            <div className="mt-2 flex items-baseline gap-2">
              <p className="text-[40px] leading-none font-bold tracking-[-0.04em] tabular-nums text-ink">
                $0
              </p>
              <span className="text-[13px] text-muted">listed</span>
            </div>
            <p className="mt-2 text-[12.5px] font-medium text-emerald-500">
              3 free apps published per day
            </p>
            <p className="mt-3 min-h-[58px] text-[13px] leading-[1.45] text-muted">
              Get listed in your category and search with a permanent page on PickMacApps.
            </p>
            <Link
              href="/submit"
              data-ml-goal="pricing_cta"
              data-ml-goal-plan="free"
              className="mt-5 inline-flex h-10 w-fit items-center justify-center rounded-full bg-ink px-5 text-[13px] font-semibold text-canvas transition hover:opacity-90"
            >
              Submit Listed
            </Link>
          </div>

          <ul className="space-y-2.5 px-4 pt-5 pb-4 text-[13px] leading-snug text-body">
            {[
              "Listed in category, tags, and search",
              "Scheduled in our 3/day free launch queue",
              "Nofollow link (no dofollow backlink)",
              "No blue check mark badge",
              "Ranked after Featured & Fast Track apps",
              "Blurred analytics preview (full stats in paid tiers)",
              "Public maker profile page (/u/you)",
              "Share a promo code on Deals for free",
            ].map((feature) => (
              <li key={feature} className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </li>

        {/* 2. FAST TRACK */}
        <li className="flex flex-col rounded-[22px] border border-line bg-surface p-2">
          <div className="flex flex-col rounded-[16px] border border-line bg-surface-2/70 p-5">
            <FastTrackTierIcon />
            <h2 className="mt-5 text-[18px] font-semibold tracking-tight text-ink">
              Fast Track
            </h2>
            <div className="mt-2 flex items-baseline gap-2">
              <p className="text-[40px] leading-none font-bold tracking-[-0.04em] tabular-nums text-ink">
                {fastTrackCents === undefined ? "—" : formatWholeOrCents(fastTrackCents)}
              </p>
              <span className="text-[13px] text-muted">one time</span>
            </div>
            <p className="mt-2 text-[12.5px] font-medium text-emerald-500">
              Skip the queue · 2–5h priority review
            </p>
            <p className="mt-3 min-h-[58px] text-[13px] leading-[1.45] text-muted">
              Skip the waiting list with a dofollow backlink, blue badge, and 2nd placement priority everywhere.
            </p>
            {fastTrackCents !== undefined ? (
              <Link
                href="/submit"
                data-ml-goal="pricing_cta"
                data-ml-goal-plan="fast_track"
                className="mt-5 inline-flex h-10 w-fit items-center justify-center gap-1.5 rounded-full border border-line-2 bg-surface px-5 text-[13px] font-semibold text-ink transition hover:border-accent hover:text-accent"
              >
                Fast track my app
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className="mt-5 inline-flex h-10 w-fit items-center justify-center rounded-full border border-line bg-surface/60 px-5 text-[13px] font-medium text-muted"
              >
                Price unavailable
              </span>
            )}
          </div>

          <ul className="space-y-2.5 px-4 pt-5 pb-4 text-[13px] leading-snug text-body">
            {[
              "Everything in Listed included",
              "Dofollow backlink from PickMacApps",
              "2nd placement priority (home, /apps, categories & alternatives)",
              "Blue badge next to your app name",
              "Full analytics in your dashboard",
              "Skip the 3/day queue (2–5h review)",
              "One-time payment, nothing renews",
            ].map((feature) => (
              <li key={feature} className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </li>

        {/* 3. FEATURED (MONTHLY) */}
        <li className="relative flex flex-col rounded-[22px] border border-accent/60 bg-surface p-2 shadow-sm">
          <div className="flex flex-col rounded-[16px] border border-line bg-surface-2/70 p-5">
            <div className="flex items-start justify-between gap-2">
              <FeaturedTierIcon />
              <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-500">
                Most visible
              </span>
            </div>
            <h2 className="mt-5 text-[18px] font-semibold tracking-tight text-ink">
              Featured
            </h2>
            <div className="mt-2 flex items-baseline gap-2">
              {monthHasDiscount && monthPriceCents !== undefined && (
                <span className="text-[18px] font-semibold tabular-nums text-muted line-through">
                  {formatWholeOrCents(monthPriceCents)}
                </span>
              )}
              <p className="text-[40px] leading-none font-bold tracking-[-0.04em] tabular-nums text-ink">
                {monthDisplayCents === undefined ? "—" : formatWholeOrCents(monthDisplayCents)}
              </p>
              <span className="text-[13px] text-muted">per month</span>
            </div>
            <p className="mt-2 text-[12.5px] font-medium text-emerald-500">
              1st priority · Golden badge · Full promo bundle
            </p>
            <p className="mt-3 min-h-[58px] text-[13px] leading-[1.45] text-muted">
              Sponsored top spot with a golden badge, dofollow backlink, social shoutouts, newsletter &amp; Medium mention.
            </p>
            {monthPriceCents !== undefined ? (
              <Link
                href="/launch?plan=month"
                data-ml-goal="pricing_cta"
                data-ml-goal-plan="month"
                className="mt-5 inline-flex h-10 w-fit items-center justify-center gap-1.5 rounded-full bg-accent px-5 text-[13px] font-semibold text-white transition hover:brightness-110"
              >
                Book Featured
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            ) : (
              <span
                aria-disabled="true"
                className="mt-5 inline-flex h-10 w-fit items-center justify-center rounded-full border border-line bg-surface/60 px-5 text-[13px] font-medium text-muted"
              >
                Price unavailable
              </span>
            )}
          </div>

          <ul className="space-y-2.5 px-4 pt-5 pb-4 text-[13px] leading-snug text-body">
            {[
              "1st placement priority everywhere",
              "Golden badge next to your app name",
              "Dofollow backlink from PickMacApps",
              "Full analytics in your dashboard",
              "Social shoutout (X & Threads)",
              "Newsletter feature mention",
              "Medium article mention",
              "One-time 30-day payment, nothing renews",
            ].map((feature) => (
              <li key={feature} className="flex items-start gap-2.5">
                <Check className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-500" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </li>
      </ul>

      <p className="mt-5 text-center text-[13px] text-muted">
        Prices in US dollars, with tax included where it applies. One payment, nothing renews.
      </p>

      {priceError && (
        <InlineAlert variant="error" className="mx-auto mt-4 max-w-[900px]">
          {priceError}
        </InlineAlert>
      )}
    </>
  );
}

const getPricingStats30d = unstable_cache(
  async () => {
    const db = createSupabaseServiceClient();
    if (!db) {
      return { appViews: 0, outboundClicks: 0, sponsoredClicks: 0 };
    }
    const sinceDate = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000)
      .toISOString()
      .slice(0, 10);

    const [{ data: appRows }, { data: clickRows }] = await Promise.all([
      db.from("apps").select("views_7d").eq("status", "published"),
      db
        .from("app_click_daily")
        .select("click_source, clicks")
        .gte("click_date", sinceDate),
    ]);

    const appViews = (appRows ?? []).reduce(
      (sum, row) => sum + (typeof row.views_7d === "number" ? row.views_7d : 0),
      0,
    );
    let outboundClicks = 0;
    let sponsoredClicks = 0;
    for (const row of clickRows ?? []) {
      const c = typeof row.clicks === "number" ? row.clicks : 0;
      if (row.click_source === "outbound_website") outboundClicks += c;
      else if (row.click_source === "featured_card") sponsoredClicks += c;
    }

    return { appViews, outboundClicks, sponsoredClicks };
  },
  ["pricing-stats-30d"],
  { revalidate: 3600 },
);

export default async function PricingPage() {
  const [data, promoOffer, stats] = await Promise.all([
    getHomepageData(),
    getPromoOffer(),
    getPricingStats30d().catch(() => ({ appViews: 0, outboundClicks: 0, sponsoredClicks: 0 })),
  ]);
  const previewApps = data.featuredApps.slice(0, 2);

  const benefits = [
    {
      icon: WindowCardFilledIcon,
      bg: "bg-gradient-to-b from-[#3B82F6] to-[#2563EB]",
      title: "Homepage sidebar",
      desc: "Pinned at the top of the homepage Featured sidebar using the same full directory card, seen by every visitor.",
    },
    {
      icon: Grid2x2FilledIcon,
      bg: "bg-gradient-to-b from-[#C084FC] to-[#9333EA]",
      title: "1st in every list + dofollow",
      desc: "Leads /apps, categories, and alternatives ahead of Fast Track and free apps, with a dofollow backlink from PickMacApps.",
    },
    {
      icon: SparkleFilledIcon,
      bg: "bg-gradient-to-b from-[#FDE047] to-[#F59E0B]",
      title: "A golden badge",
      desc: "Shown beside your app’s name on its page and every directory card for the entire 30-day featured window.",
    },
    {
      icon: EnvelopeFilledIcon,
      bg: "bg-gradient-to-b from-[#4ADE80] to-[#16A34A]",
      title: "Social, newsletter & Medium",
      desc: "A dedicated X & Threads shoutout, featured spot in our weekly newsletter, and a mention in our Medium article.",
    },
  ];

  const steps = [
    {
      step: "1",
      title: "Pick your app and day",
      desc: "Sign in, choose one of your live apps, the package and the day to start.",
    },
    {
      step: "2",
      title: "Pay",
      desc: "Checkout is through Dodo Payments, our Merchant of Record. One payment, nothing renews.",
    },
    {
      step: "3",
      title: "You launch",
      desc: "Your app is featured from the day you picked, for the time you paid for. Your listing stays as it is.",
    },
  ];

  const faqs = [
    {
      q: "The free launch stays free",
      a: "No charge to list, no cut of your sales, and nothing to pay to keep your page. A launch package is the only paid extra.",
    },
    {
      q: "Your app needs to be on PickMacApps",
      a: (
        <>
          The free launch is your listing.{" "}
          <Link href="/submit" className="font-medium text-accent hover:underline">
            Submit your app
          </Link>{" "}
          first; it’s reviewed within a day.
        </>
      ),
    },
    {
      q: "When does it start?",
      a: "The day you pick, and it runs for the time you paid for. There’s always a spot: the featured apps take turns at the front.",
    },
    {
      q: "We may say no",
      a: "We sell launch packages for Mac apps that are listed on PickMacApps, work as described and follow our Terms.",
    },
    {
      q: "All sales are final",
      a: "A launch package is one payment, and it’s final once paid.",
    },
  ];

  return (
    <main className="flex-1">
      <div className="mx-auto w-full max-w-[1040px] px-5 pt-14 pb-20">
        {/* Centered Hero */}
        <div className="flex flex-col items-center text-center">
          <div
            className="flex h-14 w-14 items-center justify-center rounded-[15px] bg-gradient-to-b from-[#FFE042] to-[#FFAE00] text-white shadow-lg shadow-amber-500/20"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" fill="currentColor" className="h-7 w-7">
              <path d="M12 2.5 14.3 9.7 21.5 12l-7.2 2.3L12 21.5l-2.3-7.2L2.5 12l7.2-2.3L12 2.5Z" />
            </svg>
          </div>
          <h1 className="mt-6 max-w-[640px] text-[38px] leading-[1.02] font-bold tracking-[-0.04em] text-ink sm:text-[56px]">
            Launch your Mac app on PickMacApps.
          </h1>
          <p className="mt-4 max-w-[560px] text-[17px] leading-snug text-muted sm:text-[19px]">
            Launching is free. A launch package puts your app first on the home page, its
            categories and every list it’s in, with a gold mark by its name, and in the weekly
            newsletter.
          </p>
        </div>

        {/* Home Page "Featured" Sidebar Preview Mockup */}
        <div className="mt-12 rounded-[24px] border border-line bg-surface p-2">
          <div className="rounded-[18px] border border-line bg-surface-2/50 p-5 sm:p-6">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <p className="flex items-center gap-2 text-[17px] font-semibold tracking-[-0.02em] text-ink">
                <GoldMarkSvg className="h-[18px] w-[18px] shrink-0" />
                <span>Featured</span>
              </p>
              <p className="text-[12px] text-muted">How your app appears in the homepage sidebar</p>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
              {/* Left: subtle directory representation */}
              <div className="hidden rounded-2xl border border-dashed border-line bg-canvas/60 p-4 lg:flex lg:flex-col lg:justify-between">
                <div>
                  <p className="text-[13px] font-semibold text-muted">New on PickMacApps</p>
                  <div className="mt-3 grid grid-cols-2 gap-3 opacity-55">
                    {[1, 2, 3, 4].map((i) => (
                      <div key={i} className="rounded-2xl border border-line bg-surface p-3.5">
                        <div className="flex items-center gap-2.5">
                          <div className="h-9 w-9 rounded-xl bg-surface-2" />
                          <div className="flex-1 space-y-1.5">
                            <div className="h-2.5 w-2/3 rounded-full bg-surface-2" />
                            <div className="h-2 w-1/2 rounded-full bg-surface-2" />
                          </div>
                        </div>
                        <div className="mt-3 h-2 w-full rounded-full bg-surface-2" />
                      </div>
                    ))}
                  </div>
                </div>
                <p className="mt-4 text-[11.5px] text-faint">
                  Featured apps sit in the dedicated spotlight sidebar right next to the directory feed.
                </p>
              </div>

              {/* Right: Real Featured sidebar cards */}
              <div className="space-y-3">
                {/* Your spot */}
                <div className="rounded-2xl border border-amber-400/45 bg-surface p-4 shadow-sm">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-10 w-10 shrink-0 items-end justify-center overflow-hidden rounded-xl border border-amber-400/30 bg-amber-500/10 pt-1">
                        <SubmitMascotIcon className="h-6 w-6" />
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-[14.5px] font-semibold text-ink">
                          <span className="truncate">Your app</span>
                          <GoldMarkSvg className="h-4 w-4 shrink-0" />
                        </p>
                        <p className="truncate text-[12px] text-muted">
                          Your category · Paid / Free
                        </p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-full bg-amber-500/15 px-2 py-0.5 text-[10.5px] font-semibold text-amber-500">
                      Your spot
                    </span>
                  </div>
                  <p className="mt-2.5 line-clamp-2 text-[12.5px] leading-snug text-muted">
                    Your tagline, shown right alongside live featured Mac apps.
                  </p>
                </div>

                {/* Live featured apps */}
                {previewApps.slice(0, 2).map((app) => (
                  <div
                    key={app.slug}
                    className="rounded-2xl border border-line bg-surface p-4"
                  >
                    <div className="flex items-center gap-3">
                      <OptimizedImage
                        src={app.icon}
                        alt={app.name}
                        width={40}
                        height={40}
                        className="h-10 w-10 shrink-0 rounded-xl border border-line object-cover"
                      />
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-[14.5px] font-semibold text-ink">
                          <span className="truncate">{app.name}</span>
                          <GoldMarkSvg className="h-4 w-4 shrink-0" />
                        </p>
                        <p className="truncate text-[12px] text-muted">
                          {app.categoryName}
                        </p>
                      </div>
                    </div>
                    <p className="mt-2.5 line-clamp-2 text-[12.5px] leading-snug text-muted">
                      {app.tagline}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Active Admin Promo Offer & Coupon Code */}
        <PromoCouponBox offer={promoOffer} />

        {/* 3 Pricing Cards */}
        <Suspense
          fallback={
            <div className="mx-auto mt-12 h-56 max-w-[900px] animate-pulse rounded-[22px] bg-surface" />
          }
        >
          <LaunchPricingCards promoOffer={promoOffer} />
        </Suspense>

        {/* Free Launch Strip (Nested Card Style) */}
        <div className="mt-6 rounded-[22px] border border-line bg-surface p-2">
          <div className="flex flex-col items-start justify-between gap-4 rounded-[16px] border border-line bg-surface-2/70 px-5 py-4 sm:flex-row sm:items-center">
            <div className="flex min-w-0 items-center gap-3.5">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-[11px] border border-line bg-surface shadow-xs">
                <SubmitMascotIcon className="h-5 w-5" />
              </span>
              <p className="text-[13.5px] leading-snug text-muted">
                <span className="font-semibold text-ink">Free launch, $0.</span> Listed in our
                3/day queue with a permanent page, nofollow link, and blurred analytics preview.
              </p>
            </div>
            <Link
              href="/submit"
              data-ml-goal="signup_click"
              className="inline-flex h-9 shrink-0 items-center gap-1 rounded-full bg-ink px-4 text-[12.5px] font-semibold text-canvas transition hover:opacity-90"
            >
              <span>Submit your app</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Dynamic 30-Day Stats Section (Below Pricing Cards) */}
        <section aria-labelledby="stats-30d-heading" className="mt-10">
          <div className="rounded-[24px] border border-line bg-surface p-2">
            <div className="rounded-[18px] border border-line bg-surface-2/60 p-5 sm:p-6">
              <p
                id="stats-30d-heading"
                className="text-[12.5px] font-semibold uppercase tracking-[0.06em] text-muted"
              >
                The last 30 days
              </p>

              <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div className="rounded-[16px] border border-line bg-surface p-5">
                  <p className="text-[38px] leading-none font-bold tracking-[-0.04em] tabular-nums text-ink sm:text-[44px]">
                    {stats.appViews.toLocaleString()}
                  </p>
                  <p className="mt-2.5 text-[14.5px] font-semibold text-ink">App page views</p>
                  <p className="mt-0.5 text-[12.5px] text-muted">
                    People who opened apps on PickMacApps.
                  </p>
                </div>

                <div className="rounded-[16px] border border-line bg-surface p-5">
                  <p className="text-[38px] leading-none font-bold tracking-[-0.04em] tabular-nums text-ink sm:text-[44px]">
                    {stats.outboundClicks.toLocaleString()}
                  </p>
                  <p className="mt-2.5 text-[14.5px] font-semibold text-ink">
                    Clicks to makers’ sites
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-muted">
                    Visits we sent to apps’ websites.
                  </p>
                </div>

                <div className="rounded-[16px] border border-line bg-surface p-5">
                  <p className="text-[38px] leading-none font-bold tracking-[-0.04em] tabular-nums text-ink sm:text-[44px]">
                    {stats.sponsoredClicks.toLocaleString()}
                  </p>
                  <p className="mt-2.5 text-[14.5px] font-semibold text-ink">
                    Clicks on sponsored spots
                  </p>
                  <p className="mt-0.5 text-[12.5px] text-muted">
                    Clicks on Featured cards in the last 30 days.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* What a launch package gets you */}
        <section className="mt-20">
          <h2 className="text-[28px] font-semibold tracking-[-0.03em] text-ink">
            What a launch package gets you
          </h2>

          <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((item) => (
              <li
                key={item.title}
                className="flex flex-col rounded-[22px] border border-line bg-surface p-2"
              >
                <div className="flex flex-1 flex-col rounded-[16px] border border-line bg-surface-2/70 p-5">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-[12px] text-white shadow-xs ${item.bg}`}
                  >
                    <item.icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-[15.5px] font-semibold tracking-[-0.01em] text-ink">
                    {item.title}
                  </h3>
                  <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{item.desc}</p>
                </div>
              </li>
            ))}
          </ul>

          {/* 2-Column Visual Preview Mockups */}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Left Mockup: Your app's page */}
            <div className="rounded-[22px] border border-line bg-surface p-2">
              <div className="flex h-full flex-col rounded-[16px] border border-line bg-surface-2/70 p-5">
                <p className="text-[12px] font-medium text-muted">Your app’s page</p>
                <div className="mt-3 rounded-[16px] border border-line bg-gradient-to-br from-emerald-500/[0.06] via-surface to-surface p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex min-w-0 items-center gap-3">
                      <span className="flex h-12 w-12 shrink-0 items-end justify-center overflow-hidden rounded-[14px] border border-line bg-surface-2 pt-1.5">
                        <SubmitMascotIcon className="h-8 w-8" />
                      </span>
                      <div className="min-w-0">
                        <p className="flex items-center gap-1.5 text-[15px] font-semibold text-ink">
                          <span className="truncate">Your app</span>
                          <span title="Featured on PickMacApps" className="inline-flex shrink-0">
                            <GoldMarkSvg />
                          </span>
                        </p>
                        <p className="mt-0.5 truncate text-[12.5px] text-muted">
                          Your tagline, as on your listing.
                        </p>
                      </div>
                    </div>
                    <span className="hidden shrink-0 rounded-full bg-orange-500 px-3 py-1.5 text-[11px] font-semibold text-white sm:inline-flex">
                      Visit website ↗
                    </span>
                  </div>
                </div>
                <p className="mt-4 text-[13.5px] leading-relaxed text-muted">
                  The golden badge appears on your hero card and every directory card, with a
                  dofollow backlink and full dashboard analytics.
                </p>
              </div>
            </div>

            {/* Right Mockup: Its category, and every list it's in */}
            <div className="rounded-[22px] border border-line bg-surface p-6">
              <p className="text-[12px] font-medium text-muted">
                Its category, and every list it’s in
              </p>
              <div className="mt-3 space-y-2 rounded-xl border border-line bg-canvas p-3">
                {/* #1: Your app (Featured / Gold mark) */}
                <div className="flex items-center gap-3 rounded-xl border border-amber-400/30 bg-amber-400/5 px-3 py-2.5">
                  <span className="flex h-9 w-9 shrink-0 items-end justify-center overflow-hidden rounded-xl border border-line bg-surface pt-1.5">
                    <SubmitMascotIcon className="h-6 w-6" />
                  </span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[14px] font-semibold text-ink">
                      <span className="truncate">Your app</span>
                      <span title="Featured on PickMacApps" className="inline-flex shrink-0">
                        <GoldMarkSvg />
                      </span>
                    </p>
                    <p className="truncate text-[12.5px] text-muted">
                      Your tagline, as on your listing.
                    </p>
                  </div>
                </div>

                {/* Golden badge featured apps */}
                {previewApps.map((app) => (
                  <div
                    key={app.slug}
                    className="flex items-center gap-3 rounded-xl border border-line bg-surface px-3 py-2.5"
                  >
                    <OptimizedImage
                      src={app.icon}
                      alt={app.name}
                      width={36}
                      height={36}
                      className="h-9 w-9 shrink-0 rounded-xl border border-line object-cover"
                    />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[14px] font-semibold text-ink">
                        <span className="truncate">{app.name}</span>
                        <span title="Featured on PickMacApps" className="inline-flex shrink-0">
                          <GoldMarkSvg />
                        </span>
                      </p>
                      <p className="truncate text-[12.5px] text-muted">{app.tagline}</p>
                    </div>
                  </div>
                ))}
              </div>
              <p className="mt-4 text-[14px] leading-relaxed text-muted">
                First on the pages for its categories, alternatives, open source and deals, above
                the verified apps. A sort someone picks by hand is that order alone.
              </p>
            </div>
          </div>
        </section>

        {/* How it works */}
        <section className="mt-20">
          <h2 className="text-[28px] font-semibold tracking-[-0.03em] text-ink">How it works</h2>
          <ol className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {steps.map((s) => (
              <li key={s.step} className="rounded-[22px] border border-line bg-surface p-6">
                <span className="block text-[40px] leading-none font-bold tracking-[-0.04em] tabular-nums text-faint">
                  {s.step}
                </span>
                <h3 className="mt-4 text-[16px] font-semibold tracking-[-0.01em] text-ink">
                  {s.title}
                </h3>
                <p className="mt-1 text-[14px] leading-relaxed text-muted">{s.desc}</p>
              </li>
            ))}
          </ol>
        </section>

        {/* Good to know */}
        <section className="mt-20">
          <h2 className="text-[28px] font-semibold tracking-[-0.03em] text-ink">Good to know</h2>
          <dl className="mt-6 grid grid-cols-1 gap-x-10 gap-y-6 text-[15px] leading-relaxed sm:grid-cols-2">
            {faqs.map((faq) => (
              <div key={faq.q}>
                <dt className="font-semibold text-ink">{faq.q}</dt>
                <dd className="mt-1 text-muted">{faq.a}</dd>
              </div>
            ))}
          </dl>
        </section>

        {/* Questions first? Blue Gradient CTA Banner */}
        <section className="group relative mt-20 overflow-hidden rounded-[28px] bg-gradient-to-b from-[#3A9BFF] to-[#0A6CF0] p-7 text-white sm:p-8">
          <div className="relative z-10 max-w-[440px]">
            <h2 className="text-[24px] font-semibold tracking-[-0.025em]">Questions first?</h2>
            <p className="mt-1.5 text-[15px] leading-relaxed text-white/85">
              Not sure which package or dates, or whether your app fits? Message us on X — a person
              reads every message.
            </p>
            <a
              href="https://x.com/hiii_firoj"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex h-10 items-center gap-1.5 rounded-full bg-white px-5 text-[14px] font-medium text-[#0A6CF0] transition hover:bg-white/90"
            >
              Message us
              <ArrowRight className="h-4 w-4" />
            </a>
          </div>

          <div
            className="pointer-events-none absolute -right-2 -bottom-6 hidden opacity-95 sm:block"
            aria-hidden="true"
          >
            <SubmitMascotIcon className="h-32 w-32 -rotate-6" />
          </div>
        </section>
      </div>
    </main>
  );
}
