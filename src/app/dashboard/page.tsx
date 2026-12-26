import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BadgeCheck, CheckCircle2, Clock, ExternalLink, Eye, Lock, Plus, Search, Tag } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { SubmitWithAiModalButton } from "@/components/submit-mcp-card";
import { OptimizedImage } from "@/components/optimized-image";
import { DashboardShell, DASHBOARD_CONTAINER_CLASS } from "@/components/dashboard-shell";
import { ClaimedAppActions } from "@/components/claimed-app-actions";
import { DashboardMemberDeal, type DashboardDealApp } from "@/components/dashboard-member-deal";
import { DashboardPromoOffer } from "@/components/dashboard-promo-offer";
import { BadgeGraceAlert, type BadgeAlertApp } from "@/components/badge-grace-alert";
import { CopyProfileLinkButton } from "@/components/copy-profile-link-button";
import { FastTrackUpgradeButton } from "@/components/fast-track-upgrade-button";
import { getFastTrackPrice } from "@/lib/dodo";
import { daysUntilScheduledDate, formatScheduledDateLabel } from "@/lib/free-queue";
import { getPromoOffer } from "@/lib/site-metrics";
import { InlineAlert } from "@/components/inline-alert";
import { LaunchSuccessToast } from "@/components/launch-success-toast";

export const metadata: Metadata = {
  title: "Dashboard",
  description: "Manage your Mac app drafts, submissions, and claimed apps on PickMacApps.",
  robots: { index: false, follow: false },
};

