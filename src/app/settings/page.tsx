import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { OnboardingForm } from "@/components/onboarding-form";
import { DashboardShell, DASHBOARD_CONTAINER_CLASS } from "@/components/dashboard-shell";

export const metadata: Metadata = {
  title: "Edit profile",
  description: "Update your PickMacApps developer profile.",
  robots: { index: false, follow: false },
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
    <DashboardShell
      name={String(profile.name || "Developer")}
      username={String(profile.username || "")}
      email={user.email ?? undefined}
      avatarUrl={profile.avatar_url || undefined}
      active="profile"
    >
      <h1 className="sr-only">Edit profile</h1>
      <OnboardingForm
        initialUsername={profile.username}
        initialName={profile.name}
        initialHeadline={profile.headline ?? ""}
        initialXHandle={profile.x_handle ?? ""}
        initialWebsite={profile.website ?? ""}
        initialAvatarUrl={profile.avatar_url ?? ""}
        nextPath="/dashboard"
      />
    </DashboardShell>
  );
}

export default function SettingsPage() {
  return (
    <main className={`${DASHBOARD_CONTAINER_CLASS}`}>
      <Suspense fallback={<div className="mx-auto h-[520px] w-full max-w-[480px] animate-pulse rounded-2xl bg-surface" />}>
        <SettingsContent />
      </Suspense>
    </main>
  );
}
