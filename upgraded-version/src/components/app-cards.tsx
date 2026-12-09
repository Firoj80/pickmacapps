import Link from "next/link";
import { ArrowUpRight, BadgeCheck, Code2, Tag } from "lucide-react";
import type { AppItem } from "@/lib/catalog-types";
import { pricingText } from "@/lib/catalog-types";

function GoldenBadge({ className = "h-4 w-4 shrink-0" }: { className?: string }) {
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

function AppTierBadge({ app, forceGolden = false }: { app: AppItem; forceGolden?: boolean }) {
  if (forceGolden || app.editorChoice || app.featured) {
    return (
      <span title="Featured on PickMacApps" className="inline-flex shrink-0 items-center">
        <GoldenBadge className="h-4 w-4 shrink-0" />
      </span>
    );
  }
  if (app.isVerified) {
    return (
      <span title="Verified on PickMacApps" className="inline-flex shrink-0 text-accent">
        <BadgeCheck className="h-4 w-4 fill-accent/15 text-accent" />
      </span>
    );
  }
  return null;
}

export function FeaturedAppCard({ app }: { app: AppItem }) {
  const hasDemo = Boolean(app.demo && !/\.mp4($|\?)/i.test(app.demo));

  return (
    <Link
      href={`/apps/${app.slug}`}
      className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition-all duration-200 hover:-translate-y-0.5 hover:border-line-2 hover:shadow-lg"
    >
      {/* 16:9 Preview Screenshot */}
      <div className="relative aspect-16/9 w-full overflow-hidden border-b border-line bg-surface-2">
        {hasDemo ? (
          <img
            src={app.demo}
            alt={`${app.name} preview`}
            loading="lazy"
            className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center bg-gradient-to-br from-surface-2 to-canvas">
            <img
              src={app.icon}
              alt={app.name}
              className="h-14 w-14 rounded-2xl border border-line object-cover shadow-md"
            />
          </div>
        )}
        {app.dealBadge && (
          <span className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-full bg-emerald-500/90 px-2.5 py-0.5 text-[11px] font-semibold text-white shadow-xs backdrop-blur-xs">
            <Tag className="h-3 w-3" />
            {app.dealBadge}
          </span>
        )}
      </div>

      {/* Footer Info */}
      <div className="flex flex-1 items-start gap-3 p-4">
        <img
          src={app.icon}
          alt={app.name}
          loading="lazy"
          className="h-10 w-10 shrink-0 rounded-[11px] border border-line bg-surface-2 object-cover"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <h3 className="truncate text-[14.5px] font-semibold tracking-tight text-ink">
                {app.name}
              </h3>
              <AppTierBadge app={app} />
            </div>
            <span className="shrink-0 text-[12px] font-medium text-muted">
              {pricingText(app)}
            </span>
          </div>
          <p className="mt-1 line-clamp-2 text-[13px] leading-snug text-muted">
            {app.tagline}
          </p>
        </div>
      </div>
    </Link>
  );
}

export function DirectoryAppCard({ app }: { app: AppItem }) {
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
    <div className="group relative flex flex-col justify-between rounded-xl border border-line bg-surface p-4 transition-all duration-150 hover:border-line-2 hover:bg-surface-2/40">
      {/* Hover-revealed External Link */}
      <a
        href={websiteHref}
        target="_blank"
        rel="noopener noreferrer"
        title={`Visit ${app.name} website`}
        className="absolute right-3 top-3 inline-flex h-7 w-7 items-center justify-center rounded-lg border border-line bg-surface text-muted opacity-0 shadow-xs transition group-hover:opacity-100 focus:opacity-100 hover:border-line-2 hover:text-ink"
      >
        <ArrowUpRight className="h-3.5 w-3.5" />
      </a>

      <Link
        href={`/apps/${app.slug}`}
        className="flex items-start gap-3.5 pr-7"
      >
        <img
          src={app.icon}
          alt={app.name}
          loading="lazy"
          className="h-11 w-11 shrink-0 rounded-[12px] border border-line bg-surface-2 object-cover"
        />
        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate text-[14.5px] font-semibold tracking-tight text-ink">
              {app.name}
            </h3>
            <AppTierBadge app={app} />
          </div>
          <p className="mt-1 line-clamp-2 text-[13px] leading-relaxed text-muted">
            {app.tagline}
          </p>
        </div>
      </Link>

      {/* Bottom Metadata Row */}
      <div className="mt-3.5 flex flex-wrap items-center gap-2 pt-2.5 border-t border-line/60 text-[11.5px] text-muted">
        <span className="font-medium text-body">{app.categoryName}</span>
        <span>·</span>
        <span>{pricingText(app)}</span>

        {app.isOpenSource && (
          <span
            title="Open Source"
            className="inline-flex items-center gap-1 rounded-md border border-line bg-surface-2 px-1.5 py-0.5 text-[10.5px] font-medium text-body"
          >
            <Code2 className="h-3 w-3" />
            {typeof app.githubStars === "number" && (
              <span>★ {app.githubStars >= 1000 ? `${(app.githubStars / 1000).toFixed(1)}k` : app.githubStars}</span>
            )}
          </span>
        )}

        {app.dealBadge && (
          <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-600 dark:text-emerald-400">
            {app.dealBadge}
          </span>
        )}
      </div>
    </div>
  );
}
