import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { AppItem } from "@/lib/catalog-types";
import { DirectoryAppCard } from "@/components/app-cards";

function GoldenBadgeIcon({ className = "h-5 w-5 shrink-0" }: { className?: string }) {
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

export function HomeSidebar({
  featuredApps = [],
}: {
  featuredApps?: AppItem[];
}) {
  const activeFeatured = featuredApps.slice(0, 3);
  if (activeFeatured.length === 0) return null;

  return (
    <aside aria-label="Featured apps" className="w-full shrink-0 lg:w-[320px] xl:w-[340px]">
      <div id="featured-sidebar" className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-[22px] font-bold leading-tight tracking-[-0.02em] text-ink">
              <GoldenBadgeIcon className="h-5 w-5 shrink-0" />
              <span>Featured</span>
            </h2>
            <p className="mt-1 text-[13.5px] leading-snug text-muted">
              Sponsored Mac apps
            </p>
          </div>
          <Link
            href="/launch?plan=month"
            className="tactile-pill inline-flex shrink-0 items-center gap-1 rounded-full border border-amber-500/35 bg-amber-500/10 px-3.5 py-1.5 text-[12px] font-semibold text-amber-500 shadow-xs hover:border-amber-400 hover:bg-amber-500/15"
          >
            <span>Get featured</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="space-y-3.5">
          {activeFeatured.map((app) => (
            <DirectoryAppCard key={app.slug} app={app} />
          ))}
        </div>
      </div>
    </aside>
  );
}
