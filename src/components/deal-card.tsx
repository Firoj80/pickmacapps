"use client";

import { useState } from "react";
import Link from "next/link";
import { BadgeCheck, Check, ChevronRight, Copy, Tag } from "lucide-react";
import type { AppItem } from "@/lib/catalog-types";
import { formatUsdPriceLabel, pricingText } from "@/lib/catalog-types";
import { OptimizedImage } from "@/components/optimized-image";
import { SubmitMascotIcon } from "@/components/submit-mascot-icon";

function GoldenBadge({ className = "h-4 w-4 shrink-0" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} fill-amber-500 text-stone-950 drop-shadow-xs`}
      aria-hidden="true"
    >
      <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" />
      <path d="m9 12 2 2 4-4" fill="none" />
    </svg>
  );
}

export function DealCouponBox({
  badge,
  code,
  expiry = "Limited time",
}: {
  badge: string;
  code: string;
  expiry?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div>
      <div className="flex items-center justify-between gap-2 text-[12px]">
        <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-600 dark:text-emerald-400">
          <Tag className="h-3.5 w-3.5 shrink-0" />
          <span>{badge}</span>
        </span>
        <span className="text-faint">{expiry}</span>
      </div>

      {/* Coupon Code Box */}
      <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-line bg-surface-2/70 px-3 py-2 dark:bg-[#111113]">
        <code className="font-mono text-[12px] font-semibold tracking-wide text-ink">
          {code}
        </code>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 text-[11.5px] font-medium text-muted transition hover:text-ink cursor-pointer"
        >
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
        </button>
      </div>
    </div>
  );
}

export function DealSidebarCard({
  badge,
  code,
  priceLabel,
  websiteHref,
  isSeasonal = false,
  campaignTitle = "New Year deal",
  campaignUntil = "Until January 8, 2027",
}: {
  badge: string;
  code: string;
  priceLabel?: string;
  websiteHref: string;
  isSeasonal?: boolean;
  campaignTitle?: string;
  campaignUntil?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  return (
    <div className="space-y-4">
      {/* 1. Seasonal Deal Card (shown when app is part of seasonal campaign) */}
      {isSeasonal && (
        <div className="rounded-2xl border border-line bg-surface-2/75 p-5 dark:bg-[#161618]">
          <div className="flex items-center gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-white text-zinc-950 shadow-xs">
              <Tag className="h-4.5 w-4.5" />
            </span>
            <div>
              <p className="text-[14px] font-semibold leading-tight text-ink">
                {campaignTitle}
              </p>
              <p className="mt-0.5 text-[12px] text-muted">{campaignUntil}</p>
            </div>
          </div>

          <p className="mt-4 text-[18px] font-bold tracking-tight text-ink">
            {badge}
            {formatUsdPriceLabel(priceLabel) ? ` (${formatUsdPriceLabel(priceLabel)})` : ""}
          </p>

          <div className="mt-3 flex items-center gap-4 text-[12.5px]">
            <a
              href={websiteHref}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-0.5 font-medium text-accent hover:underline"
            >
              <span>Get the deal</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </a>
            <Link href="/deals" className="font-medium text-muted hover:text-ink">
              All New Year deals
            </Link>
          </div>
        </div>
      )}

      {/* 2. Member Deal Card with Coupon Code & Peeking Mascot */}
      <div className="relative overflow-hidden rounded-2xl border border-line bg-surface-2/75 p-5 dark:bg-[#161618]">
        <div className="flex items-center gap-3">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] bg-emerald-500 text-white shadow-xs">
            <Tag className="h-4.5 w-4.5" />
          </span>
          <div>
            <p className="text-[14px] font-semibold leading-tight text-ink">
              Member deal
            </p>
            <p className="mt-0.5 text-[12px] text-muted">Never expires</p>
          </div>
        </div>

        <p className="mt-4 text-[19px] font-bold tracking-tight text-ink">
          {badge}
        </p>

        {/* Inset Coupon Code Box */}
        <div className="mt-3.5 flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5 dark:bg-[#0d0d0f]">
          <code className="font-mono text-[12.5px] font-semibold tracking-wider text-ink">
            {code}
          </code>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1.5 text-[12px] font-medium text-muted transition hover:text-ink cursor-pointer"
          >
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
          </button>
        </div>

        <div className="mt-4">
          <Link
            href="/deals"
            className="text-[12.5px] font-medium text-muted transition hover:text-ink"
          >
            See all deals
          </Link>
        </div>

        <SubmitMascotIcon className="pointer-events-none absolute right-5 -bottom-3 h-16 w-16" />
      </div>
    </div>
  );
}

export function DealCard({ app, code }: { app: AppItem; code: string }) {
  return (
    <div className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-4 transition hover:border-line-2">
      {/* App Header */}
      <Link href={`/apps/${app.slug}`} className="group flex items-start gap-3.5">
        <OptimizedImage
          src={app.icon}
          alt={app.name}
          width={44}
          height={44}
          className="h-11 w-11 shrink-0 rounded-[12px] border border-line bg-surface-2 object-cover"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h2 className="truncate text-[15px] font-semibold tracking-tight text-ink group-hover:text-accent">
              {app.name}
            </h2>
            {app.editorChoice || app.featured ? (
              <GoldenBadge className="h-4 w-4" />
            ) : app.isVerified ? (
              <BadgeCheck className="h-4 w-4 shrink-0 fill-accent/15 text-accent" />
            ) : null}
          </div>
          <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-muted">
            {app.tagline}
          </p>
          <p className="mt-2 text-[11.5px] font-medium text-faint">
            {pricingText(app)} · {app.categoryName}
          </p>
        </div>
      </Link>

      {/* Hairline Divider + Discount & Code */}
      <div className="mt-4 border-t border-line pt-3.5">
        <DealCouponBox badge={app.dealBadge || "Deal"} code={code} />
      </div>
    </div>
  );
}
