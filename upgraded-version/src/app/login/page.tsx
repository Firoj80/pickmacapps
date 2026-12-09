import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { LoginForm } from "@/components/login-form";

export const metadata: Metadata = {
  title: "Sign in — PickMacApps",
  description: "Sign in to PickMacApps to list and manage your Mac apps.",
};

async function LoginContent({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  const params = await searchParams;
  const nextPath = params.next && params.next.startsWith("/") ? params.next : "/";

  const supabase = await createSupabaseServerClient();
  if (supabase) {
    const {
      data: { user },
    } = await supabase.auth.getUser();
    if (user) {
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
