import { revalidatePath, revalidateTag } from "next/cache";
import type { SupabaseClient } from "@supabase/supabase-js";
import {
  findDuplicateAppIdentity,
  loadExistingAppIdentities,
} from "@/lib/app-identity";
import { repackFreeQueue } from "@/lib/free-queue";

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || "mac-app"
  );
}

export type ModerationResult =
  | {
      ok: true;
      status: "approved";
      slug: string;
      appName: string;
      alreadyApproved?: boolean;
    }
  | {
      ok: true;
      status: "scheduled";
      scheduledFor: string;
      appName: string;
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

export async function rejectSubmissionById(
  db: SupabaseClient,
  id: string,
): Promise<ModerationResult> {
  const { data: sub, error: submissionError } = await db
    .from("submissions")
    .select("id, app_name, status")
    .eq("id", id)
    .maybeSingle();

  if (submissionError) {
    return { ok: false, httpStatus: 500, error: "Unable to load submission." };
  }
  if (!sub) {
    return { ok: false, httpStatus: 404, error: "Submission not found." };
  }
  if (sub.status === "rejected") {
    return {
      ok: true,
      status: "rejected",
      appName: String(sub.app_name || "Mac App"),
      alreadyRejected: true,
    };
  }

  const { error } = await db
    .from("submissions")
    .update({ status: "rejected", scheduled_for: null, updated_at: new Date().toISOString() })
    .eq("id", id);

  if (error) {
    return { ok: false, httpStatus: 500, error: "Unable to reject submission." };
  }

  await repackFreeQueue(db);
  revalidatePath("/meadmin");
  revalidatePath("/dashboard");
  return {
    ok: true,
    status: "rejected",
    appName: String(sub.app_name || "Mac App"),
  };
}

export async function approveSubmissionById(
  db: SupabaseClient,
  id: string,
  options?: { forcePublishNow?: boolean; skipRevalidate?: boolean },
): Promise<ModerationResult> {
  const { data: sub, error: submissionError } = await db
    .from("submissions")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (submissionError) {
    return { ok: false, httpStatus: 500, error: "Unable to load submission." };
  }
  if (!sub) {
    return { ok: false, httpStatus: 404, error: "Submission not found." };
  }

  const appName = String(sub.app_name || "Mac App");

  if (sub.status === "approved") {
    const { data: existingApp } = await db
      .from("apps")
      .select("slug")
      .eq("id", id)
      .maybeSingle();
    if (existingApp?.slug) {
      return {
        ok: true,
        status: "approved",
        slug: String(existingApp.slug),
        appName,
        alreadyApproved: true,
      };
    }
  }

  const { records, error: identityError } = await loadExistingAppIdentities(db);
  if (identityError) {
    console.error("Unable to check for duplicate published apps:", identityError);
    return {
      ok: false,
      httpStatus: 500,
      error: "Unable to check for an existing app listing.",
    };
  }

  const duplicate = findDuplicateAppIdentity(
    records,
    {
      urls: [String(sub.website || ""), String(sub.mac_app_store_url || "")],
      name: appName,
      userId: sub.user_id ? String(sub.user_id) : null,
      email: String(sub.email || ""),
    },
    { publishedOnly: true, excludeId: id },
  );

  if (duplicate) {
    return {
      ok: false,
      httpStatus: 409,
      error: "A matching app is already published. Reject this duplicate submission instead.",
    };
  }

  const baseSlug = slugify(appName);
  const { data: existingSlug, error: slugError } = await db
    .from("apps")
    .select("id")
    .eq("slug", baseSlug)
    .maybeSingle();

  if (slugError) {
    return { ok: false, httpStatus: 500, error: "Unable to check app slug." };
  }

  const finalSlug =
    existingSlug && existingSlug.id !== sub.id
      ? `${baseSlug}-${String(sub.id).slice(0, 4)}`
      : baseSlug;

  const nowIso = new Date().toISOString();
  const isFastTrack = sub.submission_tier === "fast_track";
  const scheduledIso = typeof sub.scheduled_for === "string" ? sub.scheduled_for : null;
  const scheduledDate = scheduledIso ? scheduledIso.slice(0, 10) : "";
  const todayDate = nowIso.slice(0, 10);

  if (!options?.forcePublishNow && !isFastTrack && scheduledDate && scheduledDate > todayDate) {
    const formattedDate = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${scheduledDate}T00:00:00.000Z`));
    return {
      ok: false,
      httpStatus: 400,
      error: `Scheduled for ${formattedDate}. Free submissions can only be approved on or after their scheduled date.`,
    };
  }

  const screenshots = Array.isArray(sub.screenshots) ? sub.screenshots : [];

  const { error: appErr } = await db.from("apps").upsert(
    {
      id: sub.id,
      user_id: sub.user_id ?? null,
      slug: finalSlug,
      name: sub.app_name,
      tagline: sub.tagline || "",
      description: sub.description || "",
      developer_name: sub.developer_name || null,
      icon: sub.icon || "/site-favicon.svg",
      demo: sub.demo || screenshots[0] || "",
      gallery_images: screenshots,
      youtube_url: sub.video_url || "",
      website: sub.website || "",
      mac_app_store_url: sub.mac_app_store_url || null,
      trial_url: sub.trial_url || null,
      notarized: Boolean(sub.notarized),
      pricing: sub.pricing || "free",
      price_label: sub.price_label || null,
      trial_duration: sub.trial_duration || null,
      macos_version: sub.macos_version || "macOS 14 Sonoma or later",
      apple_silicon: sub.apple_silicon !== false,
      intel_supported: true,
      languages: Array.isArray(sub.languages) ? sub.languages : [],
      is_open_source: Boolean(sub.is_open_source),
      is_offline: Boolean(sub.is_offline),
      category: sub.category || "productivity",
      category_name: sub.category_name || "Productivity",
      secondary_categories: Array.isArray(sub.secondary_categories)
        ? sub.secondary_categories
        : [],
      alternatives: Array.isArray(sub.alternatives) ? sub.alternatives : [],
      social_links:
        typeof sub.social_links === "object" && sub.social_links
          ? sub.social_links
          : {},
      deal_badge: sub.deal_offer || null,
      deal_code: sub.deal_code || null,
      deal_ends_at: sub.deal_ends_at || null,
      check_badge: Boolean(sub.badge_ok),
      is_verified: isFastTrack,
      editor_choice: false,
      featured_tier: null,
      featured_source: null,
      featured_at: null,
      featured_until: null,
      is_fast_track: isFastTrack,
      fast_track_at: isFastTrack ? (sub.fast_track_paid_at || nowIso) : null,
      is_user_submitted: true,
      status: "published",
      created_at: nowIso,
      updated_at: nowIso,
    },
    { onConflict: "id" },
  );

  if (appErr) {
    return { ok: false, httpStatus: 500, error: appErr.message };
  }

  const { error: submissionUpdateError } = await db
    .from("submissions")
    .update({ status: "approved", updated_at: nowIso })
    .eq("id", id);

  if (submissionUpdateError) {
    return {
      ok: false,
      httpStatus: 500,
      error: "App was published, but the submission status could not be updated.",
    };
  }

  if (!options?.skipRevalidate) {
    revalidateTag("catalog-apps", { expire: 0 });
    revalidatePath("/meadmin");
    revalidatePath("/dashboard");
    revalidatePath(`/apps/${finalSlug}`);
  }
  return {
    ok: true,
    status: "approved",
    slug: finalSlug,
    appName,
  };
}

export async function publishDueScheduledSubmissions(
  db: SupabaseClient,
  options?: { skipRevalidate?: boolean },
): Promise<number> {
  const nowIso = new Date().toISOString();
  const { data: dueRows, error } = await db
    .from("submissions")
    .select("id")
    .in("status", ["pending", "scheduled"])
    .eq("submission_tier", "free")
    .not("scheduled_for", "is", null)
    .lte("scheduled_for", nowIso)
    .order("scheduled_for", { ascending: true })
    .limit(20);

  if (error || !dueRows || dueRows.length === 0) {
    return 0;
  }

  let published = 0;
  for (const row of dueRows) {
    const res = await approveSubmissionById(db, String(row.id), {
      forcePublishNow: true,
      skipRevalidate: options?.skipRevalidate,
    });
    if (res.ok && res.status === "approved") {
      published += 1;
    }
  }
  return published;
}
