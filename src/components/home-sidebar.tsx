import Link from "next/link";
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
  if (featuredApps.length === 0) return null;

  return (
    <aside aria-label="Featured apps" className="w-full shrink-0 lg:w-[320px] xl:w-[340px]">
      <div id="featured-sidebar" className="space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 text-[22px] font-bold tracking-tight text-ink">
              <GoldenBadgeIcon className="h-5 w-5 shrink-0" />
              <span>Featured</span>
            </h2>
            <p className="mt-0.5 text-[13.5px] text-muted">
              Sponsored Mac apps
            </p>
          </div>
          <Link href="/pricing" className="text-[12px] font-semibold text-accent hover:underline">
            Get featured
          </Link>
        </div>

        <div className="space-y-3.5">
          {featuredApps.map((app) => (
            <DirectoryAppCard key={app.slug} app={app} />
          ))}
        </div>
      </div>
    </aside>
  );
}
