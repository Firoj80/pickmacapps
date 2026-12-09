import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { OnboardingForm } from "@/components/onboarding-form";

export const metadata: Metadata = {
  title: "Edit profile · PickMacApps",
  description: "Update your PickMacApps developer profile.",
};

async function SettingsContent() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect("/login?next=%2Fsettings");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=%2Fsettings");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("username, name, headline, x_handle, website, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    redirect("/onboarding?next=%2Fdashboard");
  }

  return (
    <OnboardingForm
      initialUsername={profile.username}
      initialName={profile.name}
      initialHeadline={profile.headline ?? ""}
      initialXHandle={profile.x_handle ?? ""}
      initialWebsite={profile.website ?? ""}
      initialAvatarUrl={profile.avatar_url ?? ""}
      nextPath="/dashboard"
    />
  );
}

export default function SettingsPage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-12 pb-20 sm:px-6 sm:pt-16 lg:px-8">
      <Suspense fallback={<div className="mx-auto h-[520px] max-w-[480px] animate-pulse rounded-2xl bg-surface" />}>
        <SettingsContent />
      </Suspense>
    </main>
  );
}
