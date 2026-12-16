import Link from "next/link";
import { ArrowRight, Sparkles, Tag } from "lucide-react";
import type { PromoOfferConfig } from "@/lib/promo-offer";

export function DashboardPromoOffer({
  offer,
}: {
  offer: PromoOfferConfig;
}) {
  if (!offer.enabled) return null;

  return (
    <section
      aria-label="Featured launch offer"
      className="mt-6 relative overflow-hidden rounded-3xl border border-amber-500/30 bg-gradient-to-br from-amber-500/12 via-surface to-accent/10 p-5 sm:p-6"
    >
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-500/20 px-2.5 py-0.5 text-[11.5px] font-semibold text-amber-600 dark:text-amber-300">
              <Sparkles className="h-3.5 w-3.5" />
              <span>{offer.badge || "Special Offer"}</span>
            </span>
            {offer.discountText && (
              <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11.5px] font-semibold text-emerald-600 dark:text-emerald-400">
                <Tag className="h-3 w-3" />
                <span>{offer.discountText}</span>
              </span>
            )}
            {offer.couponCode && (
              <span className="rounded-full border border-sky-500/30 bg-sky-500/10 px-2.5 py-0.5 font-mono text-[11.5px] font-semibold text-sky-700 dark:text-sky-300">
                Code: {offer.couponCode} (auto-applied)
              </span>
            )}
          </div>

          <h2 className="mt-2.5 text-[18px] font-bold tracking-tight text-ink">
            {offer.offerName || "Featured Launch Offer"}
          </h2>
          <p className="mt-1 max-w-2xl text-[13.5px] leading-relaxed text-muted">
            {offer.bannerText ||
              "Feature your Mac app with the Gold mark and top placement across categories, alternatives, and open-source."}
          </p>
        </div>

        <div className="grid w-full grid-cols-1 gap-2.5 sm:flex sm:w-auto sm:shrink-0 sm:items-center">
          <Link
            href="/launch"
            className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-accent px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-xs transition hover:brightness-110 sm:w-auto"
          >
            <span>Book your launch</span>
            <ArrowRight className="h-4 w-4 shrink-0" />
          </Link>
          <Link
            href="/pricing"
            className="inline-flex w-full items-center justify-center whitespace-nowrap rounded-full border border-line bg-canvas px-4 py-2.5 text-[13px] font-medium text-ink transition hover:bg-surface-2 sm:w-auto"
          >
            See pricing
          </Link>
        </div>
      </div>
    </section>
  );
}
