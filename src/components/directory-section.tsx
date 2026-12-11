import Link from "next/link";
import type { AppItem, CategoryItem } from "@/lib/catalog-types";
import { DirectoryAppCard } from "@/components/app-cards";

export function DirectorySection({
  apps,
  categories,
  totalAppCount,
}: {
  apps: AppItem[];
  categories: CategoryItem[];
  totalAppCount: number;
}) {
  return (
    <section id="latest" aria-labelledby="latest-heading" className="min-w-0 flex-1">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h2 id="latest-heading" className="text-[22px] font-bold tracking-tight text-ink">
            New on PickMacApps
          </h2>
          <p className="mt-0.5 text-[13.5px] text-muted">
            The latest listings, with badge-verified apps shown first.
          </p>
        </div>
        <Link href="/apps" className="text-[12px] font-semibold text-accent hover:underline">
          Browse all {totalAppCount} apps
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
