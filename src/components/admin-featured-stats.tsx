"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Check, Copy, ExternalLink, MousePointerClick, Sparkles, TrendingUp } from "lucide-react";

export interface AdminFeaturedAppStat {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  icon: string;
  developerName: string;
  xHandle: string;
  featuredSource: "paid" | "admin" | null;
  featuredAt: string | null;
  featuredUntil: string | null;
  featuredCardClicks7d: number;
  outboundClicks7d: number;
  totalClicks7d: number;
  dailyClicks: Array<{ date: string; featuredCard: number; outbound: number }>;
}

function formatShortDate(raw: string | null): string {
  if (!raw) return "—";
  const ms = Date.parse(raw);
  if (!Number.isFinite(ms)) return "—";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  }).format(new Date(ms));
}

export function AdminFeaturedStats({ items }: { items: AdminFeaturedAppStat[] }) {
  const [copied, setCopied] = useState(false);

  const totalFeaturedClicks = items.reduce((sum, item) => sum + item.featuredCardClicks7d, 0);
  const totalOutboundClicks = items.reduce((sum, item) => sum + item.outboundClicks7d, 0);
  const totalAllClicks = items.reduce((sum, item) => sum + item.totalClicks7d, 0);
  const topApp = [...items].sort((a, b) => b.totalClicks7d - a.totalClicks7d)[0] ?? null;

  const buildXPost = () => {
    const lines = [
      `Last 7 days on PickMacApps Featured ✨`,
      ``,
      `Total Featured clicks: ${totalAllClicks.toLocaleString()} (${totalFeaturedClicks.toLocaleString()} card · ${totalOutboundClicks.toLocaleString()} outbound)`,
      ``,
      ...items.slice(0, 5).map((item) => {
        const mention = item.xHandle ? ` by @${item.xHandle}` : "";
        return `• ${item.name}${mention} — ${item.featuredCardClicks7d} card clicks`;
      }),
      ``,
      `Book a Featured spot 👇`,
      `https://pickmacapps.store/pricing`,
    ];
    return lines.join("\n");
  };

  const handleCopyXPost = async () => {
    try {
      await navigator.clipboard.writeText(buildXPost());
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      // Ignore clipboard failure
    }
  };

  return (
    <div className="space-y-6">
      {/* Top 7-day summary KPIs */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#141416]">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <span>Active Featured Apps</span>
            <Sparkles className="h-4 w-4 text-amber-500" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
            {items.length}
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            Currently featured in top row
          </p>
        </div>

        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#141416]">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <span>Featured Card Clicks (7d)</span>
            <MousePointerClick className="h-4 w-4 text-blue-500" />
          </div>
          <p className="mt-2 text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
            {totalFeaturedClicks.toLocaleString()}
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            +{totalOutboundClicks.toLocaleString()} website outbound clicks
          </p>
        </div>

        <div className="rounded-2xl border border-black/5 bg-white p-5 shadow-xs dark:border-white/10 dark:bg-[#141416]">
          <div className="flex items-center justify-between text-xs font-medium text-zinc-500 dark:text-zinc-400">
            <span>Top Featured App (7d)</span>
            <TrendingUp className="h-4 w-4 text-emerald-500" />
          </div>
          <p className="mt-2 truncate text-2xl font-bold tracking-tight text-zinc-950 dark:text-white">
            {topApp ? topApp.name : "—"}
          </p>
          <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
            {topApp ? `${topApp.totalClicks7d.toLocaleString()} total clicks` : "No featured apps yet"}
          </p>
        </div>
      </div>

      {/* Screenshot-ready X Share Card */}
      <div className="rounded-3xl border border-amber-500/25 bg-gradient-to-br from-[#17171d] via-[#121216] to-[#0c0c0f] p-6 text-white shadow-lg">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div>
            <p className="text-[11px] font-semibold tracking-wider text-amber-400 uppercase">
              PickMacApps · Last 7 Days Featured Report
            </p>
            <h2 className="mt-1 text-xl font-bold tracking-tight">
              {totalAllClicks.toLocaleString()} Total Clicks across {items.length} Featured{" "}
              {items.length === 1 ? "App" : "Apps"}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleCopyXPost}
            disabled={items.length === 0}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-4 py-2 text-xs font-semibold text-zinc-950 transition hover:bg-white/90 disabled:opacity-50"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
            <span>{copied ? "Copied X Post!" : "Copy X Post"}</span>
          </button>
        </div>

        {items.length === 0 ? (
          <p className="py-8 text-center text-sm text-zinc-400">
            No active featured apps right now.
          </p>
        ) : (
          <div className="mt-5 grid grid-cols-1 gap-3 md:grid-cols-2">
            {items.map((item) => (
              <div
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-white/10 bg-white/[0.04] p-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 items-center gap-3">
                    {item.icon ? (
                      <Image
                        src={item.icon}
                        alt={item.name}
                        width={42}
                        height={42}
                        unoptimized
                        className="h-10.5 w-10.5 shrink-0 rounded-xl border border-white/15 object-cover"
                      />
                    ) : (
                      <div className="flex h-10.5 w-10.5 shrink-0 items-center justify-center rounded-xl bg-white/10 font-bold">
                        {(item.name[0] || "A").toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <Link
                          href={`/apps/${item.slug}`}
                          target="_blank"
                          className="truncate text-[15px] font-semibold text-white hover:underline"
                        >
                          {item.name}
                        </Link>
                        <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10.5px] font-semibold text-amber-300">
                          {item.featuredSource === "paid" ? "Paid" : "Admin"}
                        </span>
                      </div>
                      <p className="mt-0.5 truncate text-xs text-zinc-400">
                        {item.xHandle ? `@${item.xHandle}` : item.developerName || item.tagline}
                      </p>
                    </div>
                  </div>

                  <div className="text-right shrink-0">
                    <p className="text-xl font-bold tabular-nums text-white">
                      {item.featuredCardClicks7d.toLocaleString()}
                    </p>
                    <p className="text-[11px] text-zinc-400">card clicks</p>
                  </div>
                </div>

                <div className="mt-4 flex items-center justify-between gap-2 border-t border-white/10 pt-3 text-[11.5px] text-zinc-400">
                  <span>
                    {formatShortDate(item.featuredAt)} – {formatShortDate(item.featuredUntil)}
                  </span>
                  <div className="flex items-center gap-3">
                    <span>Website: {item.outboundClicks7d.toLocaleString()}</span>
                    {item.xHandle && (
                      <a
                        href={`https://x.com/${encodeURIComponent(item.xHandle)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-amber-300 hover:underline"
                      >
                        @{item.xHandle} <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
