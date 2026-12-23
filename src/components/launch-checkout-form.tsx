"use client";

import { useState } from "react";
import Link from "next/link";
import { Award } from "lucide-react";
import { LAUNCH_PLANS, type LaunchPlan } from "@/lib/dodo";
import type { FeaturedAvailability } from "@/lib/featured-slots";
import { applyPromoDiscountCents, type PromoOfferConfig } from "@/lib/promo-offer";
import { InlineAlert } from "@/components/inline-alert";

export interface LaunchableApp {
  id: string;
  name: string;
  slug: string;
  icon: string;
}

export function LaunchCheckoutForm({
  apps,
  initialPlan = "month",
  initialStartDate,
  priceCentsByPlan,
  pricingError,
  promoOffer = null,
  slotAvailability = null,
}: {
  apps: LaunchableApp[];
  initialPlan?: LaunchPlan;
  initialStartDate: string;
  priceCentsByPlan: Partial<Record<LaunchPlan, number>>;
  pricingError: string;
  promoOffer?: PromoOfferConfig | null;
  slotAvailability?: FeaturedAvailability | null;
}) {
  const [plan, setPlan] = useState<LaunchPlan>(initialPlan);
  const [appId, setAppId] = useState(apps[0]?.id ?? "");
  const [startDate, setStartDate] = useState(initialStartDate);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const formatPrice = (priceCents: number | undefined) =>
    typeof priceCents === "number"
      ? new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" }).format(
          priceCents / 100,
        )
      : "Unavailable";

  const handleCheckout = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!appId) return;
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ appId, plan, startDate }),
      });
      const json = (await res.json()) as { checkoutUrl?: string; error?: string };
      if (!res.ok || !json.checkoutUrl) {
        setError(json.error || "Could not start checkout.");
        setLoading(false);
        return;
      }
      window.location.href = json.checkoutUrl;
    } catch {
      setError("Network error while starting checkout.");
      setLoading(false);
    }
  };

  if (apps.length === 0) {
    return (
      <div className="rounded-3xl border border-line bg-surface p-8 text-center">
        <Award className="mx-auto h-10 w-10 text-amber-500" />
        <h2 className="mt-4 text-[18px] font-bold text-ink">No apps on your account yet</h2>
        <p className="mt-1.5 text-[14px] text-muted">
          Submit your Mac app and choose Featured on the final step — it goes live with the Golden badge right after payment.
        </p>
        <Link
          href="/submit?tier=featured"
          data-ml-goal="signup_click"
          className="mt-5 inline-flex rounded-full bg-accent px-5 py-2.5 text-[13.5px] font-semibold text-white hover:bg-accent-hover"
        >
          Submit your app &amp; Feature it
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleCheckout} className="space-y-6 rounded-3xl border border-line bg-surface p-6 sm:p-7">
      {/* Live 3-Slot Featured Availability Queue */}
      {slotAvailability && (
        <div className="rounded-2xl border border-line bg-surface-2/60 p-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[13px] font-semibold text-ink">
              Featured slots (max 3 active at once)
            </p>
            <span
              className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                slotAvailability.openNowCount > 0
                  ? "bg-emerald-500/15 text-emerald-500"
                  : "bg-amber-500/15 text-amber-500"
              }`}
            >
              {slotAvailability.openNowCount > 0
                ? `${slotAvailability.openNowCount} of 3 open now`
                : `Full · Next slot ${slotAvailability.nextAvailableLabel}`}
            </span>
          </div>
          <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-3">
            {slotAvailability.slots.map((slot, idx) => {
              const selected = startDate === slot.nextOpenDate;
              return (
                <button
                  key={`${slot.slotNumber}-${slot.nextOpenDate}`}
                  type="button"
                  onClick={() => setStartDate(slot.nextOpenDate)}
                  className={`flex flex-col items-start rounded-xl border px-3 py-2 text-left transition cursor-pointer ${
                    selected
                      ? "border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/40"
                      : "border-line bg-surface hover:border-line-2"
                  }`}
                >
                  <span className="text-[11px] font-medium text-muted">
                    Slot #{idx + 1}
                  </span>
                  <span className="mt-0.5 text-[12.5px] font-semibold text-ink">
                    {slot.isOpenNow ? "Available today" : `Opens ${slot.nextOpenLabel}`}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Package Picker */}
      <div>
        <label className="block text-[13.5px] font-semibold text-ink">Package</label>
        <div className="mt-2 grid grid-cols-1 gap-2.5">
          {(Object.entries(LAUNCH_PLANS) as Array<[LaunchPlan, (typeof LAUNCH_PLANS)[LaunchPlan]]>).map(
            ([key, info]) => {
              const rawCents = priceCentsByPlan[key];
              const discounted =
                typeof rawCents === "number" ? applyPromoDiscountCents(rawCents, promoOffer) : null;
              const finalCents = discounted ? discounted.finalCents : rawCents;
              const hasDiscount = Boolean(discounted && discounted.discountPercent > 0);
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => setPlan(key)}
                  data-ml-goal="pricing_cta"
                  data-ml-goal-plan={key}
                  className={`rounded-2xl border p-3.5 text-left transition cursor-pointer ${
                    plan === key
                      ? "border-accent bg-accent/10 ring-1 ring-accent/30"
                      : "border-line bg-canvas hover:border-line-2"
                  }`}
                >
                  <p className="text-[13px] font-semibold text-ink">{info.label}</p>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <p className="text-[20px] font-bold text-ink">
                      {formatPrice(finalCents)}
                    </p>
                    {hasDiscount && typeof rawCents === "number" && (
                      <span className="text-[12px] text-muted line-through">
                        {formatPrice(rawCents)}
                      </span>
                    )}
                  </div>
                  <p className="text-[11.5px] text-muted">{info.days} days</p>
                </button>
              );
            },
          )}
        </div>
        {promoOffer?.enabled && promoOffer.couponCode && (
          <p className="mt-2 text-[12px] font-medium text-accent">
            Offer applied: {promoOffer.discountText || `${promoOffer.discountPercent ?? 0}% off`} ({promoOffer.couponCode} auto-applied at Dodo checkout)
          </p>
        )}
      </div>

      {/* App Picker */}
      <div>
        <label htmlFor="launch-app" className="block text-[13.5px] font-semibold text-ink">
          Choose your app
        </label>
        <select
          id="launch-app"
          value={appId}
          onChange={(e) => setAppId(e.target.value)}
          className="mt-1.5 h-11 w-full rounded-xl bg-surface-2 px-3.5 text-[14px] text-ink outline-none"
        >
          {apps.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </div>

      {/* Start Date */}
      <div>
        <label htmlFor="launch-date" className="block text-[13.5px] font-semibold text-ink">
          Start date
        </label>
        <input
          id="launch-date"
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="mt-1.5 h-11 w-full rounded-xl bg-surface-2 px-3.5 text-[14px] text-ink outline-none"
        />
      </div>

      {error && <InlineAlert variant="error">{error}</InlineAlert>}
      {pricingError && (
        <InlineAlert variant="error">
          Plan prices could not be verified. Checkout is disabled until they can be loaded.
        </InlineAlert>
      )}

      <button
        type="submit"
        disabled={loading || Boolean(pricingError) || priceCentsByPlan[plan] === undefined}
        data-ml-goal="checkout_click"
        data-ml-goal-plan={plan}
        className="flex h-12 w-full items-center justify-center rounded-full bg-accent text-[15px] font-semibold text-white transition hover:bg-accent-hover disabled:opacity-50 cursor-pointer"
      >
        {loading
          ? "Redirecting to checkout…"
          : `Continue to checkout · ${formatPrice(priceCentsByPlan[plan])}`}
      </button>
    </form>
  );
}
