import Link from "next/link";
import { ChevronRight, Plus, Tag } from "lucide-react";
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
    <section aria-labelledby="home-deals-heading" className="py-4">
      <div className="relative overflow-hidden rounded-3xl border border-indigo-400/20 bg-gradient-to-br from-[#1b1847] via-[#161538] to-[#111124] p-6 text-white shadow-lg sm:p-8">
        {/* Subtle decorative glow + gentle snow specks */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 right-10 h-56 w-56 rounded-full bg-indigo-500/20 blur-3xl"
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

        {/* Top Row: Title + CTAs */}
        <div className="relative flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex items-start gap-4">
            <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl border border-amber-300/25 bg-amber-400/15 text-amber-300 shadow-xs">
              <Tag className="h-5 w-5" />
            </span>
            <div className="min-w-0">
              <h2
                id="home-deals-heading"
                className="text-[22px] font-bold tracking-tight text-white sm:text-[26px]"
              >
                Member deals on PickMacApps
              </h2>
              <p className="mt-0.5 text-[13.5px] font-medium text-indigo-200/80">
                Exclusive for members · {totalDealsCount}{" "}
                {totalDealsCount === 1 ? "deal" : "deals"}
              </p>
              <p className="mt-2.5 max-w-xl text-[13.5px] leading-relaxed text-indigo-100/75">
                Make a Mac app? Add your member deal for free. It shows on the deals page and on your app&apos;s page.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <Link
              href="/dashboard?tab=deals"
              className="inline-flex items-center gap-1.5 whitespace-nowrap rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-zinc-950 shadow-xs transition hover:bg-white/90"
            >
              <Plus className="h-3.5 w-3.5" />
              <span>Add your deal</span>
            </Link>
            <Link
              href="/deals"
              className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-white/15 bg-white/10 px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-white/15"
            >
              <span>See the deals</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        </div>

        {/* Bottom 2x3 Deal Apps Grid */}
        <div className="relative mt-6 grid grid-cols-1 gap-4 border-t border-white/10 pt-6 sm:grid-cols-2 lg:grid-cols-3">
          {dealsApps.slice(0, 6).map((app) => (
            <Link
              key={app.slug}
              href={`/apps/${app.slug}`}
              className="group flex items-center gap-3 rounded-2xl p-2 transition hover:bg-white/5"
            >
              <OptimizedImage
                src={app.icon}
                alt={app.name}
                width={38}
                height={38}
                className="h-9.5 w-9.5 shrink-0 rounded-xl border border-white/10 bg-white/5 object-cover"
              />
              <div className="min-w-0 flex-1">
                <p className="truncate text-[13.5px] font-semibold text-white group-hover:text-indigo-200">
                  {app.name}
                </p>
                <p className="truncate text-[12px] text-indigo-200/70">
                  {app.dealBadge || "Member deal"}
                </p>
              </div>
            </Link>
          ))}
        </div>
      </div>
    </section>
  );
}
