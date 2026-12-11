"use client";

import { Minimize2, Monitor, Plus } from "lucide-react";
import type { AppItem } from "@/lib/catalog-types";
import { OptimizedImage } from "@/components/optimized-image";
import { appWebsiteRel } from "@/lib/catalog-types";
import { useState, type ReactNode } from "react";

function specRows(app: AppItem): Array<{ label: string; value: string | ReactNode }> {
  return [
    { label: "Category", value: app.categoryName },
    { label: "Pricing", value: <span key="pricing" className="font-medium">{app.priceLabel || "Free"}</span> },
    { label: "Apple Silicon", value: app.appleSilicon !== false ? "Native" : "Intel only" },
    { label: "macOS Version", value: app.macosVersion || "macOS 14 or later" },
    { label: "Works Offline", value: app.isOffline ? "Yes" : "No" },
    { label: "Open Source", value: app.isOpenSource && app.githubUrl ? (
      <a key="github" href={app.githubUrl} target="_blank" rel="noopener noreferrer" className="text-accent hover:underline">Yes</a>
    ) : app.isOpenSource ? <span key="opensource">Yes</span> : <span key="notopensource">No</span> },
    { label: "Verified", value: app.isVerified ? "Yes" : "No" },
    { label: "Mac App Store", value: app.macAppStoreUrl ? "Yes" : "No" },
    { label: "Notarized", value: app.notarized ? "Yes" : "No" },
  ];
}