async function DashboardContent({
  searchParams,
}: {
  searchParams: Promise<{ submitted?: string; tab?: string; launch?: string; fast_track?: string; app?: string }>;
}) {
  const { submitted, tab: tabParam, launch, fast_track: fastTrackStatus, app: appSlug } = await searchParams;
  const tab =
    tabParam === "claimed"
      ? "claimed"
      : tabParam === "deals"
        ? "deals"
        : tabParam === "apps"
          ? "apps"
          : "overview";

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

  const [{ data: rows }, { data: activeToken }, { data: claimedAppRows }, { data: claimRows }, promoOffer, fastTrackPrice] =
    await Promise.all([
    supabase
      .from("submissions")
      .select("id, app_name, tagline, icon, status, submission_tier, scheduled_for, badge_ok, deal_offer, deal_code, deal_ends_at, updated_at, created_at")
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
      .select("id, slug, name, tagline, website, icon, status, check_badge, is_verified, is_fast_track, featured_source, featured_slot_tier, editor_choice, featured_until, badge_status, badge_grace_until, no_badge_paid_at, deal_badge, deal_code, deal_ends_at, views_7d")
      .eq("user_id", user.id)
      .order("updated_at", { ascending: false }),
    // Own claim requests. Only pending ones are shown in the Pending Claims
    // tab; approved claims move the app into My Apps (above).
    supabase
      .from("app_claims")
      .select("id, app_id, claim_url, status, created_at")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false }),
    getPromoOffer(),
    getFastTrackPrice().catch(() => null),
    ]);
  const fastTrackPriceLabel = fastTrackPrice
    ? `$${Math.round(fastTrackPrice.priceCents / 100)}`
    : "$2";
  const badgeAlertApps: BadgeAlertApp[] = (claimedAppRows ?? [])
    .filter((row) => {
      if (row.badge_status !== "missing" || !row.badge_grace_until) return false;
      if (row.no_badge_paid_at || row.is_fast_track || row.editor_choice || row.featured_source || row.featured_slot_tier) {
        return false;
      }
      return true;
    })
    .map((row) => {
      const graceMs = Date.parse(String(row.badge_grace_until));
      const daysLeft = Number.isFinite(graceMs)
        ? Math.max(0, Math.ceil((graceMs - Date.now()) / 86_400_000))
        : 30;
      return {
        id: String(row.id),
        name: String(row.name || "Untitled Mac App"),
        slug: String(row.slug || row.id),
        website: String(row.website || ""),
        daysLeft,
      };
    });

  const listings = rows ?? [];
  // Approved user submissions appear both as listings and as owned apps;
  // show them once (in the listings above) instead of duplicating.
  const listingIds = new Set(listings.map((item) => String(item.id)));
  const claimedApps = (claimedAppRows ?? []).filter(
    (item) => !listingIds.has(String(item.id)),
  );
  // Live app rows behind approved listings (same id): gives the public
  // slug for View and the authoritative badge state.
  const nowMs = Date.now();
  const isPaidAppRow = (row: {
    is_fast_track?: boolean | null;
    featured_source?: string | null;
    editor_choice?: boolean | null;
    featured_until?: string | null;
  }) => {
    const hasFeaturedWindow =
      (row.featured_source === "paid" || row.featured_source === "admin" || row.editor_choice === true) &&
      (!row.featured_until || Date.parse(String(row.featured_until)) > nowMs);
    return Boolean(row.is_fast_track) || hasFeaturedWindow;
  };
  const hasFullAnalytics = (claimedAppRows ?? []).some((row) => isPaidAppRow(row));
  const ownedAppById = new Map<
    string,
    { slug: string; badgeVerified: boolean; hasPaidTier: boolean; dealBadge: string; dealCode: string; dealEndsAt: string }
  >();
  for (const row of claimedAppRows ?? []) {
    const hasPaidTier = isPaidAppRow(row);
    ownedAppById.set(String(row.id), {
      slug: String(row.slug || ""),
      badgeVerified: hasPaidTier,
      hasPaidTier,
      dealBadge: String(row.deal_badge || ""),
      dealCode: String(row.deal_code || ""),
      dealEndsAt: String(row.deal_ends_at || ""),
    });
  }

  const dealApps: DashboardDealApp[] = [];
  const seenDealIds = new Set<string>();
  for (const row of claimedAppRows ?? []) {
    const id = String(row.id);
    seenDealIds.add(id);
    dealApps.push({
      id,
      name: String(row.name || "Untitled Mac App"),
      slug: String(row.slug || ""),
      status: String(row.status || "published"),
      dealOffer: String(row.deal_badge || ""),
      dealCode: String(row.deal_code || ""),
      dealEndsAt: String(row.deal_ends_at || ""),
    });
  }
  for (const item of listings) {
    const id = String(item.id);
    if (seenDealIds.has(id)) continue;
    seenDealIds.add(id);
    dealApps.push({
      id,
      name: String(item.app_name || "Untitled Mac App"),
      slug: "",
      status: String(item.status || "draft"),
      dealOffer: String(item.deal_offer || ""),
      dealCode: String(item.deal_code || ""),
      dealEndsAt: String(item.deal_ends_at || ""),
    });
  }

  const pendingClaimRows = (claimRows ?? []).filter(
    (claim) => String(claim.status) === "pending",
  );

  const activeDealsCount = dealApps.filter((a) => Boolean(a.dealOffer || a.dealCode)).length;
  const approvedIdSet = new Set<string>();
  for (const row of claimedAppRows ?? []) {
    if (String(row.status) === "published") approvedIdSet.add(String(row.id));
  }
  for (const item of listings) {
    if (String(item.status) === "approved") approvedIdSet.add(String(item.id));
  }
  const approvedAppsCount = approvedIdSet.size;
  const pendingAppsCount =
    listings.filter((item) => ["pending", "scheduled"].includes(String(item.status))).length +
    pendingClaimRows.length;
  const scheduledFreeListings = listings.filter(
    (item) =>
      ["pending", "scheduled"].includes(String(item.status)) &&
      item.submission_tier !== "fast_track" &&
      Boolean(item.scheduled_for) &&
      daysUntilScheduledDate(String(item.scheduled_for)) >= 1,
  );
  const longWaitFreeListing =
    scheduledFreeListings.find((item) => daysUntilScheduledDate(String(item.scheduled_for)) >= 5) ??
    scheduledFreeListings[0] ??
    null;
  const totalPageViews = (claimedAppRows ?? []).reduce(
    (sum, row) => sum + (typeof row.views_7d === "number" ? row.views_7d : 0),
    0,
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
      dealsCount={activeDealsCount}
      pendingCount={pendingClaims.length}
    >
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-[28px] font-bold tracking-tight text-ink sm:text-[32px]">
            {tab === "overview"
              ? "Overview"
              : tab === "claimed"
                ? "Pending Claims"
                : tab === "deals"
                  ? "Member Deals"
                  : "My Apps"}
          </h1>
          <p className="mt-1 text-[14.5px] text-muted">
            {tab === "overview"
              ? "Your app stats, page views, active deals, and launch offers."
              : tab === "claimed"
                ? "Claims waiting for admin approval. Once approved, the app appears in My Apps."
                : tab === "deals"
                  ? "Manage active member discounts and coupon codes for your apps."
                  : "Your drafts, submitted listings, and claimed apps."}
          </p>
        </div>

        {(tab === "overview" || tab === "apps") && (
          <div className="grid w-full grid-cols-1 gap-2 sm:flex sm:w-auto sm:items-center">
            <SubmitWithAiModalButton
              initialToken={activeToken?.token ?? null}
              initialCreatedAt={activeToken?.created_at ?? null}
              initialLastUsedAt={activeToken?.last_used_at ?? null}
            />
            <Link
              href="/submit"
              className="inline-flex w-full items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-accent px-4 py-2 text-[13.5px] font-semibold text-white transition hover:bg-accent-hover sm:w-auto"
            >
              <Plus className="h-4 w-4 shrink-0" />
              <span>Submit app</span>
            </Link>
          </div>
        )}
      </div>

      {(tab === "overview" || tab === "apps") && launch === "success" && <LaunchSuccessToast />}

      {(tab === "overview" || tab === "apps") && fastTrackStatus === "success" && (
        <InlineAlert variant="success" className="mt-6">
          Fast Track payment received! Your submission is now prioritized for 2–5 hour review (or publishing immediately if already approved).
        </InlineAlert>
      )}

      {(tab === "overview" || tab === "apps") && submitted === "1" && (
        <InlineAlert variant="success" className="mt-6">
          Your app was submitted! Free listings are published in our 3/day scheduled queue after review.
        </InlineAlert>
      )}

      {(tab === "overview" || tab === "apps") && longWaitFreeListing && (
        <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-amber-500/30 bg-amber-500/10 p-4 sm:mt-6 sm:flex-row sm:items-center sm:justify-between sm:gap-4">
          <div className="min-w-0 flex-1">
            <p className="text-[14px] leading-snug font-semibold text-ink">
              {String(longWaitFreeListing.app_name || "Your app")} is scheduled for{" "}
              {formatScheduledDateLabel(String(longWaitFreeListing.scheduled_for))}
            </p>
            <p className="mt-1 text-[12.5px] leading-relaxed text-muted sm:mt-0.5 sm:text-[13px]">
              Skip the free queue wait — get reviewed in 2–5 hours, a dofollow backlink, blue badge, and full dashboard analytics.
            </p>
          </div>
          <div className="shrink-0">
            <FastTrackUpgradeButton
              submissionId={String(longWaitFreeListing.id)}
              priceLabel={fastTrackPriceLabel}
            />
          </div>
        </div>
      )}

      {(tab === "overview" || tab === "apps") && <DashboardPromoOffer offer={promoOffer} />}

      {(tab === "overview" || tab === "apps") && badgeAlertApps.length > 0 && (
        <BadgeGraceAlert apps={badgeAlertApps} noBadgePriceLabel={fastTrackPriceLabel || "$2"} />
      )}

      {(tab === "overview" || tab === "apps") && launch === "success" && (
        <InlineAlert variant="success" className="mt-6">
          Launch payment received! Your featured window activates shortly —{" "}
          {appSlug ? (
            <Link href={`/apps/${appSlug}`} className="font-semibold underline underline-offset-2">
              {appSlug}
            </Link>
          ) : (
            "your app"
          )}{" "}
          will appear in the homepage Featured section from its selected start date.
        </InlineAlert>
      )}

      {tab === "overview" ? (
        <>
          <div className="mt-5 grid grid-cols-2 gap-2.5 sm:mt-6 sm:gap-4 lg:grid-cols-4">
            <Link
              href="/dashboard?tab=apps"
              className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-3.5 transition hover:border-line-2 sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11.5px] leading-snug font-medium text-muted sm:text-[12.5px]">Approved apps</span>
                <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-500" />
              </div>
              <p className="mt-2 text-[24px] font-bold tracking-tight text-ink sm:text-[28px]">
                {approvedAppsCount}
              </p>
              <p className="mt-1 text-[11px] leading-snug text-faint sm:text-[12px]">Live on PickMacApps</p>
            </Link>

            <Link
              href="/dashboard?tab=apps"
              className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-3.5 transition hover:border-line-2 sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11.5px] leading-snug font-medium text-muted sm:text-[12.5px]">Pending apps</span>
                <Clock className="h-4 w-4 shrink-0 text-amber-500" />
              </div>
              <p className="mt-2 text-[24px] font-bold tracking-tight text-ink sm:text-[28px]">
                {pendingAppsCount}
              </p>
              <p className="mt-1 text-[11px] leading-snug text-faint sm:text-[12px]">Awaiting review</p>
            </Link>

            <div className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-3.5 sm:p-5">
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11.5px] leading-snug font-medium text-muted sm:text-[12.5px]">App page views</span>
                {hasFullAnalytics ? (
                  <Eye className="h-4 w-4 shrink-0 text-sky-500" />
                ) : (
                  <Lock className="h-4 w-4 shrink-0 text-amber-500" />
                )}
              </div>
              {hasFullAnalytics ? (
                <>
                  <p className="mt-2 text-[24px] font-bold tracking-tight text-ink sm:text-[28px]">
                    {totalPageViews.toLocaleString()}
                  </p>
                  <p className="mt-1 text-[11px] leading-snug text-faint sm:text-[12px]">Full analytics (7-day)</p>
                </>
              ) : (
                <>
                  <div className="mt-2 flex items-center gap-2">
                    <p
                      className="select-none text-[24px] font-bold tracking-tight text-ink blur-[6px] sm:text-[28px]"
                      aria-hidden="true"
                    >
                      {totalPageViews.toLocaleString()}
                    </p>
                  </div>
                  <Link
                    href="/pricing"
                    className="mt-1 inline-flex text-[11px] leading-snug font-medium text-accent hover:underline sm:text-[12px]"
                  >
                    Unlock full stats →
                  </Link>
                </>
              )}
            </div>

            <Link
              href="/dashboard?tab=deals"
              className="flex flex-col justify-between rounded-2xl border border-line bg-surface p-3.5 transition hover:border-line-2 sm:p-5"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11.5px] leading-snug font-medium text-muted sm:text-[12.5px]">Active deals</span>
                <Tag className="h-4 w-4 shrink-0 text-emerald-500" />
              </div>
              <p className="mt-2 text-[24px] font-bold tracking-tight text-ink sm:text-[28px]">
                {activeDealsCount}
              </p>
              <p className="mt-1 text-[11px] leading-snug text-faint sm:text-[12px]">On app &amp; Deals pages</p>
            </Link>
          </div>

          {approvedAppsCount > 0 && profile.username && (
            <div className="mt-5 flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 sm:mt-6 sm:flex-row sm:items-center sm:justify-between">
              <div className="min-w-0">
                <p className="text-[14px] font-semibold text-ink">
                  Your public maker page is live
                </p>
                <p className="mt-0.5 break-words text-[12.5px] text-muted">
                  Share all your approved Mac apps at{" "}
                  <Link
                    href={`/u/${String(profile.username)}`}
                    className="font-medium text-accent hover:underline"
                  >
                    /u/{String(profile.username)}
                  </Link>
                </p>
              </div>
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Link
                  href={`/u/${String(profile.username)}`}
                  className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas px-3.5 py-1.5 text-[12.5px] font-medium text-ink transition hover:bg-surface-2"
                >
                  <span>View page</span>
                  <ExternalLink className="h-3.5 w-3.5" />
                </Link>
                <CopyProfileLinkButton
                  username={String(profile.username)}
                  label="Copy share link"
                  variant="pill"
                />
              </div>
            </div>
          )}

          {(claimedAppRows ?? []).length > 0 && (
            <section aria-labelledby="overview-apps-heading" className="mt-6 rounded-2xl border border-line bg-surface p-4 sm:mt-8 sm:rounded-3xl sm:p-6">
              <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
                <h2 id="overview-apps-heading" className="text-[16px] font-bold tracking-tight text-ink sm:text-[17px]">
                  Your live apps performance
                </h2>
                <Link
                  href="/dashboard?tab=apps"
                  className="shrink-0 whitespace-nowrap text-[12.5px] font-medium text-accent hover:underline"
                >
                  Manage all apps →
                </Link>
              </div>
              <div className="mt-4 divide-y divide-line">
                {(claimedAppRows ?? []).map((row) => (
                  <div
                    key={String(row.id)}
                    className="flex flex-col gap-3 py-3.5 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      {row.icon ? (
                        <OptimizedImage
                          src={String(row.icon)}
                          alt={String(row.name || "App")}
                          width={36}
                          height={36}
                          className="h-9 w-9 shrink-0 rounded-lg border border-line bg-surface-2 object-cover"
                        />
                      ) : (
                        <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-line bg-surface-2 text-[13px] font-bold text-ink">
                          {(String(row.name || "A")[0] || "A").toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <Link
                          href={`/apps/${String(row.slug)}`}
                          className="block truncate text-[14px] font-semibold text-ink hover:text-accent"
                        >
                          {String(row.name || "Untitled Mac App")}
                        </Link>
                        {row.deal_badge && (
                          <p className="truncate text-[11.5px] font-medium text-emerald-600 dark:text-emerald-400">
                            Deal: {String(row.deal_badge)}
                          </p>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center justify-between gap-2.5 text-[12.5px] sm:justify-end sm:gap-3 sm:text-[13px]">
                      {isPaidAppRow(row) ? (
                        <span className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-ink">
                          <Eye className="h-3.5 w-3.5 shrink-0 text-sky-500" />
                          <span>{typeof row.views_7d === "number" ? row.views_7d.toLocaleString() : 0} views</span>
                        </span>
                      ) : (
                        <Link
                          href="/pricing"
                          className="inline-flex items-center gap-1.5 whitespace-nowrap font-medium text-muted transition hover:text-accent"
                        >
                          <Lock className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                          <span className="select-none blur-[4px]" aria-hidden="true">
                            {typeof row.views_7d === "number" ? row.views_7d.toLocaleString() : "0"}
                          </span>
                          <span>Unlock stats →</span>
                        </Link>
                      )}
                      <div className="flex shrink-0 items-center gap-2">
                        <Link
                          href={`/submit/${String(row.slug || row.id)}`}
                          className="rounded-full border border-line bg-canvas px-3 py-1 text-[12px] font-medium text-ink transition hover:bg-surface-2"
                        >
                          Edit
                        </Link>
                        <Link
                          href="/launch"
                          className="rounded-full bg-accent px-3.5 py-1 text-[12px] font-semibold text-white transition hover:brightness-110"
                        >
                          Launch
                        </Link>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </section>
          )}
        </>
      ) : tab === "apps" ? (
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
                  ? ownedApp.hasPaidTier
                  : item.submission_tier === "fast_track";
                const badgeStyle =
                  st === "approved"
                    ? "bg-emerald-500/15 text-emerald-500"
                    : st === "scheduled"
                      ? "bg-sky-500/15 text-sky-500"
                      : st === "pending"
                        ? "bg-amber-500/15 text-amber-500"
                        : "bg-surface-2 text-muted";
                const isFastTrack = item.submission_tier === "fast_track";
                const scheduledLabel =
                  !isFastTrack && item.scheduled_for
                    ? formatScheduledDateLabel(String(item.scheduled_for))
                    : "";
                const canFastTrackUpgrade =
                  ["pending", "scheduled"].includes(st) && !isFastTrack && Boolean(item.scheduled_for);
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
                            {st === "pending"
                              ? "Pending review"
                              : st === "scheduled"
                                ? "Approved · Scheduled"
                                : st}
                          </span>
                          {isFastTrack && st !== "approved" && (
                            <span className="rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-500">
                              ⚡ Fast Track (2–5h)
                            </span>
                          )}
                          {scheduledLabel && (st === "pending" || st === "scheduled") && (
                            <span className="rounded-full bg-surface-2 px-2.5 py-0.5 text-[11px] font-medium text-muted">
                              Launch: {scheduledLabel}
                            </span>
                          )}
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
                      <div className="flex flex-wrap items-center gap-2">
                        {canFastTrackUpgrade && (
                          <FastTrackUpgradeButton
                            submissionId={String(item.id)}
                            priceLabel={fastTrackPriceLabel}
                            compact
                          />
                        )}
                        <Link
                          href={`/submit/${item.id}`}
                          className="shrink-0 rounded-full border border-line bg-canvas px-4 py-1.5 text-[13px] font-semibold text-ink transition hover:bg-surface-2"
                        >
                          Continue
                        </Link>
                      </div>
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

        </>
      ) : tab === "deals" ? (
        <DashboardMemberDeal apps={dealApps} />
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
