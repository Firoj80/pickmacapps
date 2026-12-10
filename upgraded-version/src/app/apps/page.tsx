import type { Metadata } from "next";
import { cacheLife, cacheTag } from "next/cache";
import { getHomepageData } from "@/lib/catalog";
import { sortAppsByDofollowAndNewest, type AppItem } from "@/lib/catalog-types";
import { AskAiSection } from "@/components/ask-ai";
import { DirectoryAppCard } from "@/components/app-cards";

export const metadata: Metadata = {
  title: "Mac apps — PickMacApps",
  description: "Every Mac app listed on PickMacApps, with badge-verified apps shown first.",
};

interface AppGroup {
  key: string;
  label: string;
  apps: AppItem[];
}

async function getCurrentDirectoryTime(): Promise<number> {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });

  return Date.now();
}

function groupAppsChronologically(apps: AppItem[], nowMs: number): AppGroup[] {
  const sorted = [...apps].sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime(),
  );

  const thisWeek: AppItem[] = [];
  const lastWeek: AppItem[] = [];
  const monthBuckets = new Map<string, { label: string; apps: AppItem[] }>();

  const DAY_MS = 24 * 60 * 60 * 1000;

  for (const app of sorted) {
    const createdMs = new Date(app.createdAt).getTime();
    const diffDays = Number.isFinite(createdMs) ? (nowMs - createdMs) / DAY_MS : 999;

    if (diffDays >= 0 && diffDays < 7) {
      thisWeek.push(app);
    } else if (diffDays >= 7 && diffDays < 14) {
      lastWeek.push(app);
    } else {
      const date = Number.isFinite(createdMs) ? new Date(createdMs) : new Date(nowMs);
      const key = `${date.getUTCFullYear()}-${String(date.getUTCMonth() + 1).padStart(2, "0")}`;
      const label = date.toLocaleDateString("en-US", {
        month: "long",
        year: "numeric",
        timeZone: "UTC",
      });
      const existing = monthBuckets.get(key);
      if (existing) {
        existing.apps.push(app);
      } else {
        monthBuckets.set(key, { label, apps: [app] });
      }
    }
  }

  const groups: AppGroup[] = [];
  if (thisWeek.length > 0) {
    groups.push({
      key: "this-week",
      label: "This week",
      apps: sortAppsByDofollowAndNewest(thisWeek),
    });
  }
  if (lastWeek.length > 0) {
    groups.push({
      key: "last-week",
      label: "Last week",
      apps: sortAppsByDofollowAndNewest(lastWeek),
    });
  }
  for (const [key, bucket] of monthBuckets.entries()) {
    groups.push({
      key,
      label: bucket.label,
      apps: sortAppsByDofollowAndNewest(bucket.apps),
    });
  }

  return groups;
}

async function AppsDirectoryContent() {
  "use cache";
  cacheLife({ stale: 60, revalidate: 60, expire: 3600 });
  cacheTag("catalog-apps");

  const data = await getHomepageData();
  const groups = groupAppsChronologically(data.apps, await getCurrentDirectoryTime());

  return (
    <>
      {/* Header */}
      <div className="max-w-2xl">
        <h1 className="text-[34px] font-bold tracking-[-0.03em] text-ink sm:text-[40px]">
          Mac apps
        </h1>
        <p className="mt-2.5 text-[15.5px] leading-relaxed text-muted">
          Badge-verified apps appear first, with newer listings first within each group. {data.apps.length} apps listed.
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

      {/* Chronological Sections: This week -> Last week -> Month Year */}
      <div className="mt-10 space-y-12">
        {groups.map((group) => (
          <section key={group.key} aria-labelledby={`group-${group.key}`}>
            <div className="flex items-baseline gap-2.5">
              <h2
                id={`group-${group.key}`}
                className="text-[20px] font-bold tracking-tight text-ink"
              >
                {group.label}
              </h2>
              <span className="text-[13px] font-medium text-muted">
                {group.apps.length} {group.apps.length === 1 ? "app" : "apps"}
              </span>
            </div>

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
