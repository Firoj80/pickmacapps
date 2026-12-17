import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Check, ChevronRight } from "lucide-react";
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

function formatWholeOrCents(priceCents: number): string {
  const dollars = priceCents / 100;
  if (Number.isInteger(dollars)) {
    return `$${dollars}`;
  }
  return new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(dollars);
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

  const tiers: Array<{
    plan: LaunchPlan;
    subtitle: string;
    unitLabel: string;
    summary: string;
    features: string[];
    cta: string;
    href: string;
    highlight: boolean;
    analyticsPlan: string;
  }> = [
    {
      plan: "week",
      subtitle: "7 days featured",
      unitLabel: "for 7 days",
      summary: "Top of the homepage and every list for 7 days.",
      features: [
        "Featured card on the home page",
        "First in every category & list",
        "Gold mark by your app’s name",
        "Included in the weekly newsletter",
      ],
      cta: "Book a week",
      href: "/launch?plan=week",
      highlight: false,
      analyticsPlan: "week",
    },
    {
      plan: "month",
      subtitle: "30 days featured",
      unitLabel: "for 30 days",
      summary: "Maximum visibility across the entire directory for a full month.",
      features: [
        "Featured card on the home page",
        "First in every category & list",
        "Gold mark by your app’s name",
        "Priority placement for 30 days",
      ],
      cta: "Book a month",
      href: "/launch?plan=month",
      highlight: true,
      analyticsPlan: "month",
    },
  ];

  return (
    <>
      <ul className="mx-auto mt-12 grid max-w-[960px] grid-cols-1 gap-4 sm:grid-cols-3">
        <li className="relative flex flex-col rounded-[22px] border border-line bg-surface p-6">
          <h2 className="text-[16px] font-semibold text-ink">Fast track</h2>
          <p className="mt-0.5 text-[12.5px] text-muted">2–5h priority review</p>
          <div className="mt-4 flex items-baseline gap-2">
            <p className="text-[44px] leading-none font-bold tracking-[-0.04em] tabular-nums text-ink">
              {fastTrackCents === undefined ? "—" : formatWholeOrCents(fastTrackCents)}
            </p>
            <span className="text-[13px] text-muted">one time</span>
          </div>
          <p className="mt-2.5 text-[13.5px] leading-snug text-muted">
            Skip the 5/day free waiting list. Reviewed in 2–5 hours.
          </p>

          <hr className="my-5 border-line" />

          <ul className="mb-6 space-y-2.5 text-[13.5px] text-body">
            {[
              "Everything in the free launch",
              "Skip the 5/day waiting list",
              "Reviewed & live within 2–5 hours",
              "Ranked above Blue Badge & Free apps",
            ].map((feature) => (
              <li key={feature} className="flex items-start gap-2">
                <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                <span>{feature}</span>
              </li>
            ))}
          </ul>

          {fastTrackCents !== undefined ? (
            <Link
              href="/submit"
              data-ml-goal="pricing_cta"
              data-ml-goal-plan="fast_track"
              className="mt-auto flex h-11 items-center justify-center gap-1.5 rounded-full border border-accent/70 bg-transparent px-5 text-[14.5px] font-semibold text-accent transition hover:bg-accent hover:text-white"
            >
              Fast track my app
              <ArrowRight className="h-4 w-4" />
            </Link>
          ) : (
            <span
              aria-disabled="true"
              className="mt-auto flex h-11 items-center justify-center rounded-full border border-line px-5 text-[14px] font-medium text-muted"
            >
              Price unavailable
            </span>
          )}
        </li>
        {tiers.map((tier) => {
          const priceCents = prices[tier.plan];
          const discounted =
            priceCents !== undefined
              ? applyPromoDiscountCents(priceCents, promoOffer)
              : null;
          const displayCents = discounted ? discounted.finalCents : priceCents;
          const hasDiscount = Boolean(discounted && discounted.discountPercent > 0);
          return (
            <li
              key={tier.plan}
              className={`relative flex flex-col rounded-[22px] border bg-surface p-6 ${
                tier.highlight ? "border-accent" : "border-line"
              }`}
            >
              {tier.highlight && (
                <span className="absolute -top-2.5 right-5 rounded-full bg-accent px-2.5 py-0.5 text-[12px] font-semibold text-white">
                  Best value
                </span>
              )}

              <h2 className="text-[16px] font-semibold text-ink">
                {LAUNCH_PLANS[tier.plan].label}
              </h2>
              <p className="mt-0.5 text-[12.5px] text-muted">{tier.subtitle}</p>
              <div className="mt-4 flex items-baseline gap-2">
                {hasDiscount && priceCents !== undefined && (
                  <span className="text-[20px] font-semibold tabular-nums text-muted line-through">
                    {formatWholeOrCents(priceCents)}
                  </span>
                )}
                <p className="text-[44px] leading-none font-bold tracking-[-0.04em] tabular-nums text-ink">
                  {displayCents === undefined ? "—" : formatWholeOrCents(displayCents)}
                </p>
                <span className="text-[13px] text-muted">{tier.unitLabel}</span>
              </div>
              <p className="mt-2.5 text-[13.5px] leading-snug text-muted">
                {tier.summary}
              </p>

              <hr className="my-5 border-line" />

              <ul className="mb-6 space-y-2.5 text-[13.5px] text-body">
                {tier.features.map((feature) => (
                  <li key={feature} className="flex items-start gap-2">
                    <Check className="mt-0.5 h-4 w-4 shrink-0 text-emerald-500" />
                    <span>{feature}</span>
                  </li>
                ))}
              </ul>

              {priceCents !== undefined ? (
                <Link
                  href={tier.href}
                  data-ml-goal="pricing_cta"
                  data-ml-goal-plan={tier.analyticsPlan}
                  className={`mt-auto flex h-11 items-center justify-center gap-1.5 rounded-full px-5 text-[14.5px] font-semibold transition ${
                    tier.highlight
                      ? "bg-accent text-white hover:brightness-110"
                      : "border border-accent/70 bg-transparent text-accent hover:bg-accent hover:text-white"
                  }`}
                >
                  {tier.cta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <span
                  aria-disabled="true"
                  className="mt-auto flex h-11 items-center justify-center rounded-full border border-line px-5 text-[14px] font-medium text-muted"
                >
                  Price unavailable
                </span>
              )}
            </li>
          );
        })}
      </ul>

      <p className="mt-4 text-center text-[13px] text-muted">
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

export default async function PricingPage() {
  const [data, promoOffer] = await Promise.all([
    getHomepageData(),
    getPromoOffer(),
  ]);
  const previewApps = data.featuredApps.slice(0, 2);

  const benefits = [
    {
      icon: WindowCardFilledIcon,
      bg: "bg-gradient-to-b from-[#3B82F6] to-[#2563EB]",
      title: "The home page",
      desc: "A large card with your screenshot in the Featured row, the first thing under the heading, and your icon in the row above it if your app is verified.",
    },
    {
      icon: Grid2x2FilledIcon,
      bg: "bg-gradient-to-b from-[#C084FC] to-[#9333EA]",
      title: "First in every list",
      desc: "Your app leads its categories, alternatives, open source and deals, above the verified apps.",
    },
    {
      icon: SparkleFilledIcon,
      bg: "bg-gradient-to-b from-[#FDE047] to-[#F59E0B]",
      title: "A gold mark",
      desc: "By your app’s name on its page and every card, in place of the check mark, for as long as it’s featured.",
    },
    {
      icon: EnvelopeFilledIcon,
      bg: "bg-gradient-to-b from-[#4ADE80] to-[#16A34A]",
      title: "The newsletter",
      desc: "Your app in the Featured section of the next weekly email, right after the editor’s note, and in every issue while it’s featured.",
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
      <div className="mx-auto w-full max-w-[960px] px-5 pt-14 pb-20">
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

        {/* Home Page "Featured" Preview Mockup (3-Column Row) */}
        <div className="mt-12 rounded-[24px] border border-line bg-surface p-5 sm:p-6">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[18px] font-semibold tracking-[-0.02em] text-ink">Featured</p>
            <p className="text-[12px] text-muted">The home page, as it looks today</p>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
            {/* Card 1: Your spot */}
            <div className="overflow-hidden rounded-2xl border border-amber-400/30 bg-canvas">
              <div className="relative flex aspect-[16/10] items-center justify-center bg-gradient-to-br from-amber-400/20 via-amber-500/5 to-surface-2">
                <span className="absolute top-3 left-3 rounded-full bg-ink px-2.5 py-1 text-[11px] font-semibold text-canvas">
                  Your spot
                </span>
                <SubmitMascotIcon className="h-12 w-12" />
              </div>
              <div className="flex items-center gap-2.5 bg-surface p-3.5">
                <span className="flex h-8 w-8 shrink-0 items-end justify-center overflow-hidden rounded-lg border border-line bg-canvas pt-1">
                  <SubmitMascotIcon className="h-5 w-5" />
                </span>
                <div className="min-w-0">
                  <p className="flex items-center gap-1.5 text-[15px] font-semibold text-ink">
                    <span className="truncate">Your app</span>
                    <GoldMarkSvg />
                  </p>
                  <p className="truncate text-[13px] text-muted">
                    Your tagline, as on your listing.
                  </p>
                </div>
              </div>
            </div>

            {/* Cards 2 & 3: Live featured apps */}
            {previewApps.map((app) => {
              const shot =
                app.demo && !/\.mp4($|\?)/i.test(app.demo)
                  ? app.demo
                  : app.galleryImages?.[0];
              return (
                <div
                  key={app.slug}
                  className="overflow-hidden rounded-2xl border border-line bg-canvas"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden bg-gradient-to-br from-accent/15 via-surface-2 to-indigo-500/15">
                    {shot ? (
                      <OptimizedImage
                        src={shot}
                        alt={`${app.name} screenshot`}
                        fill
                        sizes="(max-width: 640px) 100vw, 33vw"
                        className="object-cover"
                      />
                    ) : (
                      <OptimizedImage
                        src={app.icon}
                        alt={app.name}
                        width={112}
                        height={112}
                        className="absolute inset-0 m-auto h-14 w-14 rounded-2xl object-cover"
                      />
                    )}
                  </div>
                  <div className="flex items-center gap-2.5 bg-surface p-3.5">
                    <OptimizedImage
                      src={app.icon}
                      alt={app.name}
                      width={32}
                      height={32}
                      className="h-8 w-8 shrink-0 rounded-lg border border-line object-cover"
                    />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[15px] font-semibold text-ink">
                        <span className="truncate">{app.name}</span>
                        <GoldMarkSvg />
                      </p>
                      <p className="truncate text-[13px] text-muted">{app.tagline}</p>
                    </div>
                  </div>
                </div>
              );
            })}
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

        {/* Free Launch Strip */}
        <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-[18px] border border-line bg-surface px-5 py-4">
          <p className="text-[14px] leading-snug text-muted">
            <span className="font-semibold text-ink">Free launch, $0.</span> Your app’s page, and
            a place among the new apps on the home page once it’s approved.
          </p>
          <Link
            href="/submit"
            data-ml-goal="signup_click"
            className="inline-flex shrink-0 items-center text-[14px] font-medium text-accent hover:underline"
          >
            Submit your app
            <ChevronRight className="ml-0.5 h-4 w-4" />
          </Link>
        </div>

        {/* What a launch package gets you */}
        <section className="mt-20">
          <h2 className="text-[28px] font-semibold tracking-[-0.03em] text-ink">
            What a launch package gets you
          </h2>

          <ul className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {benefits.map((item) => (
              <li key={item.title} className="rounded-[20px] border border-line bg-surface p-5">
                <span
                  className={`inline-flex h-10 w-10 items-center justify-center rounded-xl text-white shadow-xs ${item.bg}`}
                >
                  <item.icon className="h-5 w-5" />
                </span>
                <h3 className="mt-4 text-[16px] font-semibold tracking-[-0.01em] text-ink">
                  {item.title}
                </h3>
                <p className="mt-1 text-[14px] leading-relaxed text-muted">{item.desc}</p>
              </li>
            ))}
          </ul>

          {/* 2-Column Visual Preview Mockups */}
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {/* Left Mockup: Your app's page */}
            <div className="rounded-[22px] border border-line bg-surface p-6">
              <p className="text-[12px] font-medium text-muted">Your app’s page</p>
              <div className="mt-3 rounded-xl border border-line bg-canvas p-4">
                <div className="flex items-start gap-3.5">
                  <span className="flex h-14 w-14 shrink-0 items-end justify-center overflow-hidden rounded-2xl border border-line bg-surface pt-2">
                    <SubmitMascotIcon className="h-10 w-10" />
                  </span>
                  <div className="min-w-0">
                    <p className="flex items-center gap-1.5 text-[16px] font-semibold text-ink">
                      <span className="truncate">Your app</span>
                      <span title="Featured on PickMacApps" className="inline-flex shrink-0">
                        <GoldMarkSvg />
                      </span>
                    </p>
                    <p className="mt-0.5 truncate text-[13.5px] text-muted">
                      Your tagline, as on your listing.
                    </p>
                    <p className="mt-2 truncate text-[12px] text-faint">
                      You · Price · macOS version
                    </p>
                  </div>
                </div>
              </div>
              <p className="mt-4 text-[14px] leading-relaxed text-muted">
                The gold mark takes the place of the check mark, here and on every card, for as long
                as you’re featured. Nothing else about your listing changes.
              </p>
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
