import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { OnboardingForm } from "@/components/onboarding-form";

export const metadata: Metadata = {
  title: "Set up your account",
  description: "Pick a username and set up your PickMacApps developer profile.",
  robots: { index: false, follow: false },
};

function defaultUsernameFromEmail(email?: string): string {
  const local = (email || "user").split("@")[0] || "user";
  const cleaned = local.toLowerCase().replace(/[^a-z0-9_]/g, "_").replace(/^_+|_+$/g, "");
  if (cleaned.length >= 3) return cleaned.slice(0, 20);
  return `${cleaned || "mac"}_dev`.slice(0, 20);
}

function defaultNameFromUser(user: {
  email?: string;
  user_metadata?: Record<string, unknown>;
}): string {
  const metaName =
    typeof user.user_metadata?.full_name === "string"
      ? user.user_metadata.full_name.trim()
      : typeof user.user_metadata?.name === "string"
        ? user.user_metadata.name.trim()
        : "";
  if (metaName) return metaName;

  const local = (user.email || "Developer").split("@")[0] || "Developer";
  return local.charAt(0).toUpperCase() + local.slice(1);
}

async function OnboardingContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const rawNext = typeof params.next === "string" ? params.next : "/";
  const safeNext = rawNext.startsWith("/") ? rawNext : "/";

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect(`/login?next=${encodeURIComponent(`/onboarding?next=${encodeURIComponent(safeNext)}`)}`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/onboarding?next=${encodeURIComponent(safeNext)}`)}`);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, name, headline, x_handle, website, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  const initialUsername = profile?.username || defaultUsernameFromEmail(user.email);
  const initialName = profile?.name || defaultNameFromUser(user);
  const initialAvatarUrl =
    profile?.avatar_url ||
    (typeof user.user_metadata?.avatar_url === "string" ? user.user_metadata.avatar_url : "");

  return (
    <OnboardingForm
      initialUsername={initialUsername}
      initialName={initialName}
      initialHeadline={profile?.headline ?? ""}
      initialXHandle={profile?.x_handle ?? ""}
      initialWebsite={profile?.website ?? ""}
      initialAvatarUrl={initialAvatarUrl}
      nextPath={safeNext}
    />
  );
}

export default function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-12 pb-20 sm:px-6 sm:pt-16 lg:px-8">
      <Suspense fallback={<div className="mx-auto h-[520px] max-w-[480px] animate-pulse rounded-2xl bg-surface" />}>
        <OnboardingContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
