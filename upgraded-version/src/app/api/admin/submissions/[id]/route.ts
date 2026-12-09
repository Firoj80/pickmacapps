import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

const DEFAULT_ADMINS = ["firojalama80@gmail.com", "alamtech9@gmail.com"];

export function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const raw = process.env.ADMIN_EMAILS?.trim();
  const list = raw
    ? raw.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean)
    : DEFAULT_ADMINS;
  return list.includes(email.toLowerCase());
}

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48) || "mac-app"
  );
}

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

  if (!user || !isAdminEmail(user.email)) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as { action?: string };
  const action = body.action === "reject" ? "reject" : "approve";

  const { data: sub } = await supabase
    .from("submissions")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!sub) {
    return NextResponse.json({ error: "Submission not found." }, { status: 404 });
  }

  if (action === "reject") {
    await supabase
      .from("submissions")
      .update({ status: "rejected", updated_at: new Date().toISOString() })
      .eq("id", id);
    return NextResponse.json({ ok: true, status: "rejected" });
  }

  const baseSlug = slugify(String(sub.app_name || "mac-app"));
  const { data: existingSlug } = await supabase
    .from("apps")
    .select("id")
    .eq("slug", baseSlug)
    .maybeSingle();
  const finalSlug =
    existingSlug && existingSlug.id !== sub.id
      ? `${baseSlug}-${String(sub.id).slice(0, 4)}`
      : baseSlug;

  const screenshots = Array.isArray(sub.screenshots) ? sub.screenshots : [];
  const nowIso = new Date().toISOString();

  const { error: appErr } = await supabase.from("apps").upsert(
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
      secondary_categories: Array.isArray(sub.secondary_categories) ? sub.secondary_categories : [],
      alternatives: Array.isArray(sub.alternatives) ? sub.alternatives : [],
      social_links: typeof sub.social_links === "object" && sub.social_links ? sub.social_links : {},
      deal_badge: sub.deal_offer || null,
      deal_code: sub.deal_code || null,
      deal_ends_at: sub.deal_ends_at || null,
      check_badge: Boolean(sub.badge_ok),
      is_verified: Boolean(sub.badge_ok),
      editor_choice: sub.tier === "featured",
      featured_tier: sub.tier === "featured" ? "featured" : null,
      is_user_submitted: true,
      status: "published",
      created_at: nowIso,
      updated_at: nowIso,
    },
    { onConflict: "id" },
  );

  if (appErr) {
    return NextResponse.json({ error: appErr.message }, { status: 500 });
  }

  await supabase
    .from("submissions")
    .update({ status: "approved", updated_at: nowIso })
    .eq("id", id);

  return NextResponse.json({ ok: true, status: "approved", slug: finalSlug });
}
