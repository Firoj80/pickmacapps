import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Plus } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SubmitMcpCard } from "@/components/submit-mcp-card";
import { OptimizedImage } from "@/components/optimized-image";
import { UserFeaturedAppsSection, type UserFeaturedApp } from "@/components/user-featured-apps";

export const metadata: Metadata = {
  title: "Dashboard · PickMacApps",
  description: "Manage your Mac app drafts and submissions on PickMacApps.",
};

async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string }>;
}) {
  const { submitted } = await searchParams;
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect("/login?next=%2Fdashboard");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=%2Fdashboard");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name, username")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    redirect("/onboarding?next=%2Fdashboard");
  }

  const [{ data: rows }, { data: activeToken }, { data: featuredApps }] = await Promise.all([
    supabase
      .from("submissions")
      .select("id, app_name, tagline, icon, status, updated_at, created_at")
      .or(`user_id.eq.${user.id},email.eq.${user.email ?? ""}`)
      .order("updated_at", { ascending: false }),
    supabase
      .from("mcp_tokens")
      .select("token, created_at, last_used_at")
      .eq("user_id", user.id)
      .is("revoked_at", null)
      .order("created_at", { ascending: false })
      .limit(1)
      .maybeSingle(),
    supabase
      .from("apps")
      .select("id, slug, name, tagline, website, icon, featured_at, featured_until, status")
      .eq("user_id", user.id)
      .eq("status", "published")
      .order("created_at", { ascending: false }),
  ]);

  const listings = rows ?? [];
  const featured: UserFeaturedApp[] = (featuredApps ?? []).map((row) => ({
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    tagline: String(row.tagline || ""),
    website: String(row.website || ""),
    icon: String(row.icon || ""),
    featuredAt: row.featured_at ? String(row.featured_at) : null,
    featuredUntil: row.featured_until ? String(row.featured_until) : null,
    status: String(row.status || "published"),
  }));

  return (
    <div className="mx-auto max-w-3xl">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-ink sm:text-[32px]">
            Your apps
          </h1>
          <p className="mt-1 text-[14.5px] text-muted">
            Signed in as {profile.name} (@{profile.username})
          </p>
        </div>

        <Link
          href="/submit"
          className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-[13.5px] font-semibold text-white transition hover:bg-accent-hover"
        >
          <Plus className="h-4 w-4" />
          <span>Submit app</span>
        </Link>
      </div>

      {submitted === "1" && (
        <p
          role="status"
          className="mt-6 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-[14px] font-medium text-emerald-600 dark:text-emerald-400"
        >
          Your app was submitted for review. We usually review listings within a day.
        </p>
      )}

      {listings.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-line bg-surface p-10 text-center">
          <p className="text-[15px] font-medium text-ink">No apps or drafts yet</p>
          <p className="mt-1 text-[13.5px] text-muted">
            Start with a website, Mac App Store, or GitHub link.
          </p>
          <Link
            href="/submit"
            className="mt-5 inline-flex rounded-full bg-accent px-5 py-2.5 text-[13.5px] font-semibold text-white hover:bg-accent-hover"
          >
            Submit your Mac app
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-3">
          {listings.map((item) => {
            const st = String(item.status || "draft");
            const badgeStyle =
              st === "approved"
                ? "bg-emerald-500/15 text-emerald-500"
                : st === "pending"
                  ? "bg-amber-500/15 text-amber-500"
                  : "bg-surface-2 text-muted";
            return (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4 transition hover:border-line-2"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  {item.icon ? (
                    <OptimizedImage
                      src={String(item.icon)}
                      alt={String(item.app_name || "App")}
                      width={48}
                      height={48}
                      className="h-12 w-12 shrink-0 rounded-xl border border-line bg-surface-2 object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-2 font-bold text-ink">
                      {(String(item.app_name || "A")[0] || "A").toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/submit/${item.id}`}
                        className="truncate text-[15px] font-semibold text-ink hover:text-accent"
                      >
                        {item.app_name || "Untitled Mac App"}
                      </Link>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${badgeStyle}`}
                      >
                        {st === "pending" ? "Pending review" : st}
                      </span>
                    </div>
                    <p className="mt-0.5 truncate text-[13px] text-muted">
                      {item.tagline || "No tagline yet"}
                    </p>
                  </div>
                </div>

                <Link
                  href={`/submit/${item.id}`}
                  className="shrink-0 rounded-full border border-line bg-canvas px-4 py-1.5 text-[13px] font-semibold text-ink transition hover:bg-surface-2"
                >
                  Continue
                </Link>
              </div>
            );
          })}
        </div>
      )}

      <UserFeaturedAppsSection apps={featured} />

      <SubmitMcpCard
        initialToken={activeToken?.token ?? null}
        initialCreatedAt={activeToken?.created_at ?? null}
        initialLastUsedAt={activeToken?.last_used_at ?? null}
      />
    </div>
  );
}

export default function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-12 pb-20 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="mx-auto h-72 max-w-3xl animate-pulse rounded-3xl bg-surface" />}>
        <DashboardContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
