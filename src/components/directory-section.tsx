import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { AppItem, CategoryItem } from "@/lib/catalog-types";
import { DirectoryAppCard } from "@/components/app-cards";

export function DirectorySection({
  todayApps = [],
  todayLabel,
  apps,
  categories,
  totalAppCount,
}: {
  todayApps?: AppItem[];
  todayLabel?: string;
  apps: AppItem[];
  categories: CategoryItem[];
  totalAppCount: number;
}) {
  return (
    <section id="latest" aria-labelledby="latest-heading" className="min-w-0 flex-1">
      {todayApps.length > 0 && (
        <div
          id="today-launched"
          aria-labelledby="today-launched-heading"
          className="mb-8 border-b border-line pb-8"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h2
                  id="today-launched-heading"
                  className="text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink"
                >
                  Top Mac Apps Launching Today
                </h2>
              </div>
              <p className="mt-1 text-[13.5px] leading-snug text-muted">
                {todayLabel ? `${todayLabel}` : "Today"} · Featured &amp; Fast Track apps shown first.
              </p>
            </div>
            <Link
              href="/apps#group-today-launched"
              className="inline-flex w-fit shrink-0 items-center gap-1 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[12px] font-semibold text-ink shadow-xs transition hover:border-amber-500/50 hover:bg-surface-2 hover:text-amber-500"
            >
              <span>See all launches</span>
              <ChevronRight className="h-3.5 w-3.5 text-muted" />
            </Link>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
            {todayApps.map((app) => (
              <DirectoryAppCard key={app.slug} app={app} />
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div className="min-w-0">
          <h2 id="latest-heading" className="text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink">
            New on PickMacApps
          </h2>
          <p className="mt-1 text-[13.5px] leading-snug text-muted">
            The latest listings, with Featured &amp; Fast Track apps shown first.
          </p>
        </div>
        <Link
          href="/apps"
          className="inline-flex w-fit shrink-0 items-center gap-1 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[12px] font-semibold text-ink shadow-xs transition hover:border-accent/50 hover:bg-surface-2 hover:text-accent"
        >
          <span>Browse all {totalAppCount} apps</span>
          <ChevronRight className="h-3.5 w-3.5 text-muted" />
        </Link>
      </div>

      <div className="scroll-fade-r mt-4 flex items-center gap-1.5 overflow-x-auto pb-2 [scrollbar-width:none]">
        {[...categories]
          .sort((a, b) => b.count - a.count)
          .slice(0, 8)
          .map((category) => (
            <Link
              key={category.slug}
              href={`/categories/${category.slug}`}
              className="shrink-0 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[12.5px] font-medium text-body transition hover:border-line-2 hover:text-ink"
            >
              {category.name}
            </Link>
          ))}
      </div>

      {apps.length > 0 ? (
        <div className="mt-4 grid grid-cols-1 gap-3.5 md:grid-cols-2">
          {apps.map((app) => (
            <DirectoryAppCard key={app.slug} app={app} />
          ))}
        </div>
      ) : (
        <p className="mt-6 rounded-2xl border border-dashed border-line bg-surface p-8 text-center text-[14px] font-medium text-ink">
          No apps listed yet.
        </p>
      )}
    </section>
  );
}
