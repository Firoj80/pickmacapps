import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { PickMacAppsIcon } from "@/components/brand-logo";
import { SubmitForm } from "@/components/submit-form";
import { SubmitMcpCard } from "@/components/submit-mcp-card";
import { OptimizedImage } from "@/components/optimized-image";

export const metadata: Metadata = {
  title: "Submit your Mac app",
  description: "Listing is free, and each app is reviewed within a day. Start with a link, and we’ll fill in what we can.",
  alternates: { canonical: "/submit" },
};

async function SubmitContent() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect("/login?next=%2Fsubmit");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=%2Fsubmit");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    redirect("/onboarding?next=%2Fsubmit");
  }

  const [{ data: activeToken }, { data: drafts }] = await Promise.all([
    supabase
      .from("mcp_tokens")
      .select("token, created_at, last_used_at")
      .eq("user_id", user.id)
      .is("revoked_at", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("submissions")
      .select("id, app_name, tagline, icon")
      .or(`user_id.eq.${user.id},email.eq.${user.email ?? ""}`)
      .eq("status", "draft")
      .order("updated_at", { ascending: false })
      .limit(5),
  ]);

  return (
    <div className="mx-auto max-w-[540px]">
      <div className="text-center">
        <div className="flex justify-center">
          <PickMacAppsIcon className="h-12 w-12 shadow-sm" />
        </div>
        <h1 className="mt-5 text-[30px] font-bold tracking-[-0.03em] text-ink sm:text-[34px]">
          Submit your Mac app
        </h1>
        <p className="mt-2 text-[14.5px] leading-relaxed text-muted">
          Listing is free, and each app is reviewed within a day. Start with a link, and we’ll fill in what we can.
        </p>
      </div>

      <div className="mt-8">
        <SubmitForm />
      </div>

      {drafts && drafts.length > 0 && (
        <section className="mt-8">
          <h2 className="text-[13px] font-semibold text-muted">
            Pick up where you left off
          </h2>
          <div className="mt-2.5 space-y-2">
            {drafts.map((d) => (
              <Link
                key={d.id}
                href={`/submit/${d.id}`}
                className="flex items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 transition hover:border-line-2"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {d.icon ? (
                    <OptimizedImage
                      src={String(d.icon)}
                      alt={String(d.app_name || "Draft")}
                      width={36}
                      height={36}
                      className="h-9 w-9 shrink-0 rounded-xl border border-line object-cover"
                    />
                  ) : (
                    <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-surface-2 text-xs font-bold text-ink">
                      {(String(d.app_name || "D")[0] || "D").toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-ink">
                      {d.app_name || "Untitled Mac App"}
                    </p>
                    <p className="truncate text-[12px] text-muted">
                      {d.tagline || "Draft"}
                    </p>
                  </div>
                </div>
                <span className="shrink-0 rounded-full bg-surface-2 px-2.5 py-0.5 text-[11.5px] font-semibold text-ink">
                  Draft
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <SubmitMcpCard
        initialToken={activeToken?.token ?? null}
        initialCreatedAt={activeToken?.created_at ?? null}
        initialLastUsedAt={activeToken?.last_used_at ?? null}
      />
    </div>
  );
}

export default function SubmitPage() {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-12 pb-20 sm:px-6 sm:pt-16 lg:px-8">
      <Suspense fallback={<div className="mx-auto h-96 max-w-[540px] animate-pulse rounded-3xl bg-surface" />}>
        <SubmitContent />
      </Suspense>
    </main>
  );
}
