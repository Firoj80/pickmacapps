"use client";

import { useMemo, useState } from "react";
import { sortAppsByDofollowPriority, type AppItem } from "@/lib/catalog-types";
import { DirectoryAppCard } from "@/components/app-cards";

type PricingFilter = "all" | "free" | "paid";
type SortOrder = "newest" | "az";

export function AlternativesFilterGrid({ apps }: { apps: AppItem[] }) {
  const [pricing, setPricing] = useState<PricingFilter>("all");
  const [verifiedOnly, setVerifiedOnly] = useState(false);
  const [openSourceOnly, setOpenSourceOnly] = useState(false);
  const [appleSiliconOnly, setAppleSiliconOnly] = useState(false);
  const [offlineOnly, setOfflineOnly] = useState(false);
  const [sort, setSort] = useState<SortOrder>("newest");

  const filtered = useMemo(() => {
    const list = apps.filter((app) => {
      if (pricing === "free" && app.pricing !== "free" && app.pricing !== "freemium") {
        return false;
      }
      if (pricing === "paid" && app.pricing !== "paid") {
        return false;
      }
      if (verifiedOnly && !app.editorChoice && !app.featured && !app.isFastTrack) return false;
      if (openSourceOnly && !app.isOpenSource) return false;
      if (appleSiliconOnly && app.appleSilicon === false) return false;
      if (offlineOnly && !app.isOffline) return false;
      return true;
    });

    if (sort === "az") {
      return [...list].sort((a, b) => a.name.localeCompare(b.name));
    }
    return sortAppsByDofollowPriority(list);
  }, [apps, pricing, verifiedOnly, openSourceOnly, appleSiliconOnly, offlineOnly, sort]);

  return (
    <div className="mt-8">
      {/* Filter & Sort Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex items-center rounded-full border border-line bg-surface p-0.5 text-[12.5px]">
            {(
              [
                { id: "all", label: "All" },
                { id: "free", label: "Free" },
                { id: "paid", label: "Paid" },
              ] as const
            ).map((opt) => (
              <button
                key={opt.id}
                type="button"
                onClick={() => setPricing(opt.id)}
                className={`rounded-full px-3 py-1 font-medium transition cursor-pointer ${
                  pricing === opt.id
                    ? "bg-ink text-canvas"
                    : "text-muted hover:text-ink"
                }`}
              >
                {opt.label}
              </button>
            ))}
          </div>

          {[
            { label: "Verified", active: verifiedOnly, toggle: () => setVerifiedOnly((v) => !v) },
            { label: "Open source", active: openSourceOnly, toggle: () => setOpenSourceOnly((v) => !v) },
            { label: "Apple silicon", active: appleSiliconOnly, toggle: () => setAppleSiliconOnly((v) => !v) },
            { label: "Works offline", active: offlineOnly, toggle: () => setOfflineOnly((v) => !v) },
          ].map((pill) => (
            <button
              key={pill.label}
              type="button"
              onClick={pill.toggle}
              className={`rounded-full border px-3 py-1.5 text-[12.5px] font-medium transition cursor-pointer ${
                pill.active
                  ? "border-ink bg-ink text-canvas"
                  : "border-line bg-surface text-muted hover:border-line-2 hover:text-ink"
              }`}
            >
              {pill.label}
            </button>
          ))}
        </div>

        <div className="inline-flex items-center rounded-full border border-line bg-surface p-0.5 text-[12.5px]">
          {(
            [
              { id: "newest", label: "Newest" },
              { id: "az", label: "A–Z" },
            ] as const
          ).map((opt) => (
            <button
              key={opt.id}
              type="button"
              onClick={() => setSort(opt.id)}
              className={`rounded-full px-3 py-1 font-medium transition cursor-pointer ${
                sort === opt.id
                  ? "bg-ink text-canvas"
                  : "text-muted hover:text-ink"
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      <p className="mt-4 text-[12.5px] font-medium text-muted">
        {filtered.length} {filtered.length === 1 ? "app" : "apps"}
      </p>

      {filtered.length > 0 ? (
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((app) => (
            <DirectoryAppCard key={app.slug} app={app} />
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
          <p className="text-[14.5px] font-semibold text-ink">No matching alternatives</p>
          <p className="mt-1 text-[13px] text-muted">
            Try clearing one of the active filters above.
          </p>
        </div>
      )}
    </div>
  );
}
