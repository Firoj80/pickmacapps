import Link from "next/link";
import { Plus } from "lucide-react";
import type { AppItem } from "@/lib/catalog-types";
import { OptimizedImage } from "@/components/optimized-image";
import { TrackedFeaturedLink } from "@/components/tracked-link";

function GoldenBadgeIcon({ className = "h-3.5 w-3.5 shrink-0" }: { className?: string }) {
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

export function SponsorsCard({
  featuredApps = [],
  monthlyPrice,
  priceLabel,
  plan = "month",
  maxSlots = 3,
  title = "Sponsors",
  layout = "vertical",
  progressive = false,
  className = "",
}: {
  featuredApps?: AppItem[];
  monthlyPrice?: string;
  priceLabel?: string;
  plan?: "week" | "month";
  maxSlots?: number;
  title?: string;
  layout?: "vertical" | "horizontal";
  progressive?: boolean;
  className?: string;
}) {
  const activeFeatured = featuredApps.slice(0, maxSlots);
  const openSpots = Math.max(0, maxSlots - activeFeatured.length);
  const priceText =
    priceLabel ||
    (monthlyPrice
      ? `${monthlyPrice} a ${plan === "week" ? "week" : "month"}`
      : plan === "week"
        ? "Weekly spotlight"
        : "Monthly spotlight");
  const gridClass =
    layout === "horizontal"
      ? "grid grid-cols-1 gap-3 md:grid-cols-3"
      : "space-y-3";

  return (
    <section aria-label={title} className={className}>
      <p className="mb-3 px-0.5 text-[11.5px] font-semibold uppercase tracking-[0.06em] text-muted">
        {title}
      </p>

      <div className={gridClass}>
        {/* Active Featured Apps (tracked as featured_card clicks) */}
        {activeFeatured.map((app) => (
          <TrackedFeaturedLink
            key={app.slug}
            appId={app.id}
            href={`/apps/${app.slug}`}
            className="group flex items-center gap-3.5 rounded-[18px] border border-line bg-surface px-4 py-3.5 transition-colors duration-150 hover:border-line-2 hover:bg-surface-2/60"
          >
            <OptimizedImage
              src={app.icon}
              alt={app.name}
              width={40}
              height={40}
              className="h-10 w-10 shrink-0 rounded-[22.37%] border border-line bg-surface-2 object-cover"
            />
            <div className="min-w-0 flex-1">
              <p className="flex items-center gap-1.5 text-[14px] font-semibold leading-tight tracking-[-0.015em] text-ink">
                <span className="truncate">{app.name}</span>
                <GoldenBadgeIcon />
              </p>
              <p className="mt-0.5 truncate text-[12.5px] text-muted">
                {app.tagline}
              </p>
            </div>
          </TrackedFeaturedLink>
        ))}

        {/* Remaining Open Sponsor Slots */}
        {Array.from({ length: openSpots }).map((_, idx) => (
          <Link
            key={`open-slot-${idx}`}
            href={`/launch?plan=${plan}`}
            className={`group items-center gap-3.5 rounded-[18px] border border-dashed border-line-2 bg-surface px-4 py-3.5 transition-colors duration-150 hover:border-purple-500/50 hover:bg-purple-500/[0.04] ${
              progressive && idx > 0 ? "hidden md:flex" : "flex"
            }`}
          >
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[12px] bg-surface-2 text-purple-600 transition-colors group-hover:bg-purple-500/12 dark:text-purple-400">
              <Plus className="h-4 w-4 stroke-[2.2]" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-[14px] font-medium leading-tight text-ink">
                You can promote your app here
              </p>
              <p className="mt-0.5 truncate text-[12.5px] text-muted">
                {priceText}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </section>
  );
}
