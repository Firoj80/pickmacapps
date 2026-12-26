import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { getListingAccess } from "@/lib/listing-access";
import { checkBadgeOnWebsite } from "@/lib/badge-check";

/**
 * Single-app badge check from the editor. The blue badge mirrors reality:
 * found (dofollow badge link on the app's website) grants it, reachable
 * but missing revokes it, and an unreachable site changes nothing.
 */
export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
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

  const readDb = createSupabaseServiceClient() ?? supabase;
  const [{ data: sub }, { data: app }] = await Promise.all([
    readDb
      .from("submissions")
      .select("id, user_id, email, website, app_name")
      .eq("id", id)
      .maybeSingle(),
    readDb.from("apps").select("id, user_id, website").eq("id", id).maybeSingle(),
  ]);

  if (!sub && !app) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  if (!getListingAccess(user, sub, app).canEdit) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const targetUrl = String(sub?.website || app?.website || "").trim();
  if (!targetUrl) {
    return NextResponse.json(
      { ok: false, found: false, error: "Add your website URL first." },
      { status: 400 },
    );
  }

  const { reachable, found } = await checkBadgeOnWebsite(targetUrl);

  if (!reachable) {
    return NextResponse.json({
      ok: false,
      found: false,
      error: `Could not reach ${targetUrl}. Make sure the site is online and publicly accessible.`,
    });
  }

  const serviceClient = createSupabaseServiceClient();
  if (!serviceClient) {
    return NextResponse.json(
      { error: "Server-side badge updates are not configured." },
      { status: 500 },
    );
  }

  if (sub) {
    const { error: submissionUpdateError } = await serviceClient
      .from("submissions")
      .update({ badge_ok: found, updated_at: new Date().toISOString() })
      .eq("id", id);
    if (submissionUpdateError) {
      console.error("Unable to save submission badge status:", submissionUpdateError.message);
      return NextResponse.json({ error: "Unable to update badge status." }, { status: 500 });
    }
  }

  if (app) {
    const nowIso = new Date().toISOString();
    const { error: appUpdateError } = await serviceClient
      .from("apps")
      .update({
        check_badge: found,
        badge_checked_at: nowIso,
        ...(found
          ? {
              badge_status: "verified",
              badge_misses: 0,
              badge_grace_until: null,
              status: "published",
              badge_detail: "dofollow badge verified",
            }
          : {
              badge_detail: "missing dofollow badge",
            }),
        updated_at: nowIso,
      })
      .eq("id", id);
    if (appUpdateError) {
      console.error("Unable to update published app badge status:", appUpdateError.message);
      return NextResponse.json({ error: "Unable to update the published app badge." }, { status: 500 });
    }
  }

  revalidateTag("catalog-apps", { expire: 0 });

  return NextResponse.json({
    ok: true,
    found,
    message: found
      ? "Dofollow badge verified! Your app stays published."
      : `No dofollow badge link to pickmacapps.store found on ${targetUrl}. Add the badge code below and verify again, or pay $2 once to skip the badge.`,
  });
}
