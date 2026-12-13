import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronRight } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SubmitMascotIcon } from "@/components/submit-mascot-icon";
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
    <div className="mx-auto flex max-w-[560px] flex-col items-center px-5 pt-14 pb-24 text-center sm:pt-20">
      {/* 2x2 Mascot Tile (MacBase-style) */}
      <div
        className="grid h-24 w-24 grid-cols-2 gap-1.5 rounded-[22px] border border-line bg-surface p-2 shadow-sm"
        aria-hidden="true"
      >
        <span className="rounded-[12px] bg-surface-2" />
        <span className="rounded-[12px] bg-surface-2" />
        <span className="rounded-[12px] bg-surface-2" />
        <span className="flex items-end justify-center overflow-hidden rounded-[12px] bg-canvas pt-1">
          <SubmitMascotIcon className="h-8 w-8" />
        </span>
      </div>

      <h1 className="mt-6 text-[32px] leading-tight font-semibold tracking-[-0.03em] text-ink sm:text-[40px]">
        Submit your Mac app
      </h1>
      <p className="mt-3 max-w-[440px] text-[17px] leading-snug text-muted">
        Listing is free, and each app is reviewed within a day. Start with a link, and we’ll fill in what we can.
      </p>

      <div className="mt-8 w-full text-left">
        <SubmitForm />
      </div>

      {drafts && drafts.length > 0 && (
        <section id="drafts" className="mt-10 w-full text-left">
          <h2 className="text-[14px] font-semibold text-ink">
            Pick up where you left off
          </h2>
          <div className="mt-3 space-y-2">
            {drafts.map((d) => (
              <Link
                key={d.id}
                href={`/submit/${d.id}`}
                className="flex h-14 items-center justify-between gap-3 rounded-2xl border border-line bg-surface px-4 py-3 transition hover:border-line-2 hover:bg-surface-2"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {d.icon ? (
                    <OptimizedImage
                      src={String(d.icon)}
                      alt={String(d.app_name || "Draft")}
                      width={32}
                      height={32}
                      className="h-8 w-8 shrink-0 rounded-lg border border-line object-cover"
                    />
                  ) : (
                    <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-xs font-bold text-ink">
                      {(String(d.app_name || "D")[0] || "D").toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="truncate text-[14px] font-semibold text-ink">
                      {d.app_name || "Untitled Mac App"}
                    </p>
                  </div>
                </div>
                <span className="inline-flex shrink-0 items-center gap-1 text-[12.5px] font-medium text-muted">
                  Draft
                  <ChevronRight className="h-4 w-4 text-faint" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      )}

      <div className="mt-14 w-full text-left">
        <SubmitMcpCard
          initialToken={activeToken?.token ?? null}
          initialCreatedAt={activeToken?.created_at ?? null}
          initialLastUsedAt={activeToken?.last_used_at ?? null}
        />
      </div>
    </div>
  );
}

export default function SubmitPage() {
  return (
    <main className="flex-1">
      <Suspense fallback={<div className="mx-auto mt-14 h-96 max-w-[560px] animate-pulse rounded-3xl bg-surface" />}>
        <SubmitContent />
      </Suspense>
    </main>
  );
}
