import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Award } from "lucide-react";
import { getLaunchPlanPrices, LAUNCH_PLANS, type LaunchPlan } from "@/lib/dodo";
import { InlineAlert } from "@/components/inline-alert";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Launching is free. A launch package puts your app first on the home page and every list it’s in, with a gold mark by its name.",
  alternates: { canonical: "/pricing" },
};

async function LaunchPricingCards() {
  const prices: Partial<Record<LaunchPlan, number>> = {};
  let priceError = "";
  try {
    const currentPrices = await getLaunchPlanPrices();
    for (const price of currentPrices) {
      prices[price.plan] = price.priceCents;
    }
  } catch {
    priceError = "Live launch prices are temporarily unavailable.";
  }

  const tiers: Array<{
    plan: LaunchPlan;
    cta: string;
    href: string;
    highlight: boolean;
    analyticsPlan: string;
  }> = [
    { plan: "week", cta: "Book a week", href: "/launch?plan=week", highlight: false, analyticsPlan: "week" },
    { plan: "month", cta: "Book a month", href: "/launch?plan=month", highlight: false, analyticsPlan: "month" },
    {
      plan: "three-months",
      cta: "Book 3 months",
      href: "/launch?plan=three-months",
      highlight: true,
      analyticsPlan: "three_months",
    },
  ];

  const formatPrice = (priceCents: number) =>
    new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(priceCents / 100);

  return (
    <>
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {tiers.map((tier) => {
          const priceCents = prices[tier.plan];
          return (
            <div
              key={tier.plan}
              className={`relative flex flex-col justify-between rounded-2xl border p-5 ${
                tier.highlight
                  ? "border-accent bg-surface ring-1 ring-accent/30"
                  : "border-line bg-surface"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <h2 className="text-[16px] font-bold text-ink">{LAUNCH_PLANS[tier.plan].label}</h2>
                  {tier.highlight && (
                    <span className="rounded-full bg-accent/15 px-2.5 py-0.5 text-[11px] font-semibold text-accent">
                      Best value
                    </span>
                  )}
                </div>
                <p className="mt-2 text-[32px] font-bold tracking-tight text-ink">
                  {priceCents === undefined ? "Unavailable" : formatPrice(priceCents)}
                </p>
                <p className="mt-1.5 text-[13.5px] text-muted">
                  Featured for {LAUNCH_PLANS[tier.plan].days} days.
                </p>
              </div>
              {priceCents !== undefined ? (
                <Link
                  href={tier.href}
                  data-ml-goal="pricing_cta"
                  data-ml-goal-plan={tier.analyticsPlan}
                  className={`mt-6 inline-flex h-10 items-center justify-center rounded-full text-[13.5px] font-semibold transition ${
                    tier.highlight
                      ? "bg-accent text-white hover:bg-accent-hover"
                      : "border border-line bg-canvas text-ink hover:bg-surface-2"
                  }`}
                >
                  {tier.cta}
                </Link>
              ) : (
                <span aria-disabled="true" className="mt-6 inline-flex h-10 items-center justify-center rounded-full border border-line text-[13.5px] font-semibold text-muted">
                  Price unavailable
                </span>
              )}
            </div>
          );
        })}
      </div>
      {priceError && (
        <InlineAlert variant="error" className="mt-4">
          {priceError}
        </InlineAlert>
      )}
    </>
  );
}

export default function PricingPage() {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-12 pb-20 sm:px-6 lg:px-8">
      {/* Hero */}
      <div className="max-w-2xl">
        <h1 className="text-[34px] font-bold tracking-[-0.03em] text-ink sm:text-[42px]">
          Launch your Mac app on PickMacApps.
        </h1>
        <p className="mt-3 text-[16px] leading-relaxed text-muted">
          Launching is free. A launch package puts your app first on the home page, its categories and every list it’s in, with a gold mark by its name, and in the weekly newsletter.
        </p>
      </div>

      {/* Featured Preview Mockup */}
      <div className="mt-8 rounded-3xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex items-center justify-between text-[12px] text-muted">
          <span className="font-semibold text-ink">Featured</span>
          <span>The home page, as it looks today</span>
        </div>
        <div className="mt-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/20 text-amber-500">
                <Award className="h-5 w-5" />
              </div>
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="text-[14.5px] font-semibold text-ink">Your app</span>
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-amber-500 text-[10px] font-bold text-white">
                    ★
                  </span>
                </div>
                <p className="text-[12.5px] text-muted">
                  Your tagline, as on your listing.
                </p>
              </div>
            </div>
            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
              Your spot
            </span>
          </div>
        </div>
      </div>

      <Suspense fallback={<div className="mt-8 h-56 animate-pulse rounded-3xl bg-surface" />}>
        <LaunchPricingCards />
      </Suspense>

      <p className="mt-3 text-[12.5px] text-muted">
        Prices in US dollars, with tax included where it applies. One payment, nothing renews.
      </p>

      {/* Free Launch Callout */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-5">
        <div>
          <p className="text-[15px] font-bold text-ink">Free launch, $0.</p>
          <p className="mt-0.5 text-[13.5px] text-muted">
            Your app’s page, and a place among the new apps on the home page once it’s approved.
          </p>
        </div>
        <Link
          href="/submit"
          data-ml-goal="signup_click"
          className="rounded-full bg-ink px-5 py-2 text-[13.5px] font-semibold text-canvas transition hover:opacity-90"
        >
          Submit your app
        </Link>
      </div>

      {/* What a launch package gets you */}
      <section className="mt-14 border-t border-line pt-10">
        <h2 className="text-[22px] font-bold tracking-tight text-ink">
          What a launch package gets you
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            {
              title: "The home page",
              desc: "A large card with your screenshot in the Featured row, the first thing under the heading, and your icon in the row above it.",
            },
            {
              title: "First in every list",
              desc: "Your app leads its categories, alternatives, and open-source lists, above verified apps.",
            },
            {
              title: "A gold mark",
              desc: "By your app’s name on its page and every card, in place of the check mark, for as long as it’s featured.",
            },
            {
              title: "The newsletter",
              desc: "Your app in the Featured section of the next weekly email, right after the editor’s note, and in every issue while it’s featured.",
            },
          ].map((item) => (
            <div key={item.title} className="rounded-2xl border border-line bg-surface p-5">
              <h3 className="text-[15.5px] font-semibold text-ink">{item.title}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mt-12 border-t border-line pt-10">
        <h2 className="text-[22px] font-bold tracking-tight text-ink">How it works</h2>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            {
              step: "1",
              title: "Pick your app and day",
              desc: "Sign in, choose one of your live apps, the package and the day to start.",
            },
            {
              step: "2",
              title: "Pay",
              desc: "One-time payment via Dodo Payments. Nothing renews automatically.",
            },
            {
              step: "3",
              title: "You launch",
              desc: "Your app is featured from the day you picked, for the time you paid for.",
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

      {/* FAQ */}
      <section className="mt-12 border-t border-line pt-10">
        <h2 className="text-[22px] font-bold tracking-tight text-ink">Good to know</h2>
        <div className="mt-5 space-y-4">
          {[
            {
              q: "The free launch stays free",
              a: "Every approved Mac app gets a dedicated page, category placement, and search visibility at $0.",
            },
            {
              q: "Your app needs to be on PickMacApps",
              a: "Submit your app first (for free) so it can be reviewed and linked to your account.",
            },
            {
              q: "When does it start?",
              a: "Immediately upon payment confirmation or on your chosen launch date.",
            },
          ].map((faq) => (
            <div key={faq.q} className="rounded-2xl border border-line bg-surface p-5">
              <h3 className="text-[14.5px] font-semibold text-ink">{faq.q}</h3>
              <p className="mt-1 text-[13.5px] text-muted">{faq.a}</p>
            </div>
          ))}
        </div>
      </section>
    </main>
  );
}
