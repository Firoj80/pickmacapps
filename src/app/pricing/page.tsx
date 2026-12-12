import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Award,
  BadgeCheck,
  CalendarClock,
  CalendarDays,
  CalendarRange,
  CreditCard,
  Gem,
  Gift,
  LayoutGrid,
  ListOrdered,
  Mail,
  MousePointerClick,
  Rocket,
  Sparkles,
  Upload,
} from "lucide-react";
import { getLaunchPlanPrices, LAUNCH_PLANS, type LaunchPlan } from "@/lib/dodo";
import { getHomepageData } from "@/lib/catalog";
import { InlineAlert } from "@/components/inline-alert";
import { OptimizedImage } from "@/components/optimized-image";
import { SubmitMascotIcon } from "@/components/submit-mascot-icon";

export const metadata: Metadata = {
  title: "Pricing",
  description:
    "Launching is free. A launch package puts your app first on the home page and every list it’s in, with a gold mark by its name.",
  alternates: { canonical: "/pricing" },
};

const PLAN_ICONS: Record<LaunchPlan, typeof CalendarDays> = {
  week: CalendarDays,
  month: CalendarRange,
  "three-months": Gem,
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

  const tierNote = (plan: LaunchPlan, priceCents: number | undefined) => {
    const days = LAUNCH_PLANS[plan].days;
    if (plan === "week") return "Featured for 7 days, from the day you pick.";
    if (priceCents === undefined) return `Featured for ${days} days.`;
    const perWeek = Math.round(priceCents / 100 / (days / 7));
    return `Featured for ${days} days. About $${perWeek} a week.`;
  };

  return (
    <>
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
        {tiers.map((tier) => {
          const priceCents = prices[tier.plan];
          const PlanIcon = PLAN_ICONS[tier.plan];
          return (
            <div
              key={tier.plan}
              className={`relative flex flex-col justify-between rounded-3xl border p-6 ${
                tier.highlight
                  ? "border-accent bg-surface shadow-lg shadow-accent/10 ring-1 ring-accent/40 sm:-translate-y-1.5"
                  : "border-line bg-surface"
              }`}
            >
              <div>
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl ${
                      tier.highlight
                        ? "bg-amber-500/15 text-amber-500"
                        : "bg-accent/10 text-accent"
                    }`}
                  >
                    <PlanIcon className="h-5 w-5" />
                  </span>
                  {tier.highlight && (
                    <span className="inline-flex items-center gap-1.5 rounded-full bg-accent px-2.5 py-1 text-[11px] font-bold text-white">
                      <SubmitMascotIcon className="h-3.5 w-3.5 shrink-0" />
                      Best value
                    </span>
                  )}
                </div>
                <h2 className="mt-4 text-[16px] font-bold text-ink">{LAUNCH_PLANS[tier.plan].label}</h2>
                <p className="mt-2 text-[34px] font-extrabold tracking-tight text-ink">
                  {priceCents === undefined ? "Unavailable" : formatPrice(priceCents)}
                </p>
                <p className="mt-1.5 text-[13.5px] text-muted">{tierNote(tier.plan, priceCents)}</p>
              </div>
              {priceCents !== undefined ? (
                <Link
                  href={tier.href}
                  data-ml-goal="pricing_cta"
                  data-ml-goal-plan={tier.analyticsPlan}
                  className={`mt-6 inline-flex h-11 items-center justify-center gap-1.5 rounded-full text-[13.5px] font-semibold transition ${
                    tier.highlight
                      ? "bg-accent text-white hover:bg-accent-hover"
                      : "border border-line bg-canvas text-ink hover:bg-surface-2"
                  }`}
                >
                  {tier.cta}
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <span aria-disabled="true" className="mt-6 inline-flex h-11 items-center justify-center rounded-full border border-line text-[13.5px] font-semibold text-muted">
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

export default async function PricingPage() {
  const data = await getHomepageData();
  const previewApps = data.featuredApps.slice(0, 2);

  const benefits = [
    {
      icon: LayoutGrid,
      title: "The home page",
      desc: "A large card with your screenshot in the Featured row, the first thing under the heading, and your icon in the row above it.",
    },
    {
      icon: ListOrdered,
      title: "First in every list",
      desc: "Your app leads its categories, alternatives, and open-source lists, above verified apps.",
    },
    {
      icon: Award,
      title: "A gold mark",
      desc: "By your app’s name on its page and every card, in place of the check mark, for as long as it’s featured.",
    },
    {
      icon: Mail,
      title: "The newsletter",
      desc: "Your app in the Featured section of the next weekly email, right after the editor’s note, and in every issue while it’s featured.",
    },
  ];

  const steps = [
    {
      icon: MousePointerClick,
      step: "1",
      title: "Pick your app and day",
      desc: "Sign in, choose one of your live apps, the package and the day to start.",
    },
    {
      icon: CreditCard,
      step: "2",
      title: "Pay",
      desc: "One-time payment via Dodo Payments. Nothing renews automatically.",
    },
    {
      icon: Rocket,
      step: "3",
      title: "You launch",
      desc: "Your app is featured from the day you picked, for the time you paid for.",
    },
  ];

  const faqs = [
    {
      icon: Sparkles,
      q: "The free launch stays free",
      a: "Every approved Mac app gets a dedicated page, category placement, and search visibility at $0.",
    },
    {
      icon: Upload,
      q: "Your app needs to be on PickMacApps",
      a: "Submit your app first (for free) so it can be reviewed and linked to your account.",
    },
    {
      icon: CalendarClock,
      q: "When does it start?",
      a: "Immediately upon payment confirmation or on your chosen launch date.",
    },
  ];

  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-12 pb-20 sm:px-6 lg:px-8">
      {/* Hero */}
      <div className="flex items-start justify-between gap-6">
        <div className="max-w-2xl">
          <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[12px] font-semibold text-muted">
            <SubmitMascotIcon className="h-4 w-4 shrink-0" />
            Featured Launch
            <span className="h-1.5 w-1.5 rounded-full bg-amber-400" aria-hidden="true" />
            <span>Free to list</span>
          </span>
          <h1 className="mt-4 text-[34px] font-bold tracking-[-0.03em] text-ink sm:text-[42px]">
            Launch your Mac app on PickMacApps.
          </h1>
          <p className="mt-3 text-[16px] leading-relaxed text-muted">
            Launching is free. A launch package puts your app first on the home page, its categories and every list it’s in, with a gold mark by its name, and in the weekly newsletter.
          </p>
        </div>
        <div className="relative hidden shrink-0 sm:block" aria-hidden="true">
          <div className="flex h-32 w-32 items-end justify-center rounded-3xl border border-amber-500/30 bg-gradient-to-b from-amber-500/15 to-transparent pt-4 lg:h-36 lg:w-36">
            <SubmitMascotIcon className="h-24 w-24 -rotate-6 lg:h-28 lg:w-28" />
          </div>
          <span className="absolute -top-2 -left-2 text-lg text-amber-400">★</span>
          <span className="absolute -right-2 bottom-6 text-sm text-amber-400">★</span>
        </div>
      </div>

      {/* Featured Preview Mockup */}
      <div className="mt-8 rounded-3xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex items-center justify-between text-[12px] text-muted">
          <span className="inline-flex items-center gap-1.5 font-semibold text-ink">
            <Award className="h-4 w-4 text-amber-500" />
            Featured
          </span>
          <span>The home page, as it looks today</span>
        </div>

        <div className="mt-4 rounded-2xl border border-amber-500/30 bg-amber-500/5 p-4">
          <div className="flex items-center justify-between gap-2">
            <div className="flex items-center gap-3">
              <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-amber-500/20">
                <SubmitMascotIcon className="h-7 w-7" />
              </span>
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

        {previewApps.length > 0 && (
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            {previewApps.map((app) => {
              const shot =
                app.demo && !/\.mp4($|\?)/i.test(app.demo)
                  ? app.demo
                  : app.galleryImages?.[0];
              return (
                <div key={app.slug} className="overflow-hidden rounded-2xl border border-line">
                  <div className="relative h-28 w-full overflow-hidden bg-gradient-to-br from-accent/15 via-surface-2 to-indigo-500/15">
                    {shot ? (
                      <OptimizedImage
                        src={shot}
                        alt={`${app.name} screenshot`}
                        fill
                        sizes="(max-width: 640px) 100vw, 50vw"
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
                  <div className="flex items-center gap-2.5 bg-surface p-3">
                    <OptimizedImage
                      src={app.icon}
                      alt={app.name}
                      width={32}
                      height={32}
                      className="h-8 w-8 shrink-0 rounded-lg border border-line object-cover"
                    />
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 truncate text-[13px] font-semibold text-ink">
                        {app.name}
                        <span className="inline-flex h-3.5 w-3.5 shrink-0 items-center justify-center rounded-full bg-amber-500 text-[8px] font-bold text-white">
                          ★
                        </span>
                      </p>
                      <p className="truncate text-[11.5px] text-muted">{app.tagline}</p>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <Suspense fallback={<div className="mt-8 h-56 animate-pulse rounded-3xl bg-surface" />}>
        <LaunchPricingCards />
      </Suspense>

      <p className="mt-3 text-[12.5px] text-muted">
        Prices in US dollars, with tax included where it applies. One payment, nothing renews.
      </p>

      {/* Free Launch Callout */}
      <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-line bg-surface p-5 sm:p-6">
        <div className="flex items-center gap-4">
          <span className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-accent/10 text-accent sm:inline-flex">
            <Gift className="h-6 w-6" />
          </span>
          <div>
            <p className="flex items-center gap-2 text-[15px] font-bold text-ink">
              Free launch, $0.
              <SubmitMascotIcon className="h-5 w-5 shrink-0" />
            </p>
            <p className="mt-0.5 text-[13.5px] text-muted">
              Your app’s page, and a place among the new apps on the home page once it’s approved.
            </p>
          </div>
        </div>
        <Link
          href="/submit"
          data-ml-goal="signup_click"
          className="inline-flex items-center gap-1.5 rounded-full bg-ink px-5 py-2.5 text-[13.5px] font-semibold text-canvas transition hover:opacity-90"
        >
          Submit your app
          <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* What a launch package gets you */}
      <section className="mt-14 border-t border-line pt-10">
        <h2 className="text-[22px] font-bold tracking-tight text-ink">
          What a launch package gets you
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {benefits.map((item) => (
            <div key={item.title} className="rounded-3xl border border-line bg-surface p-5 sm:p-6">
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-amber-500/15 text-amber-500">
                <item.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-3.5 text-[15.5px] font-semibold text-ink">{item.title}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mt-12 border-t border-line pt-10">
        <h2 className="text-[22px] font-bold tracking-tight text-ink">How it works</h2>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {steps.map((s) => (
            <div key={s.step} className="relative rounded-3xl border border-line bg-surface p-5 sm:p-6">
              <span className="absolute top-5 right-5 text-[26px] font-extrabold text-faint/50">
                {s.step}
              </span>
              <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <s.icon className="h-5 w-5" />
              </span>
              <h3 className="mt-3.5 text-[14.5px] font-semibold text-ink">{s.title}</h3>
              <p className="mt-1 text-[13px] leading-relaxed text-muted">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* FAQ */}
      <section className="mt-12 border-t border-line pt-10">
        <h2 className="text-[22px] font-bold tracking-tight text-ink">Good to know</h2>
        <div className="mt-5 space-y-4">
          {faqs.map((faq) => (
            <div key={faq.q} className="flex items-start gap-4 rounded-3xl border border-line bg-surface p-5 sm:p-6">
              <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent/10 text-accent">
                <faq.icon className="h-5 w-5" />
              </span>
              <div>
                <h3 className="text-[14.5px] font-semibold text-ink">{faq.q}</h3>
                <p className="mt-1 text-[13.5px] leading-relaxed text-muted">{faq.a}</p>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Questions first */}
      <section className="mt-12 rounded-3xl border border-line bg-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-5">
          <div className="flex items-center gap-4">
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-amber-500/15">
              <SubmitMascotIcon className="h-9 w-9" />
            </span>
            <div>
              <h2 className="text-[18px] font-bold tracking-tight text-ink">Questions first?</h2>
              <p className="mt-1 max-w-md text-[13.5px] leading-relaxed text-muted">
                Not sure which package or dates, or whether your app fits? Message us on X — a person reads every message.
              </p>
            </div>
          </div>
          <a
            href="https://x.com/hiii_firoj"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-5 py-2.5 text-[13.5px] font-semibold text-ink transition hover:bg-surface-2"
          >
            <Mail className="h-4 w-4" />
            Message us
            <ArrowRight className="h-4 w-4" />
          </a>
        </div>
        <p className="mt-5 flex items-center gap-1.5 text-[12px] text-faint">
          <BadgeCheck className="h-3.5 w-3.5 text-accent" />
          Paid launches never change editorial inclusion — see{" "}
          <Link href="/how-we-pick" className="font-medium text-ink underline underline-offset-2">
            how we pick
          </Link>
          .
        </p>
      </section>
    </main>
  );
}
