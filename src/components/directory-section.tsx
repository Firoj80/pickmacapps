"use client";

import { useState } from "react";
import Link from "next/link";
import { BadgeCheck, Calendar, ChevronRight } from "lucide-react";
import type { AppItem, CategoryItem } from "@/lib/catalog-types";
import { pricingText } from "@/lib/catalog-types";
import type { LaunchTabBucket, LaunchTabKey } from "@/lib/today-launched";
import { OptimizedImage } from "@/components/optimized-image";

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

function LaunchRowCard({ app, isFirst }: { app: AppItem; isFirst: boolean }) {
  return (
    <div className="relative">
      {!isFirst && (
        <div
          aria-hidden="true"
          className="h-px bg-line md:ml-[84px]"
        />
      )}
      <Link
        href={`/apps/${app.slug}`}
        className="group flex items-start gap-4 py-5 first:pt-1 transition-colors duration-200 ease-[cubic-bezier(0.2,0.8,0.2,1)] md:-mx-4 md:items-center md:gap-5 md:rounded-[18px] md:px-4 md:py-6 md:hover:bg-surface-2/60"
      >
        {/* Apple squircle icon: 56px mobile / 64px desktop */}
        <OptimizedImage
          src={app.icon}
          alt={app.name}
          width={64}
          height={64}
          className="h-14 w-14 shrink-0 rounded-[22.37%] border border-line bg-surface-2 object-cover shadow-2xs ring-1 ring-inset ring-black/5 dark:ring-white/10 md:h-16 md:w-16"
        />

        {/* Text Stack */}
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate text-[17px] font-semibold leading-tight tracking-[-0.02em] text-ink md:text-[19px]">
              {app.name}
            </h3>
            {app.editorChoice || app.featured ? (
              <span title="Featured on PickMacApps" className="inline-flex shrink-0 items-center">
                <GoldenBadge className="h-4 w-4" />
              </span>
            ) : app.isFastTrack ? (
              <span title="Fast Track on PickMacApps" className="inline-flex shrink-0 items-center">
                <BadgeCheck className="h-4 w-4 fill-accent/15 text-accent" />
              </span>
            ) : null}
          </div>

          <p className="mt-1 line-clamp-2 text-[15px] leading-[1.4] tracking-[-0.005em] text-body md:line-clamp-1 md:text-muted">
            {app.tagline}
          </p>

          {/* Desktop: Purple pricing pill + plain category text */}
          <div className="mt-2 hidden items-center gap-2 md:flex">
            <span className="inline-flex items-center rounded-full bg-purple-500/12 px-[9px] py-[3px] text-[12px] font-semibold leading-none text-purple-700 dark:bg-purple-400/15 dark:text-purple-300">
              {pricingText(app)}
            </span>
            <span className="truncate text-[13px] font-medium text-muted">
              {app.categoryName}
            </span>
          </div>

          {/* Mobile: Plain muted text with middot */}
          <p className="mt-1.5 truncate text-[13px] font-medium text-muted md:hidden">
            {pricingText(app)} · {app.categoryName}
          </p>
        </div>

        {/* Desktop-only subtle chevron */}
        <ChevronRight className="hidden h-4 w-4 shrink-0 text-faint transition-colors duration-150 group-hover:text-ink md:block" />
      </Link>
    </div>
  );
}

function DaySwitcherBar({
  tabs,
  activeKey,
  onSelect,
  fullWidth = false,
}: {
  tabs: LaunchTabBucket[];
  activeKey: LaunchTabKey;
  onSelect: (key: LaunchTabKey) => void;
  fullWidth?: boolean;
}) {
  return (
    <nav
      aria-label="Launch day"
      className={`items-center gap-0.5 whitespace-nowrap rounded-full bg-surface-2 p-1 ${
        fullWidth ? "flex w-full overflow-x-auto [scrollbar-width:none]" : "inline-flex shrink-0"
      }`}
    >
      {tabs.map((tab) => {
        const isActive = tab.key === activeKey;
        return (
          <button
            key={tab.key}
            type="button"
            aria-pressed={isActive}
            onClick={() => onSelect(tab.key)}
            className={`inline-flex shrink-0 items-center justify-center rounded-full text-[13px] transition-all cursor-pointer ${
              fullWidth ? "min-h-[38px] flex-1 px-2.5" : "min-h-9 px-3.5"
            } ${
              isActive
                ? "bg-surface font-semibold text-ink shadow-[0_1px_3px_rgba(0,0,0,0.08),0_0_0_0.5px_rgba(0,0,0,0.06)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.35),0_0_0_0.5px_rgba(255,255,255,0.08)]"
                : "font-medium text-muted hover:bg-surface/60 hover:text-ink"
            }`}
          >
            {tab.label}
          </button>
        );
      })}
      <Link
        href="/apps"
        className={`inline-flex shrink-0 items-center justify-center gap-1.5 rounded-full text-[13px] font-medium text-body transition-colors hover:bg-surface/60 hover:text-ink ${
          fullWidth ? "min-h-[38px] flex-1 px-2.5" : "min-h-9 px-3.5"
        }`}
      >
        <Calendar className="h-3.5 w-3.5 shrink-0" />
        <span>Archive</span>
      </Link>
    </nav>
  );
}

