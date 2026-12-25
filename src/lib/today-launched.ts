import { sortAppsByDofollowPriority, type AppItem } from "@/lib/catalog-types";

export const TODAY_LAUNCHED_LIMIT = 7;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;
const DAY_MS = 86_400_000;

export function toIstDateString(value: string | number): string {
  const ms = typeof value === "number" ? value : Date.parse(value);
  if (!Number.isFinite(ms)) return "";
  return new Date(ms + IST_OFFSET_MS).toISOString().slice(0, 10);
}

export function formatIstShortDate(value: string | number): string {
  const ms = typeof value === "number" ? value : Date.parse(value);
  if (!Number.isFinite(ms)) return "";
  return new Intl.DateTimeFormat("en-US", {
    weekday: "long",
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(ms));
}

export function splitTodayLaunched(
  apps: AppItem[],
  nowMs = Date.now(),
): { todayApps: AppItem[]; remainingApps: AppItem[]; todayLabel: string } {
  const todayIst = toIstDateString(nowMs);
  const approvedToday = sortAppsByDofollowPriority(
    apps.filter((app) => toIstDateString(app.createdAt) === todayIst),
  );
  const todayApps = approvedToday.slice(0, TODAY_LAUNCHED_LIMIT);
  const todayIds = new Set(todayApps.map((app) => app.id));
  const remainingApps = apps.filter((app) => !todayIds.has(app.id));

  return {
    todayApps,
    remainingApps,
    todayLabel: formatIstShortDate(nowMs),
  };
}

export type LaunchTabKey = "today" | "yesterday" | "this-week" | "last-week";

export interface LaunchTabBucket {
  key: LaunchTabKey;
  label: string;
  heading: string;
  subtitle: string;
  apps: AppItem[];
}

export function groupHomepageLaunchTabs(
  apps: AppItem[],
  nowMs = Date.now(),
): LaunchTabBucket[] {
  const todayIst = toIstDateString(nowMs);
  const yesterdayIst = toIstDateString(nowMs - DAY_MS);

  const todayAll = sortAppsByDofollowPriority(
    apps.filter((app) => toIstDateString(app.createdAt) === todayIst),
  );
  const todayApps = todayAll.slice(0, TODAY_LAUNCHED_LIMIT);
  const todayOverflow = todayAll.slice(TODAY_LAUNCHED_LIMIT);
  const todayIds = new Set(todayApps.map((app) => app.id));

  const yesterdayApps = sortAppsByDofollowPriority(
    apps.filter(
      (app) => !todayIds.has(app.id) && toIstDateString(app.createdAt) === yesterdayIst,
    ),
  );
  const yesterdayIds = new Set(yesterdayApps.map((app) => app.id));

  const isWithinDays = (app: AppItem, minDays: number, maxDays: number) => {
    const ms = Date.parse(app.createdAt);
    if (!Number.isFinite(ms)) return false;
    const ageDays = (nowMs - ms) / DAY_MS;
    return ageDays >= minDays && ageDays < maxDays;
  };

  const thisWeekRaw = [
    ...todayOverflow,
    ...apps.filter(
      (app) =>
        !todayIds.has(app.id) &&
        !yesterdayIds.has(app.id) &&
        isWithinDays(app, 0, 7),
    ),
  ];
  const thisWeekIds = new Set(thisWeekRaw.map((app) => app.id));
  const thisWeekApps = sortAppsByDofollowPriority(thisWeekRaw);

  let lastWeekApps = sortAppsByDofollowPriority(
    apps.filter(
      (app) =>
        !todayIds.has(app.id) &&
        !yesterdayIds.has(app.id) &&
        !thisWeekIds.has(app.id) &&
        isWithinDays(app, 7, 14),
    ),
  );

  // If no apps sit strictly in days 7–14, fall back to the newest older listings
  // so the "Last week" tab still shows fresh discovery apps instead of an empty state.
  if (lastWeekApps.length === 0) {
    lastWeekApps = sortAppsByDofollowPriority(
      apps.filter(
        (app) =>
          !todayIds.has(app.id) &&
          !yesterdayIds.has(app.id) &&
          !thisWeekIds.has(app.id),
      ),
    ).slice(0, 20);
  }

  return [
    {
      key: "today",
      label: "Today",
      heading: "Top Mac Apps Launching Today",
      subtitle: formatIstShortDate(nowMs),
      apps: todayApps,
    },
    {
      key: "yesterday",
      label: "Yesterday",
      heading: "Yesterday's Launches",
      subtitle: formatIstShortDate(nowMs - DAY_MS),
      apps: yesterdayApps,
    },
    {
      key: "this-week",
      label: "This week",
      heading: "Launched This Week",
      subtitle: "Last 7 days",
      apps: thisWeekApps,
    },
    {
      key: "last-week",
      label: "Last week",
      heading: "Launched Last Week",
      subtitle: "Previous week",
      apps: lastWeekApps,
    },
  ];
}