export function CompareContent({
  apps,
  initialSlugs = [],
}: {
  apps: AppItem[];
  initialSlugs?: string[];
}) {
  const [selectedSlugs, setSelectedSlugs] = useState<string[]>(() =>
    initialSlugs.filter((slug) => apps.some((app) => app.slug === slug)),
  );
  const selectedApps = apps.filter((app) => selectedSlugs.includes(app.slug));
  const unselectedApps = apps.filter((app) => !selectedSlugs.includes(app.slug));

  const toggleApp = (slug: string) => {
    setSelectedSlugs((prev) =>
      prev.includes(slug) ? prev.filter((s) => s !== slug) : [...prev, slug]
    );
  };

  const renderPickerCard = (app: AppItem) => (
    <div
      key={app.slug}
      className="flex items-center gap-3 rounded-xl border border-line bg-surface p-3 transition hover:border-line-2 hover:bg-surface-2/40 cursor-pointer"
      onClick={() => toggleApp(app.slug)}
      role="button"
      tabIndex={0}
      onKeyDown={(e) => e.key === "Enter" && toggleApp(app.slug)}
    >
      <OptimizedImage
        src={app.icon}
        alt={app.name}
        width={40}
        height={40}
        className="h-10 w-10 shrink-0 rounded-lg border border-line bg-surface-2 object-cover"
      />
      <div className="min-w-0 flex-1">
        <p className="truncate text-[14px] font-semibold text-ink">{app.name}</p>
        <p className="truncate text-[12px] text-muted">{app.tagline}</p>
      </div>
      <span className="shrink-0 text-[11px] font-medium text-body">+ Add</span>
    </div>
  );

  if (selectedApps.length === 0) {
    return (
      <>
        <div className="max-w-2xl">
          <h1 className="text-[34px] font-bold tracking-[-0.03em] text-ink sm:text-[40px]">
            Compare Mac Apps
          </h1>
          <p className="mt-2.5 text-[15.5px] leading-relaxed text-muted">
            Select two or more apps to compare their features, pricing, and system requirements side by side.
          </p>
        </div>
        <div className="mt-10 space-y-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[20px] font-bold tracking-tight text-ink">Available Apps</h2>
            <p className="text-[13px] text-muted">{apps.length} apps available</p>
          </div>
          <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {unselectedApps.map(renderPickerCard)}
          </div>
        </div>
      </>
    );
  }
  const allSpecs = selectedApps.flatMap((app) => specRows(app));
  const specLabels = Array.from(new Set(allSpecs.map((s) => s.label)));
  const selectedCategories = new Set(selectedApps.map((a) => a.category));
  const selectedCategoryNames = Array.from(new Set(selectedApps.map((a) => a.categoryName)));
  const sameCategoryApps = unselectedApps.filter((a) => selectedCategories.has(a.category));
  const otherApps = unselectedApps.filter((a) => !selectedCategories.has(a.category));

  return (
    <>
      <div className="max-w-2xl">
        <h1 className="text-[34px] font-bold tracking-[-0.03em] text-ink sm:text-[40px]">
          Compare Mac Apps
        </h1>
        <p className="mt-2.5 text-[15.5px] leading-relaxed text-muted">
          {selectedApps.length} app{selectedApps.length > 1 ? "s" : ""} selected for comparison.
        </p>
      </div>

      <div className="mt-8 flex flex-wrap gap-2 items-center">
        {selectedApps.map((app) => (
          <div
            key={app.slug}
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-2 px-3 py-1.5"
          >
            <button
              onClick={() => toggleApp(app.slug)}
              className="rounded-full p-1 text-muted hover:text-ink transition"
              aria-label={`Remove ${app.name} from comparison`}
            >
              <Minimize2 className="h-3.5 w-3.5" />
            </button>
            <OptimizedImage
              src={app.icon}
              alt={app.name}
              width={24}
              height={24}
              className="h-6 w-6 shrink-0 rounded-lg border border-line object-cover"
            />
            <span className="truncate text-[13px] font-semibold text-ink max-w-[120px]">{app.name}</span>
          </div>
        ))}
        <button
          onClick={() => setSelectedSlugs([])}
          className="ml-2 text-[12px] font-medium text-rose-500 hover:underline"
        >
          Clear all
        </button>
      </div>
      <div className="mt-10 flex flex-col gap-10 lg:flex-row lg:items-start">
        <div className="min-w-0 flex-1">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-line bg-surface-2/50">
              <th className="sticky top-0 z-10 w-48 bg-canvas border-b border-line p-3 text-[13px] font-semibold text-ink">
                Feature
              </th>
              {selectedApps.map((app) => (
                <th
                  key={app.slug}
                  className="sticky top-0 z-10 w-64 bg-canvas border-b border-line p-3 text-[13px] font-semibold text-ink"
                >
                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleApp(app.slug)}
                      className="ml-auto shrink-0 rounded-full p-1 text-muted hover:text-ink transition"
                      aria-label={`Remove ${app.name} from comparison`}
                    >
                      <Minimize2 className="h-3.5 w-3.5" />
                    </button>
                    <div className="flex items-center gap-2 min-w-0">
                      <span className="truncate text-[14px] font-bold text-ink">{app.name}</span>
                    </div>
                  </div>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {specLabels.map((label) => (
              <tr key={label} className="border-b border-line/50">
                <td className="sticky left-0 z-20 bg-canvas border-b border-line/50 p-3 text-[13px] font-medium text-muted">
                  {label}
                </td>
                {selectedApps.map((app) => {
                  const row = specRows(app).find((r) => r.label === label);
                  return (
                    <td key={app.slug} className="border-b border-line/50 p-3 text-[13px] text-body">
                      {row ? row.value : "—"}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
            </table>
          </div>
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {selectedApps.map((app) => {
          const websiteHref = (() => {
            try {
              const u = new URL(app.website);
              u.searchParams.set("ref", "pickmacapps.store");
              return u.toString();
            } catch {
              return app.website;
            }
          })();
          return (
            <div key={app.slug} className="rounded-2xl border border-line bg-surface p-5">
              <div className="flex items-center gap-3 mb-4">
                <OptimizedImage
                  src={app.icon}
                  alt={app.name}
                  width={40}
                  height={40}
                  className="h-10 w-10 shrink-0 rounded-lg border border-line object-cover"
                />
                <div>
                  <p className="text-[14px] font-semibold text-ink">{app.name}</p>
                  <p className="text-[12px] text-muted">{app.priceLabel || "Free"}</p>
                </div>
              </div>
              <p className="mb-4 line-clamp-3 text-[13px] leading-relaxed text-muted">
                {app.tagline}
              </p>
              <div className="space-y-2 text-[12px] text-muted">
                <div className="flex gap-1">
                  <span className="font-medium text-ink">{app.categoryName}</span>
                  <span>·</span>
                  <span>{app.appleSilicon !== false ? "Apple Silicon" : "Intel"}</span>
                </div>
                <div className="flex gap-1">
                  <span className="font-medium text-ink">{app.macosVersion || "macOS 14+"}</span>
                </div>
              </div>
              <a
                href={websiteHref}
                target="_blank"
                rel={appWebsiteRel(app)}
                className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-4 py-2 text-[13px] font-medium text-ink transition hover:bg-surface-2"
              >
                Visit website <Monitor className="h-3.5 w-3.5" />
              </a>
            </div>
          );
        })}
          </div>
        </div>

        {sameCategoryApps.length > 0 && (
          <aside className="w-full shrink-0 lg:sticky lg:top-24 lg:w-[400px]">
            <div className="rounded-2xl border border-line bg-surface p-4">
              <h2 className="text-[16px] font-bold tracking-tight text-ink">
                More in {selectedCategoryNames.join(" · ")}
              </h2>
              <p className="mt-1 text-[12.5px] text-muted">
                Pick another app to compare side by side.
              </p>
              <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 lg:max-h-[calc(100vh-12rem)] lg:grid-cols-2 lg:overflow-y-auto lg:pr-1">
                {sameCategoryApps.map((app) => (
                  <button
                    key={app.slug}
                    type="button"
                    onClick={() => toggleApp(app.slug)}
                    className="flex items-center justify-between gap-2 rounded-xl border border-line bg-surface px-3 py-2.5 text-left transition hover:border-line-2 hover:bg-surface-2/60"
                  >
                    <span className="truncate text-[13px] font-medium text-ink">{app.name}</span>
                    <Plus className="h-4 w-4 shrink-0 text-muted" />
                  </button>
                ))}
              </div>
            </div>
          </aside>
        )}
      </div>

      {otherApps.length > 0 && (
        <div className="mt-12 border-t border-line pt-8">
          <h2 className="text-[20px] font-bold tracking-tight text-ink mb-4">
            {sameCategoryApps.length > 0 ? "All apps" : "Add More Apps"}
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
            {otherApps.map(renderPickerCard)}
          </div>
        </div>
      )}
    </>
  );
}
