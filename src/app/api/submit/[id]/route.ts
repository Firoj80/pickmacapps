import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { CATEGORY_MAP } from "@/lib/categories-data";
import { getYouTubeVideoId } from "@/lib/youtube";
import { getListingAccess, isLiveListing } from "@/lib/listing-access";
import { formatUsdPriceLabel } from "@/lib/catalog-types";
import { repackFreeQueue } from "@/lib/free-queue";
import { notifySubmissionPending } from "@/lib/telegram";
import { checkBadgeOnWebsite } from "@/lib/badge-check";

/**
 * The single editor endpoint behind DraftEditor (/submit/[id]).
 *
 * Handles every listing kind: draft/pending submissions (submissions row
 * only), approved user submissions (submissions + live apps row, same id),
 * claimed apps and admin-managed apps (live apps row only). The caller must
 * own the submission, own the app, or be an admin. Ownership is never
 * transferred by an edit — an admin editing someone's app does not become
 * its owner.
 */
export async function PATCH(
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

  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const db = createSupabaseServiceClient() ?? supabase;

  const [{ data: existing }, { data: app }] = await Promise.all([
    db.from("submissions").select("id, user_id, email, status, submission_tier, scheduled_for, badge_ok").eq("id", id).maybeSingle(),
    db.from("apps").select("id, slug, user_id, status").eq("id", id).maybeSingle(),
  ]);

  if (!existing && !app) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  const access = getListingAccess(user, existing, app);
  if (!access.canEdit) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const live = isLiveListing(existing, app);

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  // Live listings never go back to pending: "publish" on an approved,
  // claimed, or admin-managed app is just a save.
  const action = body.action === "publish" && !live ? "publish" : "save";

  const mainCategory = String(body.category || "productivity").trim();
  const catName = CATEGORY_MAP.get(mainCategory)?.name ?? "Productivity";

  const appName = String(body.appName ?? "").trim();
  const tagline = String(body.tagline ?? "").trim();
  const description = String(body.description ?? "").trim();
  const website = String(body.website ?? "").trim();
  const videoUrl = String(body.videoUrl ?? "").trim();
  const screenshots = Array.isArray(body.screenshots) ? body.screenshots.map(String).filter(Boolean) : [];

  if (videoUrl && !getYouTubeVideoId(videoUrl)) {
    return NextResponse.json(
      { error: "Please enter a valid YouTube video URL. Video files are not uploaded." },
      { status: 400 },
    );
  }

  if (action === "publish") {
    if (!appName || !tagline || description.length < 80 || !website) {
      return NextResponse.json(
        { error: "Please complete Name, Tagline, Description (80+ chars), and Website before submitting." },
        { status: 400 },
      );
    }
    if (screenshots.length < 3) {
      return NextResponse.json(
        { error: "Please upload at least 3 screenshots before submitting." },
        { status: 400 },
      );
    }

    const tier = String(existing?.submission_tier || "free");
    const isBadgeExemptTier =
      tier === "no_badge" || tier === "fast_track" || tier === "week" || tier === "featured";
    if (!access.isAdmin && !isBadgeExemptTier && !existing?.badge_ok) {
      const check = await checkBadgeOnWebsite(website);
      if (!check.found) {
        return NextResponse.json(
          {
            error:
              "Free submissions require a verified dofollow PickMacApps badge on your website. Add the badge and click Check my site, or pay $2 once to skip the badge.",
          },
          { status: 400 },
        );
      }
      await db
        .from("submissions")
        .update({ badge_ok: true, updated_at: new Date().toISOString() })
        .eq("id", id);
    }
  }

  const status = existing
    ? action === "publish"
      ? "pending"
      : existing.status === "draft"
        ? "draft"
        : String(existing.status || "draft")
    : "approved";

  const updates = {
    app_name: appName || "Untitled Mac App",
    tagline,
    description,
    developer_name: String(body.developerName ?? "").trim() || null,
    icon: String(body.icon ?? "").trim() || "/site-favicon.svg",
    screenshots,
    demo: screenshots[0] || "",
    video_url: videoUrl || null,
    website,
    mac_app_store_url: String(body.macAppStoreUrl ?? "").trim() || null,
    trial_url: String(body.trialUrl ?? "").trim() || null,
    notarized: Boolean(body.notarized),
    pricing: ["free", "freemium", "paid", "subscription"].includes(String(body.pricing))
      ? String(body.pricing)
      : "free",
    price_label:
      String(body.pricing) === "free"
        ? null
        : formatUsdPriceLabel(String(body.priceLabel ?? "")) || null,
    trial_duration: String(body.trialDuration ?? "").trim() || null,
    macos_version: String(body.macosVersion ?? "macOS 14 Sonoma or later").trim(),
    apple_silicon: body.appleSilicon !== false,
    languages: Array.isArray(body.languages) ? body.languages.map(String) : [],
    is_open_source: Boolean(body.isOpenSource),
    is_offline: Boolean(body.isOffline),
    category: mainCategory,
    category_name: catName,
    secondary_categories: Array.isArray(body.secondaryCategories)
      ? body.secondaryCategories.map(String).slice(0, 2)
      : [],
    alternatives: Array.isArray(body.alternatives)
      ? body.alternatives.map(String).slice(0, 4)
      : [],
    social_links: typeof body.socialLinks === "object" && body.socialLinks ? body.socialLinks : {},
    deal_offer: String(body.dealOffer ?? "").trim().slice(0, 40) || null,
    deal_code: String(body.dealCode ?? "").trim().slice(0, 80) || null,
    deal_ends_at: String(body.dealEndsAt ?? "").trim() || null,
    status,
    updated_at: new Date().toISOString(),
  };

  if (existing) {
    const { error } = await db.from("submissions").update(updates).eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    let scheduledFor = existing.scheduled_for ? String(existing.scheduled_for) : null;
    if (action === "publish" && status === "pending" && existing.status !== "pending") {
      if (existing.submission_tier !== "fast_track") {
        await repackFreeQueue(db);
        const { data: refreshed } = await db
          .from("submissions")
          .select("scheduled_for")
          .eq("id", id)
          .maybeSingle();
        scheduledFor = refreshed?.scheduled_for ? String(refreshed.scheduled_for) : scheduledFor;
      }
      await notifySubmissionPending({
        id,
        appName: updates.app_name,
        tagline: updates.tagline,
        website: updates.website,
        categoryName: updates.category_name,
        pricing: updates.pricing,
        priceLabel: updates.price_label,
        submitterEmail: existing.email ? String(existing.email) : user.email || "",
        source: "web",
        submissionTier: existing.submission_tier === "fast_track" ? "fast_track" : "free",
        scheduledFor,
      });
    }
  }

  // Live listings are published `apps` rows (same id as the submission when
  // one exists). Mirror every edit there so changes reflect immediately.
  if (app || existing?.status === "approved") {
    try {
      const ownerId =
        (access.ownsSubmission || access.ownsApp ? user.id : null) ||
        (app?.user_id ? String(app.user_id) : null) ||
        (existing?.user_id ? String(existing.user_id) : null);
      const payload: Record<string, unknown> = {
        name: updates.app_name,
        tagline: updates.tagline,
        description: updates.description,
        developer_name: updates.developer_name,
        icon: updates.icon,
        demo: updates.demo,
        gallery_images: updates.screenshots,
        youtube_url: updates.video_url || "",
        website: updates.website,
        mac_app_store_url: updates.mac_app_store_url,
        trial_url: updates.trial_url,
        notarized: updates.notarized,
        pricing: updates.pricing,
        price_label: updates.price_label,
        trial_duration: updates.trial_duration,
        macos_version: updates.macos_version,
        apple_silicon: updates.apple_silicon,
        languages: updates.languages,
        is_open_source: updates.is_open_source,
        is_offline: updates.is_offline,
        category: updates.category,
        category_name: updates.category_name,
        secondary_categories: updates.secondary_categories,
        alternatives: updates.alternatives,
        social_links: updates.social_links,
        deal_badge: updates.deal_offer,
        deal_code: updates.deal_code,
        deal_ends_at: updates.deal_ends_at,
        user_id: ownerId,
        updated_at: updates.updated_at,
      };

      let slug: string | null = app?.slug ? String(app.slug) : null;
      for (let attempt = 0; attempt < 12; attempt += 1) {
        const result = await db
          .from("apps")
          .update(payload)
          .eq("id", id)
          .select("slug")
          .maybeSingle();
        if (!result.error) {
          slug = result.data?.slug ? String(result.data.slug) : slug;
          break;
        }
        const match =
          (result.error.message || "").match(/'([a-z_][a-z0-9_]*)' column/) ||
          (result.error.message || "").match(/column "?([a-z_][a-z0-9_]*)"?/);
        const column = match?.[1] ?? null;
        if (!column || !(column in payload)) {
          console.error("Failed to sync listing edit to apps:", result.error);
          break;
        }
        delete payload[column];
      }

      revalidateTag("catalog-apps", { expire: 0 });
      revalidatePath("/deals");
      if (slug) revalidatePath(`/apps/${slug}`);
    } catch (syncError) {
      console.error("Failed to sync listing edit to apps:", syncError);
    }
  }

  return NextResponse.json({ ok: true, status });
}

export async function DELETE(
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

  const db = createSupabaseServiceClient() ?? supabase;

  const [{ data: existing }, { data: app }] = await Promise.all([
    db.from("submissions").select("id, user_id, email, status").eq("id", id).maybeSingle(),
    db.from("apps").select("id, slug, user_id").eq("id", id).maybeSingle(),
  ]);

  if (!existing && !app) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  const access = getListingAccess(user, existing, app);
  if (!access.canEdit) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  if (existing) {
    const { error } = await db.from("submissions").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (existing.status === "pending" || existing.status === "scheduled") {
      await repackFreeQueue(db);
    }
  }

  if (app) {
    await db.from("app_claims").delete().eq("app_id", id).then(
      () => undefined,
      () => undefined,
    );
    const { error } = await db.from("apps").delete().eq("id", id);
    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    revalidateTag("catalog-apps", { expire: 0 });
    if (app.slug) revalidatePath(`/apps/${String(app.slug)}`);
  }

  return NextResponse.json({ ok: true });
}
