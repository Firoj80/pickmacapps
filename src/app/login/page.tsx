import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = {
  title: "Sign in",
  description: "Sign in to PickMacApps to list and manage your Mac apps.",
  robots: { index: false, follow: false },
};

function getSafeNextPath(rawNext?: string): string {
  let candidate = rawNext;

  for (let depth = 0; depth < 5; depth += 1) {
    if (!candidate?.startsWith("/")) return "/dashboard";

    const parsedNext = new URL(candidate, "https://pickmacapps.invalid");
    if (parsedNext.origin !== "https://pickmacapps.invalid") return "/dashboard";
    if (parsedNext.pathname !== "/onboarding") {
      if (parsedNext.pathname === "/") return "/dashboard";
      return `${parsedNext.pathname}${parsedNext.search}${parsedNext.hash}`;
    }

    candidate = parsedNext.searchParams.get("next") ?? undefined;
  }

  return "/dashboard";
}

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const nextPath = getSafeNextPath(params.next);

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
      const { data: profile, error } = await supabase
        .from("profiles")
        .select("username, name")
        .eq("id", user.id)
        .maybeSingle();

      if (error) {
        throw new Error(`Unable to check profile status: ${error.message}`);
      }

      if (!profile?.username || !profile.name) {
        redirect(`/onboarding?next=${encodeURIComponent(nextPath)}`);
      }

      redirect(nextPath);
    }
  }

  return <LoginForm nextPath={nextPath} />;
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <main className="mx-auto flex w-full max-w-[1140px] flex-1 items-center justify-center px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
      <Suspense fallback={<div className="h-72 w-full max-w-[380px] animate-pulse rounded-2xl bg-surface" />}>
        <LoginContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
