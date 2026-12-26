"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, Calendar, Check, Tag } from "lucide-react";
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

function GoldenBadgeSeal({ className = "h-5 w-5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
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
  );
}

export function LaunchCheckoutForm({
  apps,
  initialPlan = "month",
  initialStartDate,
  priceCentsByPlan,
  pricingError,
  promoOffer = null,
  slotAvailability: fallbackSlots = null,
  slotAvailabilityByPlan = null,
}: {
  apps: LaunchableApp[];
  initialPlan?: LaunchPlan;
  initialStartDate: string;
  priceCentsByPlan: Partial<Record<LaunchPlan, number>>;
  pricingError: string;
  promoOffer?: PromoOfferConfig | null;
  slotAvailability?: FeaturedAvailability | null;
  slotAvailabilityByPlan?: Partial<Record<LaunchPlan, FeaturedAvailability | null>> | null;
}) {
  const [plan, setPlan] = useState<LaunchPlan>(initialPlan);
  const slotAvailability = slotAvailabilityByPlan?.[plan] ?? fallbackSlots;
  const [appId, setAppId] = useState(apps[0]?.id ?? "");
  const [startDate, setStartDate] = useState(initialStartDate);
  const [selectedSlotIdx, setSelectedSlotIdx] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const rawPriceCents = priceCentsByPlan[plan];
  const discounted =
    typeof rawPriceCents === "number"
      ? applyPromoDiscountCents(rawPriceCents, promoOffer)
      : null;
  const finalPriceCents = discounted ? discounted.finalCents : rawPriceCents;
  const hasDiscount = Boolean(discounted && discounted.discountPercent > 0);

  const formatPrice = (priceCents: number | undefined) =>
    typeof priceCents === "number"
      ? new Intl.NumberFormat("en-US", {
          style: "currency",
          currency: "USD",
          maximumFractionDigits: priceCents % 100 === 0 ? 0 : 2,
        }).format(priceCents / 100)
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
      <div className="rounded-[24px] border border-line bg-surface p-2">
        <div className="rounded-[18px] border border-line bg-surface-2/60 p-8 text-center">
          <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-[14px] bg-gradient-to-b from-[#FFE042] to-[#FFAE00] shadow-md shadow-amber-500/25">
            <GoldenBadgeSeal className="h-6 w-6" />
          </span>
          <h2 className="mt-4 text-[18px] font-bold text-ink">No apps on your account yet</h2>
          <p className="mx-auto mt-1.5 max-w-sm text-[13.5px] leading-relaxed text-muted">
            Submit your Mac app and choose Featured on the final step — it goes live with the Golden badge right after payment.
          </p>
          <Link
            href="/submit?tier=featured"
            data-ml-goal="signup_click"
            className="tactile-pill mt-5 inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-2.5 text-[13.5px] font-semibold text-white hover:brightness-110"
          >
            <span>Submit your app &amp; Feature it</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>
    );
  }

  const planInfo = LAUNCH_PLANS[plan];

  return (
    <form
      onSubmit={handleCheckout}
      className="rounded-[24px] border border-line bg-surface p-2"
    >
      <div className="space-y-5 rounded-[18px] border border-line bg-surface-2/50 p-5 sm:p-6">
        {/* 0. Plan Switcher: Weekly (Homepage Sidebar) vs Monthly (Hero + /apps + App & Blog Pages) */}
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          {(["week", "month"] as LaunchPlan[]).map((option) => {
            const info = LAUNCH_PLANS[option];
            const active = plan === option;
            const rawOpt = priceCentsByPlan[option];
            const optFinal =
              typeof rawOpt === "number"
                ? applyPromoDiscountCents(rawOpt, promoOffer).finalCents
                : undefined;
            return (
              <button
                key={option}
                type="button"
                onClick={() => {
                  setPlan(option);
                  const nextDate = slotAvailabilityByPlan?.[option]?.nextAvailableDate;
                  if (nextDate) {
                    setStartDate(nextDate);
                    setSelectedSlotIdx(0);
                  }
                }}
                className={`flex flex-col items-start rounded-xl border px-3.5 py-3 text-left transition cursor-pointer ${
                  active
                    ? "border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/40"
                    : "border-line bg-surface hover:border-line-2"
                }`}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span className="text-[13.5px] font-semibold text-ink">{info.label}</span>
                  <span className="text-[13px] font-bold tabular-nums text-amber-500">
                    {formatPrice(optFinal)}
                  </span>
                </div>
                <span className="mt-0.5 text-[11.5px] text-muted">
                  {option === "week"
                    ? "7 days · Everywhere together (3 slots)"
                    : "30 days · Everywhere together (3 slots)"}
                </span>
              </button>
            );
          })}
        </div>

        {/* 1. Live 3-Slot Featured Availability Queue */}
        {slotAvailability && (
          <div>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label className="text-[13px] font-semibold text-ink">
                Featured slots <span className="font-normal text-muted">(max 3 at once · UTC)</span>
              </label>
              <span
                className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  slotAvailability.openNowCount > 0
                    ? "bg-emerald-500/15 text-emerald-500"
                    : "bg-amber-500/15 text-amber-500"
                }`}
              >
                {slotAvailability.openNowCount > 0
                  ? `${slotAvailability.openNowCount} of 3 open now`
                  : `Full · Next opens ${slotAvailability.nextAvailableLabel}`}
              </span>
            </div>
            <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-3">
              {slotAvailability.slots.map((slot, idx) => {
                const isSelected = selectedSlotIdx === idx;
                return (
                  <button
                    key={`${slot.slotNumber}-${idx}`}
                    type="button"
                    onClick={() => {
                      setSelectedSlotIdx(idx);
                      setStartDate(slot.nextOpenDate);
                    }}
                    className={`flex flex-col items-start rounded-xl border px-3.5 py-2.5 text-left transition cursor-pointer ${
                      isSelected
                        ? "border-amber-500 bg-amber-500/10 ring-1 ring-amber-500/40"
                        : "border-line bg-surface hover:border-line-2"
                    }`}
                  >
                    <div className="flex w-full items-center justify-between gap-1">
                      <span className="text-[11px] font-medium text-muted">
                        Slot #{idx + 1}
                      </span>
                      {isSelected && (
                        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" aria-hidden="true" />
                      )}
                    </div>
                    <span className="mt-0.5 text-[12.5px] font-semibold text-ink">
                      {slot.isOpenNow ? "Available today" : `Opens ${slot.nextOpenLabel}`}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {/* 2. Monthly Featured Plan Summary Card */}
        <div className="rounded-2xl border border-amber-500/35 bg-gradient-to-br from-amber-500/[0.08] via-surface to-surface p-4 sm:p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-gradient-to-b from-[#FFE042] to-[#FFAE00] shadow-sm shadow-amber-500/25">
                <GoldenBadgeSeal className="h-5 w-5" />
              </span>
              <div>
                <p className="text-[15px] font-semibold text-ink">{planInfo.label}</p>
                <p className="text-[12px] text-muted">{planInfo.days} days · One-time payment</p>
              </div>
            </div>
            <div className="text-right">
              <div className="flex items-baseline justify-end gap-2">
                {hasDiscount && typeof rawPriceCents === "number" && (
                  <span className="text-[14px] font-medium tabular-nums text-muted line-through">
                    {formatPrice(rawPriceCents)}
                  </span>
                )}
                <p className="text-[28px] leading-none font-bold tracking-[-0.03em] tabular-nums text-ink">
                  {formatPrice(finalPriceCents)}
                </p>
              </div>
              {hasDiscount && promoOffer?.enabled && promoOffer.couponCode && (
                <span className="mt-1 inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-500">
                  <Tag className="h-2.5 w-2.5" />
                  {promoOffer.discountText || `${promoOffer.discountPercent ?? 0}% off`} · {promoOffer.couponCode}
                </span>
              )}
            </div>
          </div>

          <div className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 border-t border-line pt-3.5 text-[12px] text-body">
            {[
              "1st placement priority",
              "Golden badge",
              "Dofollow backlink",
              "Full analytics",
              "X & Threads shoutout",
              "Newsletter & Medium mention",
            ].map((item) => (
              <span key={item} className="inline-flex items-center gap-1.5">
                <Check className="h-3.5 w-3.5 shrink-0 text-emerald-500" />
                {item}
              </span>
            ))}
          </div>
        </div>

        {/* 3. App Picker + Start Date */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="launch-app" className="block text-[13px] font-semibold text-ink">
              Choose your app
            </label>
            <select
              id="launch-app"
              value={appId}
              onChange={(e) => setAppId(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-[13.5px] font-medium text-ink outline-none transition focus:border-accent"
            >
              {apps.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="launch-date" className="flex items-center gap-1.5 text-[13px] font-semibold text-ink">
              <Calendar className="h-3.5 w-3.5 text-muted" />
              <span>Start date (UTC)</span>
            </label>
            <input
              id="launch-date"
              type="date"
              value={startDate}
              onChange={(e) => {
                setStartDate(e.target.value);
                setSelectedSlotIdx(-1);
              }}
              className="mt-1.5 h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-[13.5px] font-medium text-ink outline-none transition focus:border-accent"
            />
          </div>
        </div>

        {error && <InlineAlert variant="error">{error}</InlineAlert>}
        {pricingError && (
          <InlineAlert variant="error">
            Plan prices could not be verified. Checkout is disabled until they can be loaded.
          </InlineAlert>
        )}

        {/* 4. Checkout CTA */}
        <button
          type="submit"
          disabled={loading || Boolean(pricingError) || finalPriceCents === undefined}
          data-ml-goal="checkout_click"
          data-ml-goal-plan={plan}
          className="tactile-pill flex h-12 w-full items-center justify-center gap-2 rounded-full bg-accent text-[14.5px] font-semibold text-white shadow-sm hover:brightness-110 disabled:opacity-50 cursor-pointer"
        >
          <span>
            {loading
              ? "Redirecting to checkout…"
              : `Continue to checkout · ${formatPrice(finalPriceCents)}`}
          </span>
          {!loading && <ArrowRight className="h-4 w-4" />}
        </button>

        <p className="text-center text-[11.5px] text-muted">
          Checkout via Dodo Payments · One-time payment, nothing renews.
        </p>
      </div>
    </form>
  );
}
