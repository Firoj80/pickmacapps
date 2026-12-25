import type { SupabaseClient } from "@supabase/supabase-js";

export const FREE_QUEUE_DAILY_LIMIT = 3;
export const FREE_QUEUE_START_DATE = "2026-12-25";

export function getQueueAnchorDate(): string {
  const today = new Date().toISOString().slice(0, 10);
  return today > FREE_QUEUE_START_DATE ? today : FREE_QUEUE_START_DATE;
}

export function addUtcDays(isoDate: string, days: number): string {
  const ms = Date.parse(`${isoDate}T00:00:00.000Z`);
  if (!Number.isFinite(ms)) return FREE_QUEUE_START_DATE;
  return new Date(ms + days * 86_400_000).toISOString().slice(0, 10);
}

export function formatScheduledDateLabel(raw: string | null | undefined): string {
  if (!raw) return "";
  const ms = Date.parse(raw);
  if (!Number.isFinite(ms)) return "";
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(ms));
}

export function daysUntilScheduledDate(raw: string | null | undefined): number {
  if (!raw) return 0;
  const targetMs = Date.parse(`${raw.slice(0, 10)}T00:00:00.000Z`);
  const todayMs = Date.parse(`${new Date().toISOString().slice(0, 10)}T00:00:00.000Z`);
  if (!Number.isFinite(targetMs) || !Number.isFinite(todayMs)) return 0;
  return Math.max(0, Math.round((targetMs - todayMs) / 86_400_000));
}

export async function repackFreeQueue(db: SupabaseClient): Promise<number> {
  const { data, error } = await db.rpc("repack_free_submission_queue", {
    p_start_date: FREE_QUEUE_START_DATE,
  });
  if (error) {
    console.error("Failed to repack free submission queue:", error.message);
    return 0;
  }
  return typeof data === "number" ? data : 0;
}

export interface FreeQueueSlotInfo {
  nextDate: string;
  nextDateLabel: string;
  queuedCount: number;
  remainingOnDate: number;
}

export async function getNextFreeSlotInfo(db: SupabaseClient): Promise<FreeQueueSlotInfo> {
  const anchor = getQueueAnchorDate();
  const nextAnchorDay = addUtcDays(anchor, 1);

  const [{ count: queuedRaw }, { count: approvedTodayRaw }] = await Promise.all([
    db
      .from("submissions")
      .select("id", { count: "exact", head: true })
      .eq("submission_tier", "free")
      .in("status", ["pending", "scheduled"])
      .or(`scheduled_for.is.null,scheduled_for.gte.${anchor}T00:00:00.000Z`),
    db
      .from("submissions")
      .select("id", { count: "exact", head: true })
      .eq("submission_tier", "free")
      .eq("status", "approved")
      .gte("scheduled_for", `${anchor}T00:00:00.000Z`)
      .lt("scheduled_for", `${nextAnchorDay}T00:00:00.000Z`),
  ]);

  const queuedCount = queuedRaw ?? 0;
  const approvedTodayOffset = Math.min(FREE_QUEUE_DAILY_LIMIT, approvedTodayRaw ?? 0);
  const totalOffset = approvedTodayOffset + queuedCount;
  const dayOffset = Math.floor(totalOffset / FREE_QUEUE_DAILY_LIMIT);
  const usedOnDate = totalOffset % FREE_QUEUE_DAILY_LIMIT;
  const nextDate = addUtcDays(anchor, dayOffset);

  return {
    nextDate,
    nextDateLabel: formatScheduledDateLabel(`${nextDate}T00:00:00.000Z`),
    queuedCount,
    remainingOnDate: FREE_QUEUE_DAILY_LIMIT - usedOnDate,
  };
}
