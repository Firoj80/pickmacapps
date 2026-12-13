"use client";

import { useState } from "react";
import { Check, Copy, Tag } from "lucide-react";
import type { PromoOfferConfig } from "@/lib/site-metrics";

export function PromoCouponBox({ offer }: { offer: PromoOfferConfig }) {
  const [copied, setCopied] = useState(false);

  if (!offer.enabled || (!offer.offerName && !offer.couponCode)) {
    return null;
  }

  const handleCopy = async () => {
    if (!offer.couponCode) return;
    try {
      await navigator.clipboard.writeText(offer.couponCode);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div className="mx-auto mt-10 flex max-w-[900px] flex-wrap items-center justify-between gap-4 rounded-[20px] border border-accent/35 bg-accent/10 px-5 py-4">
      <div className="flex items-center gap-3.5 min-w-0">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-accent text-white">
          <Tag className="h-4.5 w-4.5" />
        </span>
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-[15px] font-semibold text-ink">
              {offer.offerName || offer.badge || "Special Offer"}
            </p>
            {offer.discountText && (
              <span className="rounded-full bg-accent px-2.5 py-0.5 text-[11px] font-bold text-white">
                {offer.discountText}
              </span>
            )}
          </div>
          {offer.bannerText && (
            <p className="mt-0.5 text-[13px] text-muted">{offer.bannerText}</p>
          )}
        </div>
      </div>

      {offer.couponCode && (
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-2.5 rounded-full border border-line bg-surface px-4 py-2 text-[13px] font-semibold text-ink transition hover:border-line-2 cursor-pointer"
        >
          <span className="font-mono tracking-wider text-accent">{offer.couponCode}</span>
          <span className="inline-flex items-center gap-1 text-[12px] font-medium text-muted">
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-emerald-500" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" />
                Copy
              </>
            )}
          </span>
        </button>
      )}
    </div>
  );
}
