import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { LaunchCheckoutForm, type LaunchableApp } from "@/components/launch-checkout-form";
import { getLaunchPlanPrices, LAUNCH_PLANS, type LaunchPlan } from "@/lib/dodo";
import { getFeaturedSlotAvailability } from "@/lib/featured-slots";
import { getPromoOffer } from "@/lib/site-metrics";

export const metadata: Metadata = {
  title: "Book a Launch",
  description: "Feature your Mac app on PickMacApps.",
  robots: { index: false, follow: false },
};

async function LaunchContent({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  const params = await searchParams;
  const rawPlan = typeof params.plan === "string" ? params.plan : "month";
  const initialPlan = (rawPlan in LAUNCH_PLANS ? rawPlan : "month") as LaunchPlan;

  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login?next=%2Flaunch");

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/launch?plan=${initialPlan}`)}`);
  }

  const [{ data: userApps }, { data: pendingSubs }] = await Promise.all([
    supabase
      .from("apps")
      .select("id, name, slug, icon")
      .eq("user_id", user.id)
      .eq("status", "published")
      .order("created_at", { ascending: false }),
    supabase
      .from("submissions")
      .select("id, app_name, icon, status")
      .eq("user_id", user.id)
      .in("status", ["pending", "scheduled", "draft"])
      .order("created_at", { ascending: false }),
  ]);

  const publishedIds = new Set((userApps ?? []).map((a) => String(a.id)));
  const apps: LaunchableApp[] = [
    ...(userApps ?? []).map((a) => ({
      id: String(a.id),
      name: String(a.name),
      slug: String(a.slug),
      icon: String(a.icon || ""),
    })),
    ...(pendingSubs ?? [])
      .filter((s) => !publishedIds.has(String(s.id)))
      .map((s) => {
        const st = String(s.status || "pending");
        const label =
          st === "scheduled"
            ? "Scheduled"
            : st === "draft"
              ? "Draft"
              : "Pending";
        return {
          id: String(s.id),
          name: `${String(s.app_name || "Untitled Mac App")} (${label} — auto-approves on payment)`,
          slug: String(s.id),
          icon: String(s.icon || ""),
        };
      }),
  ];

  const priceCentsByPlan: Partial<Record<LaunchPlan, number>> = {};
  let pricingError = "";
  const [pricesResult, promoOffer, weekSlots, monthSlots] = await Promise.all([
    getLaunchPlanPrices().catch((error) => {
      pricingError =
        error instanceof Error ? error.message : "Unable to load current plan prices.";
      return [];
    }),
    getPromoOffer(),
    getFeaturedSlotAvailability(supabase, undefined, "week").catch(() => null),
    getFeaturedSlotAvailability(supabase, undefined, "month").catch(() => null),
  ]);
  for (const price of pricesResult) {
    priceCentsByPlan[price.plan] = price.priceCents;
  }

  const slotAvailability = initialPlan === "week" ? weekSlots : monthSlots;

  return (
    <LaunchCheckoutForm
      apps={apps}
      initialPlan={initialPlan}
      initialStartDate={slotAvailability?.nextAvailableDate ?? new Date().toISOString().slice(0, 10)}
      priceCentsByPlan={priceCentsByPlan}
      pricingError={pricingError}
      promoOffer={promoOffer}
      slotAvailability={slotAvailability}
      slotAvailabilityByPlan={{ week: weekSlots, month: monthSlots }}
    />
  );
}

export default function LaunchPage({
  searchParams,
}: {
  searchParams: Promise<{ plan?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-12 pb-20 sm:px-6 lg:px-8">
      <div className="mx-auto w-full max-w-[660px]">
        <div className="flex items-center gap-3">
          <span
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-[13px] bg-gradient-to-b from-[#FFE042] to-[#FFAE00] text-white shadow-md shadow-amber-500/25"
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" fill="none" className="h-5.5 w-5.5">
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
          <div>
            <h1 className="text-[28px] font-bold leading-tight tracking-[-0.03em] text-ink sm:text-[32px]">
              Book your launch
            </h1>
            <p className="text-[14px] text-muted">
              Choose an app, pick an open slot, and go live with the Golden badge (UTC).
            </p>
          </div>
        </div>
        <div className="mt-7">
          <Suspense fallback={<div className="h-72 animate-pulse rounded-3xl bg-surface" />}>
            <LaunchContent searchParams={searchParams} />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
