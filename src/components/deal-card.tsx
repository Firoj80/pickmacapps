"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { BadgeCheck, Check, ChevronRight, Copy, Lock, Tag } from "lucide-react";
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
  codeLoading = false,
  expiry = "Limited time",
  loginHref = "/login?next=%2Fdeals",
}: {
  badge: string;
  code?: string;
  codeLoading?: boolean;
  expiry?: string;
  loginHref?: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    if (!code) return;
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
      {codeLoading ? (
        <div className="mt-2.5 h-[34px] w-full animate-pulse rounded-xl border border-sky-500/20 bg-sky-500/10" />
      ) : code ? (
        <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-sky-500/25 bg-sky-500/10 px-3 py-2">
          <code className="font-mono text-[12px] font-semibold tracking-wide text-sky-700 dark:text-sky-300">
            {code}
          </code>
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 text-[11.5px] font-medium text-sky-700/80 transition hover:text-sky-900 dark:text-sky-300/80 dark:hover:text-white cursor-pointer"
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
      ) : (
        <Link
          href={loginHref}
          className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-sky-500/25 bg-sky-500/10 px-3 py-2 text-[12px] font-medium text-sky-700 transition hover:bg-sky-500/15 dark:text-sky-300"
        >
          <span className="inline-flex items-center gap-1.5">
            <Lock className="h-3.5 w-3.5 shrink-0" />
            <span>Sign in to reveal code</span>
          </span>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
        </Link>
      )}
    </div>
  );
}

export function DealSidebarCard({
  badge,
  code: initialCode,
  appSlug,
  priceLabel,
  websiteHref,
  endsLabel,
  loginHref = "/login",
  isSeasonal = false,
  campaignTitle = "New Year deal",
  campaignUntil = "Until January 8, 2027",
}: {
  badge: string;
  code?: string;
  appSlug?: string;
  priceLabel?: string;
  websiteHref: string;
  endsLabel?: string;
  loginHref?: string;
  isSeasonal?: boolean;
  campaignTitle?: string;
  campaignUntil?: string;
}) {
  const [copied, setCopied] = useState(false);
  const [code, setCode] = useState<string | undefined>(initialCode);
  const [loading, setLoading] = useState(Boolean(!initialCode && appSlug));

  useEffect(() => {
    if (initialCode || !appSlug) return;
    let cancelled = false;
    fetch(`/api/deals/code?slug=${encodeURIComponent(appSlug)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { authenticated?: boolean; codes?: Record<string, string> } | null) => {
        if (!cancelled && data?.authenticated && data.codes?.[appSlug]) {
          setCode(data.codes[appSlug]);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialCode, appSlug]);

  const handleCopy = async () => {
    if (!code) return;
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

      {/* 2. Member Deal Card (Slim Nested Style) */}
      <div className="rounded-[22px] border border-line bg-surface p-2">
        <div className="rounded-[16px] border border-line bg-emerald-500/[0.06] p-3.5">
          <div className="flex items-center justify-between gap-2.5">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-emerald-500 text-white shadow-xs">
                <Tag className="h-3.5 w-3.5" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold leading-tight text-ink">
                  {badge}
                </p>
                <p className="mt-0.5 text-[11px] text-muted">
                  Member deal · {endsLabel || "Never expires"}
                </p>
              </div>
            </div>
            <Link
              href="/deals"
              className="shrink-0 text-[11.5px] font-medium text-muted transition hover:text-ink"
            >
              All →
            </Link>
          </div>

          {/* Slim Coupon Code Box */}
          {loading ? (
            <div className="mt-2.5 h-[34px] w-full animate-pulse rounded-xl border border-sky-500/20 bg-sky-500/10" />
          ) : code ? (
            <div className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-sky-500/25 bg-sky-500/10 px-3 py-1.5">
              <code className="font-mono text-[12px] font-semibold tracking-wider text-sky-700 dark:text-sky-300">
                {code}
              </code>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1 text-[11.5px] font-medium text-sky-700/80 transition hover:text-sky-900 dark:text-sky-300/80 dark:hover:text-white cursor-pointer"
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
          ) : (
            <Link
              href={loginHref}
              className="mt-2.5 flex items-center justify-between gap-2 rounded-xl border border-sky-500/25 bg-sky-500/10 px-3 py-1.5 text-[12px] font-medium text-sky-700 transition hover:bg-sky-500/15 dark:text-sky-300"
            >
              <span className="inline-flex items-center gap-1.5">
                <Lock className="h-3.5 w-3.5 shrink-0" />
                <span>Sign in to view code</span>
              </span>
              <ChevronRight className="h-3.5 w-3.5 shrink-0" />
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export function DealCard({
  app,
  code,
  codeLoading = false,
  loginHref = "/login?next=%2Fdeals",
}: {
  app: AppItem;
  code?: string;
  codeLoading?: boolean;
  loginHref?: string;
}) {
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
            ) : app.isFastTrack ? (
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
        <DealCouponBox
          badge={app.dealBadge || "Deal"}
          code={code}
          codeLoading={codeLoading}
          loginHref={loginHref}
        />
      </div>
    </div>
  );
}
