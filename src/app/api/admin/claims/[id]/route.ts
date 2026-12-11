import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminUser } from "@/lib/admin-auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export async function POST(
  request: Request,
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
  if (!user || !isAdminUser(user)) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  let body: { action?: unknown; admin_notes?: unknown; adminNotes?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (body.action !== "approve" && body.action !== "reject") {
    return NextResponse.json({ error: "Action must be approve or reject." }, { status: 400 });
  }
  const action = body.action;
  const rawNotes = body.admin_notes ?? body.adminNotes;
  const adminNotes =
    typeof rawNotes === "string" && rawNotes.trim()
      ? rawNotes.trim().slice(0, 2000)
      : null;

  const db = createSupabaseServiceClient() ?? supabase;
  const nowIso = new Date().toISOString();

  const { data: claim, error: claimError } = await db
    .from("app_claims")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (claimError) {
    return NextResponse.json({ error: "Unable to load claim." }, { status: 500 });
  }
  if (!claim) {
    return NextResponse.json({ error: "Claim not found." }, { status: 404 });
  }
  if (claim.status !== "pending") {
    return NextResponse.json(
      { error: "This claim has already been reviewed." },
      { status: 409 },
    );
  }

  if (action === "reject") {
    const { error } = await db
      .from("app_claims")
      .update({
        status: "rejected",
        reviewed_at: nowIso,
        reviewed_by: user.id,
        admin_notes: adminNotes,
      })
      .eq("id", id)
      .eq("status", "pending");
    if (error) {
      return NextResponse.json({ error: "Unable to reject claim." }, { status: 500 });
    }
    revalidatePath("/admin");
    return NextResponse.json({ ok: true, status: "rejected" });
  }

  // Approve: bind the app to the claiming user. The `user_id is null` guard
  // prevents double-binding if another claim was approved first. When the
  // listing has no developer name yet, seed it from the claimer's profile so
  // the app page shows who claimed it.
  const appUpdate: Record<string, unknown> = {
    user_id: claim.user_id ?? null,
    updated_at: nowIso,
  };
  try {
    const { data: currentApp, error: currentAppError } = await db
      .from("apps")
      .select("developer_name")
      .eq("id", String(claim.app_id))
      .maybeSingle();
    if (!currentAppError && currentApp && !String(currentApp.developer_name || "").trim()) {
      const { data: claimantProfile } = claim.user_id
        ? await db
            .from("profiles")
            .select("name, username")
            .eq("id", String(claim.user_id))
            .maybeSingle()
        : { data: null };
      const profileName =
        String(claimantProfile?.name || "").trim() ||
        String(claimantProfile?.username || "").trim();
      if (profileName) {
        appUpdate.developer_name = profileName;
      }
    }
  } catch {
    // developer_name seeding is best-effort; the app page falls back to the
    // owner profile name at render time.
  }

  const { data: updatedApp, error: appError } = await db
    .from("apps")
    .update(appUpdate)
    .eq("id", String(claim.app_id))
    .is("user_id", null)
    .select("id, slug")
    .maybeSingle();
  if (appError) {
    return NextResponse.json({ error: "Unable to bind this app to the user." }, { status: 500 });
  }
  if (!updatedApp) {
    return NextResponse.json(
      { error: "This app already has an owner." },
      { status: 409 },
    );
  }

  const { error: claimUpdateError } = await db
    .from("app_claims")
    .update({
      status: "approved",
      reviewed_at: nowIso,
      reviewed_by: user.id,
      admin_notes: adminNotes,
    })
    .eq("id", id)
    .eq("status", "pending");
  if (claimUpdateError) {
    return NextResponse.json(
      { error: "App was bound to the user, but the claim status could not be updated." },
      { status: 500 },
    );
  }

  revalidateTag("catalog-apps", { expire: 0 });
  revalidatePath("/admin");
  if (updatedApp.slug) {
    revalidatePath(`/apps/${String(updatedApp.slug)}`);
  }
  return NextResponse.json({ ok: true, status: "approved", slug: updatedApp.slug ?? null });
}
