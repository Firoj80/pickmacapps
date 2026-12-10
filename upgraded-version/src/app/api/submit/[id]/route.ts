import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CATEGORY_MAP } from "@/lib/categories-data";
import { getYouTubeVideoId } from "@/lib/youtube";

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

  const { data: existing } = await supabase
    .from("submissions")
    .select("id, user_id, email, status")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  const owns = existing.user_id === user.id || (user.email && existing.email === user.email);
  if (!owns) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
  const action = body.action === "publish" ? "publish" : "save";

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
  }

  const updates = {
    user_id: user.id,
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
    price_label: String(body.priceLabel ?? "").trim() || null,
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
    deal_offer: String(body.dealOffer ?? "").trim().slice(0, 20) || null,
    deal_code: String(body.dealCode ?? "").trim() || null,
    deal_ends_at: String(body.dealEndsAt ?? "").trim() || null,
    status: action === "publish" ? "pending" : existing.status === "draft" ? "draft" : existing.status,
    updated_at: new Date().toISOString(),
  };

  const { error } = await supabase.from("submissions").update(updates).eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true, status: updates.status });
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

  const { data: existing } = await supabase
    .from("submissions")
    .select("id, user_id, email")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  const owns = existing.user_id === user.id || (user.email && existing.email === user.email);
  if (!owns) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const { error } = await supabase.from("submissions").delete().eq("id", id);
  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({ ok: true });
}
