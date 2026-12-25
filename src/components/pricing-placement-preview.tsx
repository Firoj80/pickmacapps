"use client";

import { useState } from "react";
import { Plus } from "lucide-react";
import { OptimizedImage } from "@/components/optimized-image";
import { SubmitMascotIcon } from "@/components/submit-mascot-icon";

export interface PreviewSponsorApp {
  slug: string;
  name: string;
  tagline: string;
  icon: string;
  categoryName: string;
}

type PlacementKey = "homepage" | "apps" | "app-page" | "blog";

const PLACEMENTS: Array<{ key: PlacementKey; label: string; caption: string }> = [
  {
    key: "homepage",
    label: "Homepage sidebar",
    caption: "Pinned in the sticky right Sponsors sidebar next to the daily launches feed.",
  },
  {
    key: "apps",
    label: "/apps top row",
    caption: "Shown horizontally at the top of the /apps directory right above Today Launched.",
  },
  {
    key: "app-page",
    label: "Every app page",
    caption: "Shown under Mac compatibility & facts in the sticky sidebar of every listed app.",
  },
  {
    key: "blog",
    label: "Every blog post",
    caption: "Shown under the table of contents in every PickMacApps guide and review.",
  },
];

function GoldBadge({ className = "h-3.5 w-3.5 shrink-0" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"
        fill="#F59E0B"
      />
      <path
        d="M12 6.8 13.25 10.75 17.2 12l-3.95 1.25L12 17.2l-1.25-3.95L6.8 12l3.95-1.25L12 6.8Z"
        fill="#FFFFFF"
      />
    </svg>
  );
}

