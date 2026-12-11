import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BadgeCheck, ExternalLink, Plus, Search } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SubmitMcpCard } from "@/components/submit-mcp-card";
import { OptimizedImage } from "@/components/optimized-image";
import { DashboardShell, DASHBOARD_CONTAINER_CLASS } from "@/components/dashboard-shell";
import { ClaimedAppActions } from "@/components/claimed-app-actions";

export const metadata: Metadata = {
  title: "Dashboard · PickMacApps",
  description: "Manage your Mac app drafts, submissions, and claimed apps on PickMacApps.",
};

async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string; tab?: string; launch?: string; app?: string }>;
}) {
  const { submitted, tab: tabParam, launch, app: appSlug } = await searchParams;
  const tab = tabParam === "claimed" ? "claimed" : "apps";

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
    .select("id, name, username, avatar_url")
    .eq("id", user.id)
    .maybeSingle();

  if (!profile) {
    redirect("/onboarding?next=%2Fdashboard");
  }

  const [{ data: rows }, { data: activeToken }, { data: claimedAppRows }, { data: claimRows }] =
    await Promise.all([
    supabase
      .from("submissions")
      .select("id, app_name, tagline, icon, status, badge_ok, updated_at, created_at")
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
    // Apps bound via an approved claim (apps.user_id). Empty before the
    // claim-system migration adds the column.
    supabase
      .from("apps")
      .select("id, slug, name, tagline, icon, status, check_badge, is_verified")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false }),
    // Own claim requests. Only pending ones are shown in the Pending Claims
    // tab; approved claims move the app into My Apps (above).
    supabase
      .from("app_claims")
      .select("id, app_id, claim_url, status, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    ]);

  const listings = rows ?? [];
  // Approved user submissions appear both as listings and as owned apps;
  // show them once (in the listings above) instead of duplicating.
  const listingIds = new Set(listings.map((item) => String(item.id)));
  const claimedApps = (claimedAppRows ?? []).filter(
    (item) => !listingIds.has(String(item.id)),
  );
  // Live app rows behind approved listings (same id): gives the public
  // slug for View and the authoritative badge state.
  const ownedAppById = new Map<
    string,
    { slug: string; badgeVerified: boolean }
  >();
  for (const row of claimedAppRows ?? []) {
    ownedAppById.set(String(row.id), {
      slug: String(row.slug || ""),
      badgeVerified: Boolean(row.check_badge || row.is_verified),
    });
  }

  const pendingClaimRows = (claimRows ?? []).filter(
    (claim) => String(claim.status) === "pending",
  );
  const pendingAppById = new Map<
    string,
    { slug: string; name: string; tagline: string; icon: string }
  >();
  if (pendingClaimRows.length > 0) {
    const appIds = [...new Set(pendingClaimRows.map((claim) => String(claim.app_id)))];
    const { data: pendingAppRows } = await supabase
      .from("apps")
      .select("id, slug, name, tagline, icon")
      .in("id", appIds);
    for (const appRow of pendingAppRows ?? []) {
      pendingAppById.set(String(appRow.id), {
        slug: String(appRow.slug || ""),
        name: String(appRow.name || "Untitled"),
        tagline: String(appRow.tagline || ""),
        icon: String(appRow.icon || ""),
      });
    }
  }
  const pendingClaims = pendingClaimRows.map((claim) => {
    const app = pendingAppById.get(String(claim.app_id));
    return {
      id: String(claim.id),
      claimUrl: String(claim.claim_url || ""),
      createdAt: String(claim.created_at || ""),
      appName: app?.name ?? "Unknown app",
      appSlug: app?.slug ?? "",
      appTagline: app?.tagline ?? "",
      appIcon: app?.icon ?? "",
    };
  });

  return (
    <DashboardShell
      name={String(profile.name || "Developer")}
      username={String(profile.username || "")}
      email={user.email ?? undefined}
      avatarUrl={
        profile.avatar_url ||
        (typeof user.user_metadata?.avatar_url === "string"
          ? user.user_metadata.avatar_url
          : undefined)
      }
      active={tab}
      myAppsCount={listings.length + claimedApps.length}
      pendingCount={pendingClaims.length}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-ink sm:text-[32px]">
            {tab === "claimed" ? "Pending Claims" : "My Apps"}
          </h1>
          <p className="mt-1 text-[14.5px] text-muted">
            {tab === "claimed"
              ? "Claims waiting for admin approval. Once approved, the app appears in My Apps."
              : "Your drafts, submitted listings, and claimed apps."}
          </p>
        </div>

        {tab === "apps" && (
          <Link
            href="/submit"
            className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-[13.5px] font-semibold text-white transition hover:bg-accent-hover"
          >
            <Plus className="h-4 w-4" />
            <span>Submit app</span>
          </Link>
        )}
      </div>

      {tab === "apps" && submitted === "1" && (
        <p
          role="status"
          className="mt-6 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-[14px] font-medium text-emerald-600 dark:text-emerald-400"
        >
          Your app was submitted for review. We usually review listings within a day.
        </p>
      )}

      {tab === "apps" && launch === "success" && (
        <p
          role="status"
          className="mt-6 rounded-2xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-3 text-[14px] font-medium text-emerald-600 dark:text-emerald-400"
        >
          Launch payment received! Your featured window activates shortly —{" "}
          {appSlug ? (
            <Link href={`/apps/${appSlug}`} className="underline underline-offset-2">
              {appSlug}
            </Link>
          ) : (
            "your app"
          )}{" "}
          will appear in the homepage Featured section from its selected start date.
        </p>
      )}

      {tab === "apps" ? (
        <>
          {listings.length === 0 && claimedApps.length === 0 ? (
            <div className="mt-8 rounded-3xl border border-line bg-surface p-10 text-center">
              <p className="text-[15px] font-medium text-ink">No apps or drafts yet</p>
              <p className="mt-1 text-[13.5px] text-muted">
                Start with a website, Mac App Store, or GitHub link — or claim an app that
                is already listed.
              </p>
              <div className="mt-5 flex flex-wrap items-center justify-center gap-2">
                <Link
                  href="/submit"
                  className="inline-flex rounded-full bg-accent px-5 py-2.5 text-[13.5px] font-semibold text-white hover:brightness-110"
                >
                  Submit your Mac app
                </Link>
                <Link
                  href="/claim"
                  className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-5 py-2.5 text-[13.5px] font-semibold text-ink transition hover:bg-surface-2"
                >
                  <Search className="h-4 w-4" />
                  Claim an existing app
                </Link>
              </div>
            </div>
          ) : (
            <div className="mt-8 space-y-3">
              {listings.map((item) => {
                const st = String(item.status || "draft");
                const ownedApp = ownedAppById.get(String(item.id));
                const badgeVerified = ownedApp
                  ? ownedApp.badgeVerified
                  : Boolean(item.badge_ok);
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
                        <div className="flex flex-wrap items-center gap-2">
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
                          {badgeVerified && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-accent">
                              <BadgeCheck className="h-3 w-3" />
                              Badge verified
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[13px] text-muted">
                          {item.tagline || "No tagline yet"}
                        </p>
                      </div>
                    </div>

                    {st === "approved" && ownedApp?.slug ? (
                      <ClaimedAppActions
                        appId={String(item.id)}
                        appName={String(item.app_name || "this app")}
                        slug={ownedApp.slug}
                      />
                    ) : (
                      <Link
                        href={`/submit/${item.id}`}
                        className="shrink-0 rounded-full border border-line bg-canvas px-4 py-1.5 text-[13px] font-semibold text-ink transition hover:bg-surface-2"
                      >
                        Continue
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          )}

          {claimedApps.length > 0 && (
            <section aria-labelledby="claimed-apps-heading" className="mt-10">
              <h2
                id="claimed-apps-heading"
                className="text-[18px] font-bold tracking-tight text-ink"
              >
                Claimed apps
              </h2>
              <p className="mt-1 text-[13.5px] text-muted">
                Apps you claimed ownership of. Book a launch from here or view the live
                listing.
              </p>
              <div className="mt-4 space-y-3">
                {claimedApps.map((item) => (
                  <div
                    key={String(item.id)}
                    className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4 transition hover:border-line-2"
                  >
                    <div className="flex min-w-0 flex-1 items-center gap-3.5">
                      {item.icon ? (
                        <OptimizedImage
                          src={String(item.icon)}
                          alt={String(item.name || "App")}
                          width={48}
                          height={48}
                          className="h-12 w-12 shrink-0 rounded-xl border border-line bg-surface-2 object-cover"
                        />
                      ) : (
                        <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-2 font-bold text-ink">
                          {(String(item.name || "A")[0] || "A").toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/apps/${item.slug}`}
                            className="truncate text-[15px] font-semibold text-ink hover:text-accent"
                          >
                            {item.name || "Untitled Mac App"}
                          </Link>
                          <span className="rounded-full bg-emerald-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-500">
                            Claimed
                          </span>
                          {Boolean(item.check_badge || item.is_verified) && (
                            <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-accent">
                              <BadgeCheck className="h-3 w-3" />
                              Badge verified
                            </span>
                          )}
                        </div>
                        <p className="mt-0.5 truncate text-[13px] text-muted">
                          {item.tagline || "No tagline yet"}
                        </p>
                      </div>
                    </div>

                    <ClaimedAppActions
                      appId={String(item.id)}
                      appName={String(item.name || "this app")}
                      slug={String(item.slug || "")}
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          <SubmitMcpCard
            initialToken={activeToken?.token ?? null}
            initialCreatedAt={activeToken?.created_at ?? null}
            initialLastUsedAt={activeToken?.last_used_at ?? null}
          />
        </>
      ) : pendingClaims.length === 0 ? (
        <div className="mt-8 rounded-3xl border border-line bg-surface p-10 text-center">
          <BadgeCheck className="mx-auto h-8 w-8 text-accent" />
          <p className="mt-3 text-[15px] font-medium text-ink">No pending claims</p>
          <p className="mx-auto mt-1 max-w-md text-[13.5px] leading-relaxed text-muted">
            You don&apos;t have any claims awaiting review. Is your Mac app already listed
            on PickMacApps without an owner? Search for it and claim ownership — once
            approved, it will appear in My Apps.
          </p>
          <Link
            href="/claim"
            className="mt-5 inline-flex items-center gap-1.5 rounded-full bg-accent px-5 py-2.5 text-[13.5px] font-semibold text-white hover:brightness-110"
          >
            <Search className="h-4 w-4" />
            Find your app to claim
          </Link>
        </div>
      ) : (
        <div className="mt-8 space-y-3">
          {pendingClaims.map((claim) => (
            <div
              key={claim.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4 transition hover:border-line-2"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                {claim.appIcon ? (
                  <OptimizedImage
                    src={claim.appIcon}
                    alt={claim.appName}
                    width={48}
                    height={48}
                    className="h-12 w-12 shrink-0 rounded-xl border border-line bg-surface-2 object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-2 font-bold text-ink">
                    {(claim.appName[0] || "A").toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    {claim.appSlug ? (
                      <Link
                        href={`/apps/${claim.appSlug}`}
                        className="truncate text-[15px] font-semibold text-ink hover:text-accent"
                      >
                        {claim.appName}
                      </Link>
                    ) : (
                      <span className="truncate text-[15px] font-semibold text-ink">
                        {claim.appName}
                      </span>
                    )}
                    <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                      Pending review
                    </span>
                  </div>
                  {claim.appTagline && (
                    <p className="mt-0.5 truncate text-[13px] text-muted">{claim.appTagline}</p>
                  )}
                  <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[12px] text-muted">
                    <span>
                      Submitted{" "}
                      {claim.createdAt
                        ? new Date(claim.createdAt).toLocaleDateString("en-US")
                        : ""}
                    </span>
                    {claim.claimUrl && (
                      <>
                        <span>·</span>
                        <a
                          href={claim.claimUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                        >
                          Proof URL
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      </>
                    )}
                  </p>
                </div>
              </div>

              {claim.appSlug && (
                <Link
                  href={`/apps/${claim.appSlug}`}
                  className="shrink-0 rounded-full border border-line bg-canvas px-4 py-1.5 text-[13px] font-semibold text-ink transition hover:bg-surface-2"
                >
                  View
                </Link>
              )}
            </div>
          ))}
        </div>
      )}
    </DashboardShell>
  );
}

export default function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string; tab?: string; launch?: string; app?: string }>;
}) {
  return (
    <main className={`${DASHBOARD_CONTAINER_CLASS}`}>
      <Suspense fallback={<div className="h-72 w-full animate-pulse rounded-3xl bg-surface" />}>
        <DashboardContent searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
