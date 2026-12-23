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
const IST_OFFSET_MS = 5.5 * 60 * 60 * 1000;

function toIstDateString(ms: number): string {
  return new Date(ms + IST_OFFSET_MS).toISOString().slice(0, 10);
}

function istStartOfDayMs(isoDate: string): number {
  const utcMidnight = Date.parse(`${isoDate}T00:00:00.000Z`);
  return utcMidnight - IST_OFFSET_MS;
}

function formatIstLabel(isoDate: string): string {
  const ms = istStartOfDayMs(isoDate);
  if (!Number.isFinite(ms)) return isoDate;
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(new Date(ms));
}

function computeSlotEnds(windows: FeaturedWindow[], nowMs: number): [number, number, number] {
  const todayStartMs = istStartOfDayMs(toIstDateString(nowMs));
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

    const effectiveStart = Math.max(w.startMs, slotEnds[minIdx]);
    const duration = Math.max(DAY_MS, w.endMs - w.startMs);
    const effectiveEnd = w.startMs >= slotEnds[minIdx] ? w.endMs : effectiveStart + duration;
    slotEnds[minIdx] = Math.max(slotEnds[minIdx], effectiveEnd);
  }

  return slotEnds;
}

async function fetchFeaturedWindows(
  db: SupabaseClient,
  excludeAppId?: string,
): Promise<FeaturedWindow[]> {
  const nowIso = new Date().toISOString();
  const { data } = await db
    .from("apps")
    .select("id, featured_at, featured_until, editor_choice, featured_source")
    .eq("status", "published")
    .or("editor_choice.eq.true,featured_source.not.is.null")
    .gt("featured_until", nowIso);

  const nowMs = Date.now();
  const windows: FeaturedWindow[] = [];
  for (const row of data ?? []) {
    const id = String(row.id);
    if (excludeAppId && id === excludeAppId) continue;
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
): Promise<FeaturedAvailability> {
  const nowMs = Date.now();
  const todayStr = toIstDateString(nowMs);
  const windows = await fetchFeaturedWindows(db, excludeAppId);

  const activeNowCount = windows.filter((w) => w.startMs <= nowMs && w.endMs > nowMs).length;
  const openNowCount = Math.max(0, FEATURED_MAX_SLOTS - activeNowCount);

  const slotEnds = computeSlotEnds(windows, nowMs);
  const slots: FeaturedSlotInfo[] = slotEnds
    .map((endMs, idx) => {
      const candidateDate = toIstDateString(endMs);
      const nextOpenDate = candidateDate < todayStr ? todayStr : candidateDate;
      return {
        slotNumber: (idx + 1) as 1 | 2 | 3,
        nextOpenDate,
        nextOpenLabel: formatIstLabel(nextOpenDate),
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
    nextAvailableLabel: formatIstLabel(nextAvailableDate),
    slots,
  };
}

/**
 * Checks whether fewer than 3 Featured apps overlap on ANY day in [startDate, startDate + durationDays) in IST.
 */
export async function canBookFeaturedWindow(
  db: SupabaseClient,
  startDate: string,
  durationDays: number,
  excludeAppId?: string,
): Promise<{ ok: boolean; peakCount: number }> {
  const startMs = istStartOfDayMs(startDate);
  if (!Number.isFinite(startMs)) return { ok: false, peakCount: FEATURED_MAX_SLOTS };
  const windows = await fetchFeaturedWindows(db, excludeAppId);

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