export function DirectorySection({
  tabs,
  categories,
  totalAppCount,
}: {
  tabs: LaunchTabBucket[];
  categories: CategoryItem[];
  totalAppCount: number;
}) {
  const defaultTabKey: LaunchTabKey =
    tabs.find((t) => t.apps.length > 0)?.key ?? "this-week";
  const [activeKey, setActiveKey] = useState<LaunchTabKey>(defaultTabKey);

  const activeBucket = tabs.find((t) => t.key === activeKey) ?? tabs[0];
  const visibleApps = activeBucket?.apps ?? [];

  // Mirror MacAppsToday's stacked earlier days below the active top section
  // (only for tabs positioned after the active one with apps).
  const activeIdx = tabs.findIndex((t) => t.key === activeKey);
  const stackedBelow =
    activeIdx >= 0
      ? tabs.slice(activeIdx + 1).filter((bucket) => bucket.apps.length > 0)
      : [];

  return (
    <section id="latest" aria-labelledby="latest-heading" className="min-w-0 flex-1">
      {/* Mobile-only full-width Day Switcher above the H2 */}
      <div className="mb-5 md:hidden">
        <DaySwitcherBar
          tabs={tabs}
          activeKey={activeKey}
          onSelect={setActiveKey}
          fullWidth
        />
      </div>

      {/* Top Day Section */}
      <div>
        <h2
          id="latest-heading"
          className="text-[26px] font-semibold leading-[1.12] tracking-[-0.022em] text-ink md:text-[32px]"
        >
          {activeBucket?.heading ?? "Top Mac Apps Launching Today"}
        </h2>

        <div className="mt-2 flex flex-wrap items-center justify-between gap-4">
          <p className="text-[15px] text-muted md:text-[17px]">
            {activeBucket?.subtitle} · {visibleApps.length}{" "}
            {visibleApps.length === 1 ? "app" : "apps"}
          </p>

          {/* Desktop-only right-aligned Day Switcher on date sub-line */}
          <div className="hidden md:block">
            <DaySwitcherBar
              tabs={tabs}
              activeKey={activeKey}
              onSelect={setActiveKey}
            />
          </div>
        </div>

        {/* App Rows */}
        {visibleApps.length > 0 ? (
          <div className="mt-5">
            {visibleApps.map((app, idx) => (
              <LaunchRowCard key={app.slug} app={app} isFirst={idx === 0} />
            ))}
          </div>
        ) : (
          <div className="mt-6 rounded-2xl border border-dashed border-line bg-surface p-8 text-center">
            <p className="text-[15px] font-semibold text-ink">
              No launches yet for {activeBucket?.label.toLowerCase()}
            </p>
            <p className="mt-1 text-[13.5px] text-muted">
              Pick another day above or browse all {totalAppCount} Mac apps.
            </p>
          </div>
        )}
      </div>

      {/* Stacked Subsequent Day Sections (Yesterday, This week, Last week) */}
      {stackedBelow.map((bucket) => {
        const preview = bucket.apps.slice(0, 7);
        return (
          <div key={bucket.key} className="mt-14">
            <h2 className="text-[26px] font-semibold leading-[1.12] tracking-[-0.022em] text-ink md:text-[32px]">
              {bucket.heading}
            </h2>
            <p className="mt-2 text-[15px] text-muted md:text-[17px]">
              {bucket.subtitle} · {bucket.apps.length}{" "}
              {bucket.apps.length === 1 ? "app" : "apps"}
            </p>

            <div className="mt-5">
              {preview.map((app, idx) => (
                <LaunchRowCard key={app.slug} app={app} isFirst={idx === 0} />
              ))}
            </div>

            {bucket.apps.length > 7 && (
              <button
                type="button"
                onClick={() => {
                  setActiveKey(bucket.key);
                  document.getElementById("latest")?.scrollIntoView({ behavior: "smooth" });
                }}
                className="mt-3 inline-flex items-center gap-1 text-[14px] font-medium text-accent transition hover:underline cursor-pointer"
              >
                <span>See all {bucket.apps.length} apps</span>
                <ChevronRight className="h-4 w-4" />
              </button>
            )}
          </div>
        );
      })}

      {/* Footer Links + Quick Category Strip */}
      <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-line pt-6">
        <Link
          href="/apps"
          className="inline-flex items-center gap-1 text-[15px] font-medium text-accent transition hover:underline"
        >
          <span>Browse all {totalAppCount} apps</span>
          <ChevronRight className="h-4 w-4" />
        </Link>
        <div className="scroll-fade-r flex min-w-0 flex-1 items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none]">
          {[...categories]
            .sort((a, b) => b.count - a.count)
            .slice(0, 6)
            .map((category) => (
              <Link
                key={category.slug}
                href={`/categories/${category.slug}`}
                className="shrink-0 rounded-full border border-line bg-surface px-3 py-1 text-[12px] font-medium text-body transition hover:border-line-2 hover:text-ink"
              >
                {category.name}
              </Link>
            ))}
        </div>
      </div>
    </section>
  );
}
