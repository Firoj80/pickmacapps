"use client";

import { useMemo, useState } from "react";
import type { AppItem, CategoryItem } from "@/lib/catalog-types";
import { DirectoryAppCard } from "@/components/app-cards";

export function DirectorySection({
  apps,
  categories,
}: {
  apps: AppItem[];
  categories: CategoryItem[];
}) {
  const [selectedCategory, setSelectedCategory] = useState<string>("all");

  const filtered = useMemo(() => {
    if (selectedCategory === "all") return apps;
    return apps.filter((app) => app.category === selectedCategory);
  }, [apps, selectedCategory]);

  return (
    <section id="latest" aria-labelledby="latest-heading" className="min-w-0 flex-1">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="latest-heading" className="text-[22px] font-bold tracking-tight text-ink">
            New on PickMacApps
          </h2>
          <p className="mt-0.5 text-[13.5px] text-muted">
            Badge-verified apps first, followed by the newest listings.
          </p>
        </div>
        <span className="text-[12px] font-medium text-muted">
          {filtered.length} {filtered.length === 1 ? "app" : "apps"}
        </span>
      </div>

      {/* Horizontal Scrollable Category Filter Tabs */}
      <div className="scroll-fade-r mt-4 flex items-center gap-1.5 overflow-x-auto pb-2 [scrollbar-width:none]">
        <button
          type="button"
          onClick={() => setSelectedCategory("all")}
          className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition cursor-pointer ${
            selectedCategory === "all"
              ? "bg-ink text-canvas shadow-xs"
              : "border border-line bg-surface text-body hover:border-line-2 hover:text-ink"
          }`}
        >
          All
        </button>
        {categories.map((cat) => {
          const active = selectedCategory === cat.slug;
          return (
            <button
              key={cat.slug}
              type="button"
              onClick={() => setSelectedCategory(cat.slug)}
              className={`shrink-0 rounded-full px-3.5 py-1.5 text-[12.5px] font-medium transition cursor-pointer ${
                active
                  ? "bg-ink text-canvas shadow-xs"
                  : "border border-line bg-surface text-body hover:border-line-2 hover:text-ink"
              }`}
            >
              <span>{cat.name}</span>
            </button>
          );
        })}
      </div>

      {/* 2-Column App Card Grid */}
      {filtered.length > 0 ? (
        <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {filtered.map((app) => (
            <DirectoryAppCard key={app.slug} app={app} />
          ))}
        </div>
      ) : (
        <div className="mt-6 rounded-2xl border border-dashed border-line bg-surface p-8 text-center">
          <p className="text-[14px] font-medium text-ink">No apps in this category yet</p>
          <button
            type="button"
            onClick={() => setSelectedCategory("all")}
            className="mt-2 text-[13px] font-medium text-accent hover:underline cursor-pointer"
          >
            Reset filter
          </button>
        </div>
      )}
    </section>
  );
}
