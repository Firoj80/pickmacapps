import Link from "next/link";
import { ArrowRight, Code2, WifiOff } from "lucide-react";
import type { AlternativeItem, AppItem } from "@/lib/catalog-types";
import { pricingText } from "@/lib/catalog-types";
import { SubmitMascotIcon } from "@/components/submit-mascot-icon";
import { OptimizedImage } from "@/components/optimized-image";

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
        <a href={seeAllHref} className="text-[12px] font-medium text-muted hover:text-ink">
          See all
        </a>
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
              {typeof app.githubStars === "number"
                ? `★ ${(app.githubStars / 1000).toFixed(1)}k`
                : pricingText(app)}
            </span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function HomeSidebar({
  openSourceApps,
  offlineApps,
  alternatives,
}: {
  openSourceApps: AppItem[];
  offlineApps: AppItem[];
  alternatives: AlternativeItem[];
}) {
  return (
    <aside aria-label="Directory highlights" className="w-full space-y-5 lg:w-[320px] xl:w-[340px] shrink-0">
      {/* 1. Open Source */}
      <CompactSidebarList
        id="open-source"
        title="Open Source"
        icon={<Code2 className="h-4 w-4 text-accent" />}
        apps={openSourceApps}
        seeAllHref="/#latest"
      />

      {/* 2. Offline Apps */}
      <CompactSidebarList
        id="offline"
        title="Offline Apps"
        icon={<WifiOff className="h-4 w-4 text-emerald-500" />}
        apps={offlineApps}
        seeAllHref="/#latest"
      />

      {/* 3. Alternatives To */}
      <div id="alternatives" className="rounded-2xl border border-line bg-surface p-4">
        <div className="flex items-center justify-between">
          <h3 className="text-[14px] font-semibold text-ink">Alternatives to</h3>
          <a
            href="https://pickmacapps.store/compare"
            className="text-[12px] font-medium text-muted hover:text-ink"
          >
            See all
          </a>
        </div>
        <div className="mt-3 flex flex-wrap gap-1.5">
          {alternatives.map((alt) => (
            <a
              key={alt.slug}
              href="https://pickmacapps.store/compare"
              className="rounded-full border border-line bg-surface-2/70 px-2.5 py-1 text-[12px] font-medium text-body transition hover:border-line-2 hover:text-ink"
            >
              {alt.name}
            </a>
          ))}
        </div>
      </div>

      {/* 4. List your app with AI */}
      <div className="relative overflow-hidden rounded-2xl bg-accent p-5 text-white shadow-sm">
        <SubmitMascotIcon className="pointer-events-none absolute -right-2 -bottom-3 h-20 w-20 opacity-90 rotate-[-10deg]" />
        <div className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-2.5 py-0.5 text-[11px] font-semibold">
          <SubmitMascotIcon className="h-3.5 w-3.5 shrink-0" />
          <span>Agent-Ready Directory</span>
        </div>
        <h3 className="mt-3 text-[16px] font-bold tracking-tight">
          List your app with AI
        </h3>
        <p className="mt-1.5 max-w-[26ch] text-[12.5px] leading-relaxed text-white/85">
          Use our `llms.txt` and `ai.txt` metadata specs or submit directly in under 60 seconds.
        </p>
        <div className="mt-4 flex items-center gap-2">
          <Link
            href="/submit"
            data-ml-goal="signup_click"
            className="inline-flex items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-[12.5px] font-semibold text-zinc-950 transition hover:bg-white/90"
          >
            <span>Submit app</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
          <a
            href="https://pickmacapps.store/llms.txt"
            className="rounded-full border border-white/30 px-3 py-1.5 text-[12px] font-medium text-white hover:bg-white/10"
          >
            llms.txt
          </a>
        </div>
      </div>

    </aside>
  );
}
