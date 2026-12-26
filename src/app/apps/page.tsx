import type { Metadata } from "next";
import { getHomepageData } from "@/lib/catalog";
import { getLaunchPlanPrices } from "@/lib/dodo";
import { applyPromoDiscountCents, getPromoOffer } from "@/lib/site-metrics";
import { sortAppsByDofollowPriority, type AppItem } from "@/lib/catalog-types";
import { splitTodayLaunched } from "@/lib/today-launched";
import { AskAiSection } from "@/components/ask-ai";
import { DirectoryAppCard } from "@/components/app-cards";
import { SponsorsCard } from "@/components/sponsors-card";

export const metadata: Metadata = {
  title: "Mac apps",
  description: "Every Mac app listed on PickMacApps, with Featured & Fast Track apps shown first.",
  alternates: { canonical: "/apps" },
  openGraph: {
    title: "Mac apps | PickMacApps",
    description: "Every Mac app listed on PickMacApps, with Featured & Fast Track apps shown first.",
    url: "/apps",
    images: [{ url: "/api/og?type=apps", width: 1200, height: 630, alt: "Mac apps on PickMacApps" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Mac apps | PickMacApps",
    description: "Every Mac app listed on PickMacApps, with Featured & Fast Track apps shown first.",
    images: ["/api/og?type=apps"],
  },
};

export const revalidate = 3600;

interface AppGroup {
  key: string;
  label: string;
  subtitle?: string;
  apps: AppItem[];
}

function groupAppsChronologically(apps: AppItem[]): AppGroup[] {
  // "Today Launched" takes up to 7 apps approved today (UTC), sorted
  // Golden Badge → Fast Track → Free. Overflow (#8+) and earlier days
  // continue cleanly into "This week", "Last week", and "November 2026".
  const nowMs = Date.now();
  const DAY_MS = 24 * 60 * 60 * 1000;
  const { todayApps, remainingApps, todayLabel } = splitTodayLaunched(apps, nowMs);

  const isNewThisWeek = (app: AppItem) => {
    const createdMs = new Date(app.createdAt).getTime();
    return Number.isFinite(createdMs) && nowMs - createdMs < 7 * DAY_MS;
  };

  const isFeaturedApp = (app: AppItem) =>
    Boolean(app.editorChoice || app.featured || app.hasPaidBacklink);

  const isPriorityOrRecent = (app: AppItem) =>
    isFeaturedApp(app) || Boolean(app.isFastTrack) || isNewThisWeek(app);

  const thisWeekApps = remainingApps.filter(isPriorityOrRecent);
  const older = remainingApps
    .filter((app) => !isPriorityOrRecent(app))
    .sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
    );

  const lastWeekCount = Math.ceil(older.length * 0.3);
  const lastWeekApps = older.slice(0, lastWeekCount);
  const novemberApps = older.slice(lastWeekCount);

  const groups: AppGroup[] = [];
  if (todayApps.length > 0) {
    groups.push({
      key: "today-launched",
      label: "Top Mac Apps Launching Today",
      subtitle: todayLabel,
      apps: todayApps,
    });
  }
  if (thisWeekApps.length > 0) {
    groups.push({
      key: "this-week",
      label: "This week",
      apps: sortAppsByDofollowPriority(thisWeekApps),
    });
  }
  if (lastWeekApps.length > 0) {
    groups.push({
      key: "last-week",
      label: "Last week",
      apps: sortAppsByDofollowPriority(lastWeekApps),
    });
  }
  if (novemberApps.length > 0) {
    groups.push({
      key: "november-2026",
      label: "November 2026",
      apps: sortAppsByDofollowPriority(novemberApps),
    });
  }

  return groups;
}

async function AppsDirectoryContent() {
  const [data, launchPrices, promoOffer] = await Promise.all([
    getHomepageData(),
    getLaunchPlanPrices().catch(() => []),
    getPromoOffer(),
  ]);
  const groups = groupAppsChronologically(data.apps);
  const monthRaw = launchPrices.find((p) => p.plan === "month")?.priceCents;
  const monthlyPrice =
    typeof monthRaw === "number"
      ? `$${Math.round(applyPromoDiscountCents(monthRaw, promoOffer).finalCents / 100)}`
      : undefined;

  return (
    <>
      {/* Header */}
      <div className="max-w-2xl">
        <h1 className="text-[34px] font-bold tracking-[-0.03em] text-ink sm:text-[40px]">
          Mac apps
        </h1>
        <p className="mt-2.5 text-[15.5px] leading-relaxed text-muted">
          Featured &amp; Fast Track apps appear first, with newer listings first within each group. {data.apps.length} apps listed.
        </p>

        {/* Reusable Inline ASK AI / Markdown Strip */}
        <div className="mt-5">
          <AskAiSection
            variant="inline"
            prompt="Summarize the Mac apps listed on https://pickmacapps.store/apps and highlight the standout recent releases."
            markdownHref="https://pickmacapps.store/llms-full.txt"
          />
        </div>
      </div>

      {/* Horizontal Progressive Sponsors Row (Weekly + Monthly together, 3+3 cap) */}
      <SponsorsCard
        featuredApps={data.featuredApps.slice(0, 6)}
        monthlyPrice={monthlyPrice}
        plan="month"
        maxSlots={Math.max(3, Math.min(6, data.featuredApps.length))}
        layout="horizontal"
        progressive
        className="mt-8"
      />

      {/* Curated sections: Today Launched (max 7) -> This week -> Last week -> November 2026 */}
      <div className="mt-10 space-y-12">
        {groups.map((group) => (
          <section key={group.key} aria-labelledby={`group-${group.key}`}>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2
                id={`group-${group.key}`}
                className="text-[20px] font-bold tracking-tight text-ink"
              >
                {group.label}
              </h2>
              {group.key !== "today-launched" && (
                <span className="text-[13px] font-medium text-muted">
                  {group.apps.length} {group.apps.length === 1 ? "app" : "apps"}
                </span>
              )}
            </div>
            {group.subtitle && (
              <p className="mt-1 text-[13.5px] text-muted">
                {group.subtitle} · Featured &amp; Fast Track apps shown first.
              </p>
            )}

            <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {group.apps.map((app) => (
                <DirectoryAppCard key={app.slug} app={app} />
              ))}
            </div>
          </section>
        ))}
      </div>
    </>
  );
}

export default function AppsPage() {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-10 pb-16 sm:px-6 sm:pt-14 lg:px-8">
      <AppsDirectoryContent />
    </main>
  );
}
