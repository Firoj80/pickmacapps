import type { SupabaseClient } from "@supabase/supabase-js";

export const FEATURED_MAX_SLOTS = 3;

export interface FeaturedSlotInfo {
  slotNumber: 1 | 2 | 3;
  nextOpenDate: string; // YYYY-MM-DD
  nextOpenLabel: string; // e.g. "Jan 12, 2027"
  isOpenNow: boolean;
}

export interface FeaturedAvailability {
  maxSlots: number;
  activeNowCount: number;
  openNowCount: number;
  nextAvailableDate: string; // YYYY-MM-DD
  nextAvailableLabel: string;
  slots: FeaturedSlotInfo[];
}

interface FeaturedWindow {
  id: string;
  startMs: number;
  endMs: number;
}

const DAY_MS = 86_400_000;

function toUtcDateString(ms: number): string {
  return new Date(ms).toISOString().slice(0, 10);
}

function utcStartOfDayMs(isoDate: string): number {
  return Date.parse(`${isoDate}T00:00:00.000Z`);
}

function formatUtcLabel(isoDate: string): string {
  const ms = utcStartOfDayMs(isoDate);
  if (!Number.isFinite(ms)) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(ms));
}

function computeSlotEnds(windows: FeaturedWindow[], nowMs: number): [number, number, number] {
  const todayStartMs = utcStartOfDayMs(toUtcDateString(nowMs));
  // Sort chronologically so each booking greedily occupies the earliest-freeing slot
  const sorted = [...windows]
    .filter((w) => w.endMs > todayStartMs)
    .sort((a, b) => a.startMs - b.startMs || a.endMs - b.endMs);

  const slotEnds: [number, number, number] = [todayStartMs, todayStartMs, todayStartMs];

  for (const w of sorted) {
    // Pick the slot that becomes free soonest
    let minIdx = 0;
    if (slotEnds[1] < slotEnds[minIdx]) minIdx = 1;
    if (slotEnds[2] < slotEnds[minIdx]) minIdx = 2;

    slotEnds[minIdx] = Math.max(slotEnds[minIdx], w.endMs);
  }

  return slotEnds;
}

async function fetchFeaturedWindows(
  db: SupabaseClient,
  excludeAppId?: string,
  tier?: "week" | "month",
): Promise<FeaturedWindow[]> {
  const nowIso = new Date().toISOString();
  const { data } = await db
    .from("apps")
    .select("id, featured_at, featured_until, editor_choice, featured_source, featured_slot_tier")
    .eq("status", "published")
    .or("editor_choice.eq.true,featured_source.not.is.null")
    .gt("featured_until", nowIso);

  const nowMs = Date.now();
  const windows: FeaturedWindow[] = [];
  for (const row of data ?? []) {
    const id = String(row.id);
    if (excludeAppId && id === excludeAppId) continue;
    const rowTier = row.featured_slot_tier === "week" ? "week" : "month";
    if (tier && rowTier !== tier) continue;
    const endMs = row.featured_until ? Date.parse(String(row.featured_until)) : Number.NaN;
    if (!Number.isFinite(endMs) || endMs <= nowMs) continue;
    const rawStartMs = row.featured_at ? Date.parse(String(row.featured_at)) : nowMs;
    const startMs = Number.isFinite(rawStartMs) ? rawStartMs : nowMs;
    windows.push({ id, startMs, endMs });
  }
  return windows;
}

export async function getFeaturedSlotAvailability(
  db: SupabaseClient,
  excludeAppId?: string,
  tier?: "week" | "month",
): Promise<FeaturedAvailability> {
  const nowMs = Date.now();
  const todayStr = toUtcDateString(nowMs);
  const windows = await fetchFeaturedWindows(db, excludeAppId, tier);

  const activeNowCount = windows.filter((w) => w.startMs <= nowMs && w.endMs > nowMs).length;
  const openNowCount = Math.max(0, FEATURED_MAX_SLOTS - activeNowCount);

  const slotEnds = computeSlotEnds(windows, nowMs);
  const slots: FeaturedSlotInfo[] = slotEnds
    .map((endMs, idx) => {
      const candidateDate = toUtcDateString(endMs);
      const nextOpenDate = candidateDate < todayStr ? todayStr : candidateDate;
      return {
        slotNumber: (idx + 1) as 1 | 2 | 3,
        nextOpenDate,
        nextOpenLabel: formatUtcLabel(nextOpenDate),
        isOpenNow: nextOpenDate <= todayStr,
      };
    })
    .sort((a, b) => a.nextOpenDate.localeCompare(b.nextOpenDate));

  const nextAvailableDate = slots[0]?.nextOpenDate ?? todayStr;

  return {
    maxSlots: FEATURED_MAX_SLOTS,
    activeNowCount: Math.min(FEATURED_MAX_SLOTS, activeNowCount),
    openNowCount,
    nextAvailableDate,
    nextAvailableLabel: formatUtcLabel(nextAvailableDate),
    slots,
  };
}

/**
 * Checks whether fewer than 3 Featured apps overlap on ANY day in [startDate, startDate + durationDays) in UTC.
 */
export async function canBookFeaturedWindow(
  db: SupabaseClient,
  startDate: string,
  durationDays: number,
  excludeAppId?: string,
  tier?: "week" | "month",
): Promise<{ ok: boolean; peakCount: number }> {
  const startMs = utcStartOfDayMs(startDate);
  if (!Number.isFinite(startMs)) return { ok: false, peakCount: FEATURED_MAX_SLOTS };
  const windows = await fetchFeaturedWindows(db, excludeAppId, tier);

  let peakCount = 0;
  for (let d = 0; d < durationDays; d++) {
    const dayStart = startMs + d * DAY_MS;
    const dayEnd = dayStart + DAY_MS;
    const count = windows.filter((w) => w.startMs < dayEnd && w.endMs > dayStart).length;
    if (count > peakCount) peakCount = count;
    if (count >= FEATURED_MAX_SLOTS) {
      return { ok: false, peakCount };
    }
  }
  return { ok: true, peakCount };
}