function SponsorSlotList({
  previewApps,
  horizontal = false,
}: {
  previewApps: PreviewSponsorApp[];
  horizontal?: boolean;
}) {
  const fillers = previewApps.slice(0, 2);
  const openCount = Math.max(0, 2 - fillers.length);

  return (
    <div>
      <p className="mb-2.5 px-0.5 text-[11px] font-semibold uppercase tracking-[0.06em] text-muted">
        Sponsors
      </p>
      <div className={horizontal ? "grid grid-cols-1 gap-2.5 md:grid-cols-3" : "space-y-2.5"}>
        {/* Highlighted "Your app" slot */}
        <div className="flex items-center gap-3 rounded-[18px] border border-amber-400/55 bg-surface px-3.5 py-3 shadow-xs">
          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[22.37%] border border-amber-400/30 bg-amber-500/10">
            <SubmitMascotIcon className="h-6 w-6" />
          </span>
          <div className="min-w-0 flex-1">
            <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-ink">
              <span className="truncate">Your app</span>
              <GoldBadge />
            </p>
            <p className="truncate text-[12px] text-muted">Your tagline goes right here</p>
          </div>
        </div>

        {/* Live featured apps */}
        {fillers.map((app) => (
          <div
            key={app.slug}
            className="flex items-center gap-3 rounded-[18px] border border-line bg-surface px-3.5 py-3"
          >
            <OptimizedImage
              src={app.icon}
              alt={app.name}
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 rounded-[22.37%] border border-line object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-[13.5px] font-semibold text-ink">
                <span className="truncate">{app.name}</span>
                <GoldBadge />
              </p>
              <p className="truncate text-[12px] text-muted">{app.tagline}</p>
            </div>
          </div>
        ))}

        {/* Remaining open dashed slots */}
        {Array.from({ length: openCount }).map((_, i) => (
          <div
            key={`open-${i}`}
            className="flex items-center gap-3 rounded-[18px] border border-dashed border-line-2 bg-surface px-3.5 py-3"
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-surface-2 text-purple-500">
              <Plus className="h-4 w-4 stroke-[2.2]" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[13px] font-medium text-ink">Open sponsor slot</p>
              <p className="truncate text-[11.5px] text-muted">Bookable on /launch</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}

export function PricingPlacementPreview({
  previewApps,
}: {
  previewApps: PreviewSponsorApp[];
}) {
  const [active, setActive] = useState<PlacementKey>("homepage");
  const current = PLACEMENTS.find((p) => p.key === active) ?? PLACEMENTS[0];

  return (
    <div className="mt-12 rounded-[24px] border border-line bg-surface p-2">
      <div className="rounded-[18px] border border-line bg-surface-2/50 p-5 sm:p-6">
        {/* Header + Clickable Placement Switcher */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="flex items-center gap-2 text-[17px] font-semibold tracking-[-0.02em] text-ink">
              <GoldBadge className="h-[18px] w-[18px] shrink-0" />
              <span>Where sponsored apps appear</span>
            </p>
            <p className="mt-0.5 text-[12.5px] text-muted">{current.caption}</p>
          </div>
          <span className="w-fit shrink-0 rounded-full border border-line bg-surface px-2.5 py-1 text-[11px] font-semibold text-muted">
            Max 3 active at once
          </span>
        </div>

        <div
          role="tablist"
          aria-label="Preview sponsored placement"
          className="mt-4 flex max-w-full items-center gap-1 overflow-x-auto rounded-full bg-surface-2 p-1 [scrollbar-width:none] sm:w-fit"
        >
          {PLACEMENTS.map((p) => {
            const isSelected = p.key === active;
            return (
              <button
                key={p.key}
                type="button"
                role="tab"
                aria-selected={isSelected}
                onClick={() => setActive(p.key)}
                className={`shrink-0 whitespace-nowrap rounded-full px-3.5 py-1.5 text-[12.5px] transition-all cursor-pointer ${
                  isSelected
                    ? "bg-surface font-semibold text-ink shadow-[0_1px_3px_rgba(0,0,0,0.08),0_0_0_0.5px_rgba(0,0,0,0.06)] dark:shadow-[0_1px_3px_rgba(0,0,0,0.35),0_0_0_0.5px_rgba(255,255,255,0.08)]"
                    : "font-medium text-muted hover:bg-surface/60 hover:text-ink"
                }`}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Interactive Mockup Canvas */}
        <div className="mt-4 rounded-2xl border border-dashed border-line bg-canvas/70 p-4 sm:p-5">
          {active === "homepage" && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
              <div className="hidden lg:block">
                <p className="text-[16px] font-semibold tracking-tight text-ink/75">
                  Top Mac Apps Launching Today
                </p>
                <p className="mt-0.5 text-[12px] text-faint">Daily launches · Today · Yesterday · This week</p>
                <div className="mt-4 divide-y divide-line opacity-65">
                  {[1, 2, 3].map((i) => (
                    <div key={i} className="flex items-center gap-3.5 py-3 first:pt-0 last:pb-0">
                      <div className="h-12 w-12 shrink-0 rounded-[22.37%] bg-surface-2" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-3 w-1/3 rounded-full bg-surface-2" />
                        <div className="h-2.5 w-3/4 rounded-full bg-surface-2" />
                      </div>
                      <div className="h-5 w-12 rounded-full bg-purple-500/15" />
                    </div>
                  ))}
                </div>
              </div>
              <SponsorSlotList previewApps={previewApps} />
            </div>
          )}

          {active === "apps" && (
            <div className="space-y-5">
              <div>
                <p className="text-[18px] font-bold tracking-tight text-ink/80">Mac apps</p>
                <p className="text-[12px] text-faint">Featured &amp; Fast Track apps appear first across every group.</p>
              </div>
              <SponsorSlotList previewApps={previewApps} horizontal />
              <div className="hidden gap-3 opacity-60 sm:grid sm:grid-cols-3">
                {[1, 2, 3].map((i) => (
                  <div key={i} className="rounded-xl border border-line bg-surface p-3.5">
                    <div className="flex items-center gap-2.5">
                      <div className="h-9 w-9 rounded-[22.37%] bg-surface-2" />
                      <div className="flex-1 space-y-1.5">
                        <div className="h-2.5 w-2/3 rounded-full bg-surface-2" />
                        <div className="h-2 w-1/2 rounded-full bg-surface-2" />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {active === "app-page" && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
              <div className="hidden space-y-4 opacity-70 lg:block">
                <div className="flex items-center justify-between rounded-2xl border border-line bg-surface p-4">
                  <div className="flex items-center gap-3">
                    <div className="h-12 w-12 rounded-[22.37%] bg-surface-2" />
                    <div className="space-y-1.5">
                      <div className="h-3.5 w-32 rounded-full bg-surface-2" />
                      <div className="h-2.5 w-48 rounded-full bg-surface-2" />
                    </div>
                  </div>
                  <div className="h-8 w-24 rounded-full bg-orange-500/25" />
                </div>
                <div className="aspect-16/9 max-h-[180px] w-full rounded-2xl border border-line bg-surface-2/70" />
              </div>
              <div className="space-y-4">
                <div className="hidden rounded-2xl border border-line bg-surface p-3.5 opacity-70 lg:block">
                  <p className="text-[12px] font-semibold text-ink">Mac compatibility &amp; facts</p>
                  <div className="mt-2.5 space-y-1.5">
                    <div className="h-2 w-full rounded-full bg-surface-2" />
                    <div className="h-2 w-4/5 rounded-full bg-surface-2" />
                  </div>
                </div>
                <SponsorSlotList previewApps={previewApps} />
              </div>
            </div>
          )}

          {active === "blog" && (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
              <div className="hidden space-y-3 opacity-70 lg:block">
                <div className="h-5 w-2/3 rounded-full bg-surface-2" />
                <div className="h-3 w-full rounded-full bg-surface-2" />
                <div className="h-3 w-11/12 rounded-full bg-surface-2" />
                <div className="mt-4 rounded-2xl border border-line bg-surface p-4 space-y-2">
                  <div className="h-3 w-24 rounded-full bg-accent/20" />
                  <div className="h-2.5 w-full rounded-full bg-surface-2" />
                  <div className="h-2.5 w-5/6 rounded-full bg-surface-2" />
                </div>
                <div className="h-3 w-full rounded-full bg-surface-2" />
                <div className="h-3 w-4/5 rounded-full bg-surface-2" />
              </div>
              <div className="space-y-4">
                <div className="hidden border-l border-line pl-3.5 opacity-70 lg:block">
                  <p className="text-[10.5px] font-semibold uppercase tracking-wider text-faint">
                    In this post
                  </p>
                  <div className="mt-2 space-y-1.5">
                    <div className="h-2.5 w-32 rounded-full bg-surface-2" />
                    <div className="h-2.5 w-28 rounded-full bg-surface-2" />
                  </div>
                </div>
                <SponsorSlotList previewApps={previewApps} />
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
