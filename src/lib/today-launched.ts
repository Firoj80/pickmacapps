import { sortAppsByDofollowPriority, type AppItem } from "@/lib/catalog-types";

export const TODAY_LAUNCHED_LIMIT = 7;
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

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
