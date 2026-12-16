import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BadgeCheck, ChevronRight, Search, SearchX, X } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { listUnclaimedApps } from "@/lib/claims";
import { OptimizedImage } from "@/components/optimized-image";

export const metadata: Metadata = {
  title: "Claim your app",
  description: "Find your Mac app in the directory and claim ownership.",
  robots: { index: false, follow: false },
};

async function ClaimIndexContent({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const { q } = await searchParams;
  const query = typeof q === "string" ? q : "";
  const claimPath = query ? `/claim?q=${encodeURIComponent(query)}` : "/claim";
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect(`/login?next=${encodeURIComponent(claimPath)}`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(claimPath)}`);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) {
    redirect(`/onboarding?next=${encodeURIComponent(claimPath)}`);
  }

  const apps = await listUnclaimedApps(100, query);

  return (
    <div className="mx-auto w-full max-w-[720px]">
      <h1 className="flex items-center gap-2.5 text-[28px] font-bold tracking-[-0.02em] text-ink sm:text-[32px]">
        Claim your app
        <BadgeCheck className="h-6 w-6 shrink-0 text-accent" />
      </h1>
      <p className="mt-2 max-w-xl text-[14.5px] leading-relaxed text-muted">
        Search for your app below, prove ownership with a URL, and an admin will bind it to
        your account.
      </p>

      <form method="get" action="/claim" role="search" className="mt-6">
        <div className="flex items-center gap-2 rounded-full border border-line bg-surface py-1.5 pl-4 pr-1.5 transition focus-within:border-accent">
          <Search className="h-4.5 w-4.5 shrink-0 text-muted" />
          <input
            name="q"
            type="search"
            defaultValue={query}
            placeholder="Search your app name, e.g. LocalSend"
            aria-label="Search your app"
            className="h-9 min-w-0 flex-1 bg-transparent text-[14.5px] text-ink placeholder:text-muted focus:outline-none"
          />
          {query && (
            <Link
              href="/claim"
              aria-label="Clear search"
              className="shrink-0 rounded-full p-1.5 text-muted transition hover:bg-surface-2 hover:text-ink"
            >
              <X className="h-4 w-4" />
            </Link>
          )}
          <button
            type="submit"
            className="shrink-0 cursor-pointer rounded-full bg-accent px-4 py-2 text-[13px] font-semibold text-white transition hover:brightness-110"
          >
            Search
          </button>
        </div>
      </form>

      {query && (
        <p className="mt-3 text-[13.5px] text-muted" role="status">
          {apps.length} unclaimed {apps.length === 1 ? "app" : "apps"} found for &ldquo;
          {query}&rdquo;
        </p>
      )}

      {query && apps.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-line bg-surface p-10 text-center">
          <SearchX className="mx-auto h-8 w-8 text-muted" />
          <p className="mt-3 text-[15px] font-medium text-ink">
            No unclaimed app found for &ldquo;{query}&rdquo;
          </p>
          <p className="mx-auto mt-1 max-w-md text-[13.5px] leading-relaxed text-muted">
            Check the spelling, or your app may already have an owner. You can also browse
            the full directory to find its listing.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/claim"
              className="rounded-full border border-line bg-canvas px-5 py-2.5 text-[13.5px] font-semibold text-ink transition hover:bg-surface-2"
            >
              Clear search
            </Link>
            <Link
              href="/apps"
              className="rounded-full bg-accent px-5 py-2.5 text-[13.5px] font-semibold text-white transition hover:brightness-110"
            >
              Browse all apps
            </Link>
          </div>
        </div>
      ) : apps.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-line bg-surface p-10 text-center">
          <BadgeCheck className="mx-auto h-8 w-8 text-accent" />
          <p className="mt-3 text-[15px] font-medium text-ink">Every app has been claimed</p>
          <p className="mt-1 text-[13.5px] text-muted">
            There are no unclaimed apps left. Thanks to everyone who claimed theirs.
          </p>
          <Link
            href="/apps"
            className="mt-5 inline-flex rounded-full bg-accent px-5 py-2.5 text-[13.5px] font-semibold text-white hover:brightness-110"
          >
            Browse apps
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-3">
          {apps.map((app) => (
            <Link
              key={app.id}
              href={`/claim/${app.slug || app.id}`}
              className="group flex items-center gap-3.5 rounded-2xl border border-line bg-surface p-4 transition hover:border-line-2"
            >
              {app.icon ? (
                <OptimizedImage
                  src={app.icon}
                  alt={app.name}
                  width={48}
                  height={48}
                  className="h-12 w-12 shrink-0 rounded-xl border border-line bg-surface-2 object-cover"
                />
              ) : (
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-surface-2 font-bold text-ink">
                  {(app.name[0] || "A").toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <p className="truncate text-[15px] font-semibold text-ink group-hover:text-accent">
                  {app.name}
                </p>
                <p className="mt-0.5 truncate text-[13px] text-muted">{app.tagline}</p>
                {app.categoryName && (
                  <p className="mt-0.5 text-[11.5px] text-muted">{app.categoryName}</p>
                )}
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-full border border-accent/40 bg-accent/10 px-3 py-1.5 text-[12.5px] font-semibold text-accent">
                Claim <ChevronRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

export default function ClaimIndexPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-10 pb-20 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="mx-auto h-96 max-w-[720px] animate-pulse rounded-3xl bg-surface" />}>
        <ClaimIndexContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
