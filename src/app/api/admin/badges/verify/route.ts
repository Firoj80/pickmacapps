import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { isAdminUser } from "@/lib/admin-auth";
import { checkBadgeOnWebsite } from "@/lib/badge-check";

interface AppRow {
  id: string;
  website: string | null;
  check_badge: boolean | null;
  is_verified: boolean | null;
}

/**
 * Admin bulk badge sync, one batch per request.
 *
 * Body: { offset?: number, limit?: number } (limit default 200, max 500).
 * For every published app in the batch whose website is reachable, the
 * blue badge is set to exactly what the site currently shows: granted
 * when a dofollow pickmacapps.store badge link exists, revoked when it
 * does not. Unreachable sites are left untouched. Featured/golden
 * badges are never modified. Call repeatedly with nextOffset until
 * done=true.
 */
export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }
  if (!isAdminUser(user)) {
    return NextResponse.json({ error: "Admin only." }, { status: 403 });
  }

  const db = createSupabaseServiceClient();
  if (!db) {
    return NextResponse.json({ error: "Server-side badge updates are not configured." }, { status: 500 });
  }
  const serviceDb = db;

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const limit = Math.min(500, Math.max(1, Math.floor(Number(body.limit) || 200)));
  const offset = Math.max(0, Math.floor(Number(body.offset) || 0));

  const { count: total, error: countError } = await db
    .from("apps")
    .select("id", { count: "exact", head: true })
    .eq("status", "published");
  if (countError) {
    return NextResponse.json({ error: countError.message }, { status: 500 });
  }

  const { data: rows, error } = await db
    .from("apps")
    .select("id, website, check_badge, is_verified")
    .eq("status", "published")
    .order("id", { ascending: true })
    .range(offset, offset + limit - 1);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  const apps = (rows ?? []) as AppRow[];
  const summary = { granted: 0, revoked: 0, unchanged: 0, unreachable: 0, corrected: 0 };
  let cursor = 0;
  const concurrency = 8;

  async function processApp(app: AppRow): Promise<void> {
    const website = String(app.website || "").trim();
    if (!website) {
      summary.unreachable += 1;
      return;
    }

    const { reachable, found } = await checkBadgeOnWebsite(website);
    if (!reachable) {
      summary.unreachable += 1;
      return;
    }

    const currentlyBlue = Boolean(app.check_badge || app.is_verified);
    const flagsConsistent = Boolean(app.check_badge) === found && Boolean(app.is_verified) === found;

    if (found === currentlyBlue && flagsConsistent) {
      summary.unchanged += 1;
      return;
    }

    const { error: appUpdateError } = await serviceDb
      .from("apps")
      .update({ check_badge: found, is_verified: found })
      .eq("id", app.id);
    if (appUpdateError) {
      console.error(`Badge sync failed for app ${app.id}:`, appUpdateError.message);
      summary.unreachable += 1;
      return;
    }

    await serviceDb
      .from("submissions")
      .update({ badge_ok: found, updated_at: new Date().toISOString() })
      .eq("id", app.id)
      .then(
        () => undefined,
        () => undefined,
      );

    if (found && !currentlyBlue) summary.granted += 1;
    else if (!found && currentlyBlue) summary.revoked += 1;
    else summary.corrected += 1;
  }

  async function worker(): Promise<void> {
    while (cursor < apps.length) {
      const app = apps[cursor];
      cursor += 1;
      await processApp(app);
    }
  }

  await Promise.all(Array.from({ length: Math.min(concurrency, apps.length || 1) }, () => worker()));

  const nextOffset = offset + apps.length;
  const totalApps = total ?? 0;
  if (summary.granted > 0 || summary.revoked > 0 || summary.corrected > 0) {
    revalidateTag("catalog-apps", { expire: 0 });
  }

  return NextResponse.json({
    ok: true,
    total: totalApps,
    processed: apps.length,
    offset,
    limit,
    nextOffset,
    done: nextOffset >= totalApps,
    ...summary,
  });
}
