import Link from "next/link";
import { ChevronRight, Tag } from "lucide-react";
import type { AppItem } from "@/lib/catalog-types";
import { OptimizedImage } from "@/components/optimized-image";

const SNOW_SPECKS = [
  { left: "4%", top: "-6%", size: 2, duration: "11s", delay: "0s", opacity: 0.45 },
  { left: "9%", top: "-12%", size: 1.5, duration: "14s", delay: "-3s", opacity: 0.35 },
  { left: "15%", top: "-8%", size: 2.5, duration: "12s", delay: "-7s", opacity: 0.5 },
  { left: "21%", top: "-4%", size: 1.5, duration: "16s", delay: "-2s", opacity: 0.3 },
  { left: "27%", top: "-10%", size: 2, duration: "13s", delay: "-9s", opacity: 0.45 },
  { left: "33%", top: "-5%", size: 1.5, duration: "15s", delay: "-5s", opacity: 0.35 },
  { left: "39%", top: "-9%", size: 2.5, duration: "11.5s", delay: "-1s", opacity: 0.55 },
  { left: "45%", top: "-6%", size: 1.5, duration: "14.5s", delay: "-11s", opacity: 0.3 },
  { left: "51%", top: "-11%", size: 2, duration: "12.5s", delay: "-4s", opacity: 0.5 },
  { left: "57%", top: "-4%", size: 2, duration: "15.5s", delay: "-8s", opacity: 0.4 },
  { left: "63%", top: "-8%", size: 1.5, duration: "13.5s", delay: "-6s", opacity: 0.35 },
  { left: "69%", top: "-10%", size: 2.5, duration: "11s", delay: "-2.5s", opacity: 0.55 },
  { left: "74%", top: "-5%", size: 1.5, duration: "16s", delay: "-10s", opacity: 0.3 },
  { left: "79%", top: "-9%", size: 2, duration: "12s", delay: "-5.5s", opacity: 0.45 },
  { left: "84%", top: "-6%", size: 2.5, duration: "14s", delay: "-1.5s", opacity: 0.5 },
  { left: "89%", top: "-12%", size: 1.5, duration: "15s", delay: "-7.5s", opacity: 0.35 },
  { left: "93%", top: "-4%", size: 2, duration: "13s", delay: "-3.5s", opacity: 0.45 },
  { left: "97%", top: "-8%", size: 1.5, duration: "14.5s", delay: "-9.5s", opacity: 0.3 },
];

export function HomeMemberDealsBanner({
  dealsApps,
  totalDealsCount,
}: {
  dealsApps: AppItem[];
  totalDealsCount: number;
}) {
  if (dealsApps.length === 0) return null;

  return (
    <div aria-labelledby="home-deals-heading" className="relative overflow-hidden rounded-2xl border border-indigo-400/20 bg-gradient-to-br from-[#1b1847] via-[#161538] to-[#111124] p-4 text-white shadow-md">
      {/* Subtle decorative glow + gentle snow specks */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-16 right-4 h-36 w-36 rounded-full bg-indigo-500/20 blur-3xl"
      />
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        {SNOW_SPECKS.map((dot, idx) => (
          <span
            key={idx}
            className="deal-snow-dot absolute rounded-full bg-white"
            style={{
              left: dot.left,
              top: dot.top,
              width: `${dot.size}px`,
              height: `${dot.size}px`,
              opacity: dot.opacity,
              animationDuration: dot.duration,
              animationDelay: dot.delay,
            }}
          />
        ))}
      </div>

      {/* Header */}
      <div className="relative flex items-start justify-between gap-2">
        <div className="flex items-center gap-2.5 min-w-0">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-amber-300/25 bg-amber-400/15 text-amber-300">
            <Tag className="h-4 w-4" />
          </span>
          <div className="min-w-0">
            <h3
              id="home-deals-heading"
              className="truncate text-[14px] font-semibold text-white"
            >
              Member deals
            </h3>
            <p className="text-[11.5px] text-indigo-200/75">
              {totalDealsCount} {totalDealsCount === 1 ? "active deal" : "active deals"}
            </p>
          </div>
        </div>
        <Link
          href="/deals"
          className="inline-flex shrink-0 items-center gap-0.5 text-[12px] font-medium text-indigo-200 hover:text-white"
        >
          <span>See all</span>
          <ChevronRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Deal Apps List */}
      <div className="relative mt-3 space-y-2 border-t border-white/10 pt-3">
        {dealsApps.slice(0, 4).map((app) => (
          <Link
            key={app.slug}
            href={`/apps/${app.slug}`}
            className="group flex items-center justify-between gap-2.5 rounded-xl p-1.5 transition hover:bg-white/5"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <OptimizedImage
                src={app.icon}
                alt={app.name}
                width={32}
                height={32}
                className="h-8 w-8 shrink-0 rounded-lg border border-white/10 bg-white/5 object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-white group-hover:text-indigo-200">
                  {app.name}
                </p>
                <p className="truncate text-[11.5px] text-indigo-200/70">
                  {app.dealBadge || "Member deal"}
                </p>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
