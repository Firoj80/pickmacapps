import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { DraftEditor, type DraftListingData } from "@/components/draft-editor";

export const metadata: Metadata = {
  title: "Your listing · PickMacApps",
  description: "Edit and submit your Mac app listing on PickMacApps.",
};

async function DraftEditorContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect(`/login?next=${encodeURIComponent(`/submit/${id}`)}`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/submit/${id}`)}`);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    redirect(`/onboarding?next=${encodeURIComponent(`/submit/${id}`)}`);
  }

  const { data: row } = await supabase
    .from("submissions")
    .select("*")
    .eq("id", id)
    .maybeSingle();

  if (!row) {
    notFound();
  }

  const owns = row.user_id === user.id || (user.email && row.email === user.email);
  if (!owns) {
    redirect("/dashboard");
  }

  const initial: DraftListingData = {
    id: String(row.id),
    appName: String(row.app_name || ""),
    tagline: String(row.tagline || ""),
    description: String(row.description || ""),
    developerName: String(row.developer_name || profile.name || ""),
    icon: String(row.icon || ""),
    screenshots: Array.isArray(row.screenshots) ? row.screenshots.map(String) : [],
    videoUrl: String(row.video_url || ""),
    website: String(row.website || ""),
    macAppStoreUrl: String(row.mac_app_store_url || ""),
    trialUrl: String(row.trial_url || ""),
    notarized: Boolean(row.notarized),
    pricing: (["free", "freemium", "paid", "subscription"].includes(String(row.pricing))
      ? String(row.pricing)
      : "free") as DraftListingData["pricing"],
    priceLabel: String(row.price_label || ""),
    trialDuration: String(row.trial_duration || ""),
    macosVersion: String(row.macos_version || "macOS 14 Sonoma or later"),
    appleSilicon: row.apple_silicon !== false,
    languages: Array.isArray(row.languages) ? row.languages.map(String) : [],
    isOpenSource: Boolean(row.is_open_source),
    isOffline: Boolean(row.is_offline),
    category: String(row.category || "productivity"),
    secondaryCategories: Array.isArray(row.secondary_categories)
      ? row.secondary_categories.map(String)
      : [],
    alternatives: Array.isArray(row.alternatives) ? row.alternatives.map(String) : [],
    socialLinks:
      typeof row.social_links === "object" && row.social_links
        ? (row.social_links as Record<string, string>)
        : {},
    dealOffer: String(row.deal_offer || ""),
    dealCode: String(row.deal_code || ""),
    dealEndsAt: row.deal_ends_at ? String(row.deal_ends_at) : "",
    status: String(row.status || "draft"),
    badgeOk: Boolean(row.badge_ok),
  };

  return <DraftEditor initial={initial} />;
}

export default function SubmitDraftPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-8 pb-16 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="mx-auto h-96 max-w-5xl animate-pulse rounded-3xl bg-surface" />}>
        <DraftEditorContent params={params} />
      </Suspense>
    </main>
  );
}
