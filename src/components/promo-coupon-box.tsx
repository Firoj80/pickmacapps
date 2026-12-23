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
    <div className="mx-auto mt-10 max-w-[1040px] rounded-[22px] border border-line bg-surface p-2">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-[16px] border border-amber-500/25 bg-gradient-to-r from-amber-500/[0.09] via-surface-2/70 to-emerald-500/[0.06] px-5 py-4">
        <div className="flex min-w-0 items-center gap-3.5">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-gradient-to-b from-[#FFE042] to-[#FFAE00] text-stone-950 shadow-sm shadow-amber-500/25">
            <Tag className="h-4.5 w-4.5 stroke-[2.2]" />
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <p className="text-[15.5px] font-semibold tracking-tight text-ink">
                {offer.offerName || offer.badge || "Special Offer"}
              </p>
              {offer.discountText && (
                <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-bold text-emerald-500 ring-1 ring-inset ring-emerald-500/25">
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
            className="inline-flex shrink-0 items-center gap-2.5 rounded-full border border-line-2 bg-surface px-4 py-2 text-[13px] font-semibold text-ink shadow-xs transition hover:border-amber-500/50 cursor-pointer"
          >
            <span className="font-mono tracking-wider text-amber-500">{offer.couponCode}</span>
            <span className="h-3.5 w-px bg-line" aria-hidden="true" />
            <span className="inline-flex items-center gap-1 text-[12px] font-medium text-muted">
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5 text-emerald-500" />
                  <span className="text-emerald-500">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  <span>Copy</span>
                </>
              )}
            </span>
          </button>
        )}
      </div>
    </div>
  );
}
