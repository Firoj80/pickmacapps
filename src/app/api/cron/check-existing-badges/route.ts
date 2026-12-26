import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { checkBadgeOnWebsite } from "@/lib/badge-check";

const GRACE_DAYS = 30;
const DAY_MS = 86_400_000;

export async function POST(request: Request) {
  const cronSecret = process.env.CRON_SECRET?.trim();
  if (!cronSecret) {
    return NextResponse.json({ error: "CRON_SECRET is not configured" }, { status: 500 });
  }
  const auth = request.headers.get("authorization")?.trim();
  if (auth !== `Bearer ${cronSecret}`) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const db = createSupabaseServiceClient();
  if (!db) {
    return NextResponse.json({ error: "Service client unavailable" }, { status: 500 });
  }

  // Any app that has EVER been in featured_orders is permanently exempt from badge checks.
  const { data: featuredOrders } = await db
    .from("featured_orders")
    .select("app_id");
  const everFeaturedIds = new Set(
    (featuredOrders ?? []).map((o) => String(o.app_id)).filter(Boolean),
  );

  const { data: candidates, error } = await db
    .from("apps")
    .select(
      "id, name, slug, website, user_id, editor_choice, featured_source, featured_slot_tier, is_fast_track, no_badge_paid_at, badge_status, badge_misses, badge_grace_until, badge_checked_at",
    )
    .eq("status", "published")
    .not("user_id", "is", null)
    .is("no_badge_paid_at", null)
    .is("featured_source", null)
    .is("featured_slot_tier", null)
    .order("badge_checked_at", { ascending: true, nullsFirst: true })
    .limit(50);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const nowMs = Date.now();
  const nowIso = new Date(nowMs).toISOString();
  const stats = {
    checked: 0,
    verified: 0,
    missing: 0,
    exempt: 0,
    unreachable: 0,
    unpublished: 0,
  };

  for (const row of candidates ?? []) {
    const appId = String(row.id);
    // Permanent exemption check for ever-featured or legacy Fast Track apps.
    if (
      everFeaturedIds.has(appId) ||
      Boolean(row.editor_choice) ||
      Boolean(row.is_fast_track) ||
      row.featured_source !== null ||
      row.featured_slot_tier !== null ||
      row.no_badge_paid_at !== null
    ) {
      stats.exempt += 1;
      if (row.badge_status !== "exempt") {
        await db
          .from("apps")
          .update({ badge_status: "exempt", badge_grace_until: null, updated_at: nowIso })
          .eq("id", appId);
      }
      continue;
    }

    const website = String(row.website || "").trim();
    if (!website) continue;

    stats.checked += 1;
    const result = await checkBadgeOnWebsite(website);

    if (!result.reachable) {
      stats.unreachable += 1;
      await db
        .from("apps")
        .update({
          badge_checked_at: nowIso,
          badge_detail: "unreachable",
          updated_at: nowIso,
        })
        .eq("id", appId);
      continue;
    }

    if (result.found) {
      stats.verified += 1;
      await db
        .from("apps")
        .update({
          badge_status: "verified",
          badge_misses: 0,
          badge_grace_until: null,
          badge_checked_at: nowIso,
          badge_detail: "dofollow badge verified",
          check_badge: true,
          updated_at: nowIso,
        })
        .eq("id", appId);
      continue;
    }

    stats.missing += 1;
    const existingGrace = row.badge_grace_until ? Date.parse(String(row.badge_grace_until)) : Number.NaN;
    const graceMs = Number.isFinite(existingGrace)
      ? existingGrace
      : nowMs + GRACE_DAYS * DAY_MS;
    const graceIso = new Date(graceMs).toISOString();
    const expired = nowMs > graceMs;

    await db
      .from("apps")
      .update({
        badge_status: "missing",
        badge_misses: (typeof row.badge_misses === "number" ? row.badge_misses : 0) + 1,
        badge_grace_until: graceIso,
        badge_checked_at: nowIso,
        badge_detail: "missing dofollow badge",
        check_badge: false,
        ...(expired ? { status: "unpublished" } : {}),
        updated_at: nowIso,
      })
      .eq("id", appId);

    if (expired) {
      stats.unpublished += 1;
      revalidateTag("catalog-apps", { expire: 0 });
      if (row.slug) revalidatePath(`/apps/${String(row.slug)}`);
    }
  }

  revalidatePath("/dashboard");
  return NextResponse.json({ ok: true, ...stats });
}
