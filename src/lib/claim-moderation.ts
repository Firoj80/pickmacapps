import { revalidatePath, revalidateTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";

export type ClaimModerationResult =
  | {
      ok: true;
      status: "approved";
      slug: string | null;
      appName: string;
      alreadyApproved?: boolean;
    }
  | {
      ok: true;
      status: "rejected";
      appName: string;
      alreadyRejected?: boolean;
    }
  | {
      ok: false;
      httpStatus: number;
      error: string;
    };

export async function rejectClaimById(
  db: SupabaseClient,
  id: string,
  reviewedBy: string | null = null,
  adminNotes: string | null = null,
): Promise<ClaimModerationResult> {
  const { data: claim, error: claimError } = await db
    .from("app_claims")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (claimError) {
    return { ok: false, httpStatus: 500, error: "Unable to load claim." };
  }
  if (!claim) {
    return { ok: false, httpStatus: 404, error: "Claim not found." };
  }

  const { data: appRow } = await db
    .from("apps")
    .select("name")
    .eq("id", String(claim.app_id))
    .maybeSingle();
  const appName = String(appRow?.name || "Mac App");

  if (claim.status === "rejected") {
    return { ok: true, status: "rejected", appName, alreadyRejected: true };
  }
  if (claim.status !== "pending") {
    return { ok: false, httpStatus: 409, error: "This claim has already been reviewed." };
  }

  const { error } = await db
    .from("app_claims")
    .update({
      status: "rejected",
      reviewed_at: new Date().toISOString(),
      reviewed_by: reviewedBy,
      admin_notes: adminNotes,
    })
    .eq("id", id)
    .eq("status", "pending");

  if (error) {
    return { ok: false, httpStatus: 500, error: "Unable to reject claim." };
  }

  revalidatePath("/meadmin");
  return { ok: true, status: "rejected", appName };
}

export async function approveClaimById(
  db: SupabaseClient,
  id: string,
  reviewedBy: string | null = null,
  adminNotes: string | null = null,
): Promise<ClaimModerationResult> {
  const nowIso = new Date().toISOString();

  const { data: claim, error: claimError } = await db
    .from("app_claims")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (claimError) {
    return { ok: false, httpStatus: 500, error: "Unable to load claim." };
  }
  if (!claim) {
    return { ok: false, httpStatus: 404, error: "Claim not found." };
  }

  const { data: currentApp, error: currentAppError } = await db
    .from("apps")
    .select("name, slug, developer_name")
    .eq("id", String(claim.app_id))
    .maybeSingle();
  const appName = String(currentApp?.name || "Mac App");

  if (claim.status === "approved") {
    return {
      ok: true,
      status: "approved",
      slug: currentApp?.slug ? String(currentApp.slug) : null,
      appName,
      alreadyApproved: true,
    };
  }
  if (claim.status !== "pending") {
    return { ok: false, httpStatus: 409, error: "This claim has already been reviewed." };
  }

  const appUpdate: Record<string, unknown> = {
    user_id: claim.user_id ?? null,
    updated_at: nowIso,
  };

  try {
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
    // Best-effort developer_name seeding
  }

  const { data: updatedApp, error: appError } = await db
    .from("apps")
    .update(appUpdate)
    .eq("id", String(claim.app_id))
    .is("user_id", null)
    .select("id, slug")
    .maybeSingle();

  if (appError) {
    return { ok: false, httpStatus: 500, error: "Unable to bind this app to the user." };
  }
  if (!updatedApp) {
    return { ok: false, httpStatus: 409, error: "This app already has an owner." };
  }

  const { error: claimUpdateError } = await db
    .from("app_claims")
    .update({
      status: "approved",
      reviewed_at: nowIso,
      reviewed_by: reviewedBy,
      admin_notes: adminNotes,
    })
    .eq("id", id)
    .eq("status", "pending");

  if (claimUpdateError) {
    return {
      ok: false,
      httpStatus: 500,
      error: "App was bound to the user, but the claim status could not be updated.",
    };
  }

  revalidateTag("catalog-apps", { expire: 0 });
  revalidatePath("/meadmin");
  if (updatedApp.slug) {
    revalidatePath(`/apps/${String(updatedApp.slug)}`);
  }

  return {
    ok: true,
    status: "approved",
    slug: updatedApp.slug ? String(updatedApp.slug) : null,
    appName,
  };
}
