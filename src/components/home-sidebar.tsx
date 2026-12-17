import Link from "next/link";
import { Code2, WifiOff } from "lucide-react";
import type { AppItem } from "@/lib/catalog-types";
import { formatGithubStars, pricingText } from "@/lib/catalog-types";
import { OptimizedImage } from "@/components/optimized-image";

import { HomeMemberDealsBanner } from "@/components/home-member-deals-banner";

function CompactSidebarList({
  id,
  title,
  icon,
  apps,
  seeAllHref,
}: {
  id: string;
  title: string;
  icon: React.ReactNode;
  apps: AppItem[];
  seeAllHref: string;
}) {
  if (apps.length === 0) return null;

  return (
    <div id={id} className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between">
        <h3 className="flex items-center gap-2 text-[14px] font-semibold text-ink">
          {icon}
          <span>{title}</span>
        </h3>
        <Link href={seeAllHref} className="text-[12px] font-medium text-muted hover:text-ink">
          See all
        </Link>
      </div>

      <div className="mt-3 space-y-2.5">
        {apps.map((app) => (
          <Link
            key={app.slug}
            href={`/apps/${app.slug}`}
            className="group flex items-center justify-between gap-2.5 rounded-xl p-1.5 transition hover:bg-surface-2"
          >
            <div className="flex min-w-0 items-center gap-2.5">
              <OptimizedImage
                src={app.icon}
                alt={app.name}
                width={32}
                height={32}
                className="h-8 w-8 shrink-0 rounded-lg border border-line object-cover"
              />
              <div className="min-w-0">
                <p className="truncate text-[13px] font-semibold text-ink group-hover:text-accent">
                  {app.name}
                </p>
                <p className="truncate text-[11.5px] text-muted">{app.categoryName}</p>
              </div>
            </div>
            <span className="shrink-0 text-[11px] font-medium text-muted">
              {formatGithubStars(app.githubStars) ?? pricingText(app)}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function HomeSidebar({
  dealsApps = [],
  totalDealsCount = 0,
  openSourceApps,
  offlineApps,
}: {
  dealsApps?: AppItem[];
  totalDealsCount?: number;
  openSourceApps: AppItem[];
  offlineApps: AppItem[];
}) {
  return (
    <aside aria-label="Directory highlights" className="w-full space-y-5 lg:w-[320px] xl:w-[340px] shrink-0">
      {/* 0. Member Deals */}
      <HomeMemberDealsBanner dealsApps={dealsApps} totalDealsCount={totalDealsCount} />

      {/* 1. Open Source */}
      <CompactSidebarList
        id="open-source"
        title="Open Source"
        icon={<Code2 className="h-4 w-4 text-accent" />}
        apps={openSourceApps}
        seeAllHref="/open-source"
      />

      {/* 2. Offline Apps */}
      <CompactSidebarList
        id="offline"
        title="Offline Apps"
        icon={<WifiOff className="h-4 w-4 text-emerald-500" />}
        apps={offlineApps}
        seeAllHref="/offline"
      />
    </aside>
  );
}
