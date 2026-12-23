import { Suspense } from "react";
import type { Metadata } from "next";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { isAdminUser } from "@/lib/admin-auth";
import { countAlternativeTargets, mapCatalogPosts } from "@/lib/catalog";
import {
  AdminDashboard,
  type AdminOverviewStats,
  type AdminDashboardSubmission,
} from "@/components/admin-dashboard";
import type {
  AdminFeaturedOrder,
  AdminLegacyHotOrder,
} from "@/components/admin-featured-manager";
import { AdminLoginForm } from "@/components/admin-login-form";
import type {
  AdminAppItem,
  AdminCategoryOption,
} from "@/components/admin-app-manager";
import type { AdminClaimItem } from "@/components/admin-claims-list";
import type { AdminClaimedAppItem } from "@/components/admin-claimed-apps-list";
import type { AdminUserItem } from "@/components/admin-users-list";
import { LAUNCH_PLANS, type LaunchPlan } from "@/lib/dodo";
import { getDomainRating, getPromoOffer, getWindowsApps } from "@/lib/site-metrics";
import { isWithinFeaturedWindow } from "@/lib/featured-window";
import type { AdminFeaturedAppStat } from "@/components/admin-featured-stats";
import type { AdminDailyApprovedGroup } from "@/components/admin-daily-approved";

export const metadata: Metadata = {
  title: "Admin Dashboard",
  description: "Manage apps and review submissions.",
  robots: {
    index: false,
    follow: false,
    nocache: true,
    googleBot: {
      index: false,
      follow: false,
      noimageindex: true,
    },
  },
};

type ServiceClient = NonNullable<ReturnType<typeof createSupabaseServiceClient>>;
type ServerClient = NonNullable<Awaited<ReturnType<typeof createSupabaseServerClient>>>;

async function listAllAuthUsers(client: ServiceClient) {
  const pageSize = 1000;
  let page = 1;
  const users: Array<{
    id: string;
    email: string;
    providers: string[];
    primaryProvider: string;
    isAdmin: boolean;
    isBanned: boolean;
    emailConfirmed: boolean;
    avatarUrl: string;
    createdAt: string;
    lastSignInAt: string;
  }> = [];

  while (true) {
    const { data, error } = await client.auth.admin.listUsers({
      page,
      perPage: pageSize,
    });
    if (error) {
      throw new Error(`Unable to list registered users: ${error.message}`);
    }

    const nowMs = Date.now();
    for (const user of data.users) {
      const metaProviders = Array.isArray(user.app_metadata?.providers)
        ? user.app_metadata.providers.map((p: unknown) => String(p).toLowerCase())
        : [];
      const identityProviders = Array.isArray(user.identities)
        ? user.identities.map((id) => String(id.provider || "").toLowerCase()).filter(Boolean)
        : [];
      const primaryRaw =
        typeof user.app_metadata?.provider === "string"
          ? user.app_metadata.provider.toLowerCase()
          : identityProviders[0] || metaProviders[0] || "email";
      const providers = Array.from(
        new Set([primaryRaw, ...metaProviders, ...identityProviders].filter(Boolean)),
      );
      const bannedUntilMs = user.banned_until ? Date.parse(user.banned_until) : NaN;
      const isBanned = Number.isFinite(bannedUntilMs) && bannedUntilMs > nowMs;

      users.push({
        id: user.id,
        email: user.email ?? "",
        providers,
        primaryProvider: primaryRaw,
        isAdmin: user.app_metadata?.role === "admin",
        isBanned,
        emailConfirmed: Boolean(user.email_confirmed_at),
        avatarUrl:
          typeof user.user_metadata?.avatar_url === "string"
            ? user.user_metadata.avatar_url
            : "",
        createdAt: user.created_at ?? "",
        lastSignInAt: user.last_sign_in_at ?? "",
      });
    }
    if (data.users.length < pageSize) return users;
    page += 1;
  }
}

async function getTotalRevenueMinor(client: ServerClient): Promise<number> {
  const pageSize = 1000;
  let offset = 0;
  let total = 0;

  while (true) {
    const { data, error } = await client
      .from("featured_orders")
      .select("payment_id, amount_minor")
      .in("status", ["paid", "revoked"])
      .order("paid_at", { ascending: true })
      .order("payment_id", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new Error(`Unable to calculate total Dodo revenue: ${error.message}`);
    }

    const rows = data ?? [];
    for (const row of rows) {
      const amount = Number(row.amount_minor);
      if (!Number.isSafeInteger(amount) || amount < 0) {
        throw new Error("A featured order has an invalid revenue amount.");
      }
      total += amount;
      if (!Number.isSafeInteger(total)) {
        throw new Error("Total featured revenue exceeds the supported amount.");
      }
    }

    if (rows.length < pageSize) return total;
    offset += pageSize;
  }
}

async function getLegacyHotAppsRevenueMinor(client: ServerClient): Promise<number> {
  const pageSize = 1000;
  let offset = 0;
  let total = 0;

  while (true) {
    const { data, error } = await client
      .from("legacy_hot_app_orders")
      .select("amount_minor")
      .eq("status", "paid")
      .order("paid_at", { ascending: true })
      .order("payment_id", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new Error(`Unable to calculate legacy Hot Apps revenue: ${error.message}`);
    }

    const rows = data ?? [];
    for (const row of rows) {
      const amount = Number(row.amount_minor);
      if (!Number.isSafeInteger(amount) || amount < 0) {
        throw new Error("A legacy Hot Apps order has an invalid revenue amount.");
      }
      total += amount;
      if (!Number.isSafeInteger(total)) {
        throw new Error("Total legacy Hot Apps revenue exceeds the supported amount.");
      }
    }

    if (rows.length < pageSize) return total;
    offset += pageSize;
  }
}

async function countPublishedAlternativePages(client: ServerClient): Promise<number> {
  const pageSize = 1000;
  let offset = 0;
  const appRows: Array<{ alternatives: string[] }> = [];

  while (true) {
    const { data, error } = await client
      .from("apps")
      .select("id, alternatives")
      .eq("status", "published")
      .order("id", { ascending: true })
      .range(offset, offset + pageSize - 1);

    if (error) {
      throw new Error(`Unable to count alternative pages: ${error.message}`);
    }

    const rows = data ?? [];
    appRows.push(
      ...rows.map((row) => ({
        alternatives: Array.isArray(row.alternatives)
          ? row.alternatives.map(String)
          : [],
      })),
    );

    if (rows.length < pageSize) {
      return countAlternativeTargets(appRows);
    }
    offset += pageSize;
  }
}

async function AdminContent() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return (
      <AdminLoginForm
        configurationError="Admin sign-in is unavailable because Supabase is not configured."
      />
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) return <AdminLoginForm />;
  if (!isAdminUser(user)) {
    return <AdminLoginForm accessDeniedEmail={user.email ?? "this account"} />;
  }

  const serviceClient = createSupabaseServiceClient();
  if (!serviceClient) {
    throw new Error("Supabase service client is required for registered-user statistics.");
  }
  const now = new Date().toISOString();

  const [
    { data: submissionRows, error: submissionError },
    { data: approvedSubmissionRows, error: approvedSubmissionError },
    { data: adminDraftRows },
    { data: appRows, error: appError },
    { data: categoryRows, error: categoryError },
    { data: orderRows, error: orderError },
    { data: legacyOrderRows, error: legacyOrderError },
    { count: totalApps, error: totalAppsError },
    { count: activeGoldenApps, error: activeGoldenAppsError },
    authUsers,
    totalRevenueMinor,
    legacyHotAppsRevenueMinor,
    alternativePages,
  ] = await Promise.all([
    supabase
      .from("submissions")
      .select("id, app_name, tagline, website, icon, email, status, submission_tier, scheduled_for, category_name, badge_ok, deal_offer, created_at")
      .in("status", ["pending", "awaiting_payment", "scheduled"])
      .order("submission_tier", { ascending: true })
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("submissions")
      .select("id, app_name, tagline, website, icon, email, status, category_name, badge_ok, deal_offer, created_at")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(1000),
    supabase
      .from("submissions")
      .select("id, app_name, tagline, website, icon, email, status, category_name, badge_ok, deal_offer, created_at")
      .eq("status", "draft")
      .is("user_id", null)
      .order("updated_at", { ascending: false })
      .limit(50),
    supabase
      .from("apps")
      .select("id, slug, name, tagline, description, website, icon, category, category_name, pricing, price_label, status, featured_source, featured_at, featured_until, editor_choice, has_paid_backlink, check_badge, is_verified, is_fast_track, developer_name, social_links, created_at")
      .order("created_at", { ascending: false })
      .limit(1000),
    supabase.from("categories").select("slug, name").order("sort_order").order("name"),
    supabase
      .from("featured_orders")
      .select("payment_id, app_id, app_name, plan, duration_days, amount_minor, currency, paid_at, starts_at, expires_at, status")
      .order("paid_at", { ascending: false })
      .limit(500),
    supabase
      .from("legacy_hot_app_orders")
      .select("payment_id, product_id, app_id, app_name, duration_days, amount_minor, currency, paid_at, status")
      .order("paid_at", { ascending: false })
      .limit(500),
    supabase.from("apps").select("id", { count: "exact", head: true }),
    supabase
      .from("apps")
      .select("id", { count: "exact", head: true })
      .eq("status", "published")
      .in("featured_source", ["paid", "admin"])
      .lte("featured_at", now)
      .gt("featured_until", now),
    listAllAuthUsers(serviceClient).catch((err) => {
      console.error("Unable to list auth users; continuing with an empty users list:", err);
      return [] as Awaited<ReturnType<typeof listAllAuthUsers>>;
    }),
    getTotalRevenueMinor(serviceClient),
    getLegacyHotAppsRevenueMinor(serviceClient),
    countPublishedAlternativePages(supabase),
  ]);

  if (submissionError) {
    throw new Error(`Unable to load admin submissions: ${submissionError.message}`);
  }
  if (approvedSubmissionError) {
    throw new Error(`Unable to load approved submissions: ${approvedSubmissionError.message}`);
  }
  if (appError) throw new Error(`Unable to load apps: ${appError.message}`);
  if (categoryError) throw new Error(`Unable to load app categories: ${categoryError.message}`);
  if (orderError) throw new Error(`Unable to load paid featured orders: ${orderError.message}`);
  if (legacyOrderError) {
    throw new Error(`Unable to load legacy Hot Apps orders: ${legacyOrderError.message}`);
  }
  if (totalAppsError) throw new Error(`Unable to count apps: ${totalAppsError.message}`);
  if (activeGoldenAppsError) {
    throw new Error(`Unable to count active golden-badge apps: ${activeGoldenAppsError.message}`);
  }
  if (totalApps === null || activeGoldenApps === null) {
    throw new Error("Supabase did not return the app counts.");
  }

  // Claim-system data (supabase/claim-system.sql). Non-fatal: before that
  // migration runs, apps.user_id / app_claims may not exist — treat every app
  // as unclaimed and show no pending claims instead of breaking the dashboard.
  const appOwnerById = new Map<string, string | null>();
  let ownersKnown = false;
  try {
    const { data: ownerRows, error: ownerError } = await supabase
      .from("apps")
      .select("id, user_id")
      .limit(1000);
    if (!ownerError && ownerRows) {
      ownersKnown = true;
      for (const row of ownerRows) {
        appOwnerById.set(String(row.id), row.user_id ? String(row.user_id) : null);
      }
    }
  } catch {
    ownersKnown = false;
  }
  const unclaimedApps = ownersKnown
    ? (appRows ?? []).filter((row) => !appOwnerById.get(String(row.id))).length
    : totalApps;

  let claims: AdminClaimItem[] = [];
  try {
    const { data: claimRows, error: claimError } = await supabase
      .from("app_claims")
      .select("id, app_id, user_id, claim_url, status, created_at")
      .eq("status", "pending")
      .order("created_at", { ascending: false })
      .limit(100);
    if (!claimError && claimRows) {
      const appById = new Map(
        (appRows ?? []).map((row) => [
          String(row.id),
          {
            slug: String(row.slug || ""),
            name: String(row.name || "Untitled"),
            website: String(row.website || ""),
            icon: String(row.icon || ""),
          },
        ]),
      );
      const claimantIds = [
        ...new Set(
          claimRows
            .map((row) => (row.user_id ? String(row.user_id) : null))
            .filter((id): id is string => Boolean(id)),
        ),
      ];
      const claimantById = new Map<string, { name: string; email: string }>();
      if (claimantIds.length > 0) {
        const { data: profileRows } = await supabase
          .from("profiles")
          .select("id, name, username")
          .in("id", claimantIds);
        for (const profile of profileRows ?? []) {
          claimantById.set(String(profile.id), {
            name: String(profile.name || ""),
            email: "",
          });
        }
        for (const claimantId of claimantIds) {
          try {
            const { data: claimant } = await serviceClient.auth.admin.getUserById(claimantId);
            if (claimant?.user) {
              const existing = claimantById.get(claimantId) ?? { name: "", email: "" };
              claimantById.set(claimantId, {
                ...existing,
                email: claimant.user.email ?? existing.email,
              });
            }
          } catch {
            // Profile name / id fallback is enough for review.
          }
        }
      }
      claims = claimRows.map((row) => {
        const appInfo = appById.get(String(row.app_id));
        const claimant = row.user_id ? claimantById.get(String(row.user_id)) : undefined;
        return {
          id: String(row.id),
          appId: String(row.app_id),
          appName: appInfo?.name ?? "Unknown app",
          appSlug: appInfo?.slug ?? "",
          appWebsite: appInfo?.website ?? "",
          appIcon: appInfo?.icon ?? "",
          userId: row.user_id ? String(row.user_id) : null,
          claimantName: claimant?.name ?? "",
          claimantEmail: claimant?.email ?? "",
          claimUrl: String(row.claim_url || ""),
          status: String(row.status || "pending"),
          createdAt: String(row.created_at || ""),
        };
      });
    }
  } catch {
    claims = [];
  }

  // Apps that already have an owner (approved claims set apps.user_id).
  const claimedAppRowsAll = ownersKnown
    ? (appRows ?? []).filter((row) => appOwnerById.get(String(row.id)))
    : [];
  const claimedAppsTotal = claimedAppRowsAll.length;
  let claimedApps: AdminClaimedAppItem[] = [];
  try {
    const sample = claimedAppRowsAll.slice(0, 100);
    const ownerIds = [
      ...new Set(
        sample
          .map((row) => appOwnerById.get(String(row.id)))
          .filter((id): id is string => Boolean(id)),
      ),
    ];
    const ownerById = new Map<
      string,
      { name: string; username: string; email: string }
    >();
    if (ownerIds.length > 0) {
      const { data: ownerProfiles } = await supabase
        .from("profiles")
        .select("id, name, username")
        .in("id", ownerIds);
      for (const profile of ownerProfiles ?? []) {
        ownerById.set(String(profile.id), {
          name: String(profile.name || ""),
          username: String(profile.username || ""),
          email: "",
        });
      }
      for (const ownerId of ownerIds) {
        try {
          const { data: owner } = await serviceClient.auth.admin.getUserById(ownerId);
          if (owner?.user) {
            const existing = ownerById.get(ownerId) ?? {
              name: "",
              username: "",
              email: "",
            };
            ownerById.set(ownerId, {
              ...existing,
              email: owner.user.email ?? existing.email,
            });
          }
        } catch {
          // Owner name/id fallback is enough for the list.
        }
      }
    }
    claimedApps = sample.map((row) => {
      const ownerId = appOwnerById.get(String(row.id)) ?? "";
      const owner = ownerById.get(ownerId);
      return {
        id: String(row.id),
        slug: String(row.slug || ""),
        name: String(row.name || "Untitled"),
        tagline: String(row.tagline || ""),
        icon: String(row.icon || ""),
        ownerName: owner?.name ?? "",
        ownerUsername: owner?.username ?? "",
        ownerEmail: owner?.email ?? "",
      };
    });
  } catch {
    claimedApps = [];
  }

  // Registered users list: auth accounts enriched with profile names,
  // submission counts (by user_id, falling back to email), and owned-app
  // counts from appOwnerById. Non-fatal: failures degrade to zero counts.
  const adminUsers: AdminUserItem[] = await (async () => {
    const profileById = new Map<string, { name: string; username: string; avatarUrl: string }>();
    const submittedByUserId = new Map<string, number>();
    const submittedByEmail = new Map<string, number>();
    try {
      const fetchProfiles = async () => {
        const ids = authUsers.map((user) => user.id);
        for (let i = 0; i < ids.length; i += 500) {
          const chunk = ids.slice(i, i + 500);
          const { data, error } = await serviceClient
            .from("profiles")
            .select("id, name, username, avatar_url")
            .in("id", chunk);
          if (error || !data) break;
          for (const row of data) {
            profileById.set(String(row.id), {
              name: String(row.name || ""),
              username: String(row.username || ""),
              avatarUrl: String(row.avatar_url || ""),
            });
          }
        }
      };
      const fetchSubmissionCounts = async () => {
        const pageSize = 1000;
        for (let offset = 0; ; offset += pageSize) {
          const { data, error } = await serviceClient
            .from("submissions")
            .select("user_id, email")
            .range(offset, offset + pageSize - 1);
          if (error || !data) break;
          for (const row of data) {
            if (row.user_id) {
              const key = String(row.user_id);
              submittedByUserId.set(key, (submittedByUserId.get(key) ?? 0) + 1);
            } else if (row.email) {
              const key = String(row.email).trim().toLowerCase();
              if (key) submittedByEmail.set(key, (submittedByEmail.get(key) ?? 0) + 1);
            }
          }
          if (data.length < pageSize) break;
        }
      };
      await Promise.all([fetchProfiles(), fetchSubmissionCounts()]);
    } catch {
      // Counts fall back to zero; the auth user list still renders.
    }
    const ownedByUserId = new Map<string, number>();
    if (ownersKnown) {
      for (const ownerId of appOwnerById.values()) {
        if (ownerId) ownedByUserId.set(ownerId, (ownedByUserId.get(ownerId) ?? 0) + 1);
      }
    }
    return authUsers
      .map((user) => {
        const profile = profileById.get(user.id);
        return {
          id: user.id,
          email: user.email,
          name: profile?.name ?? "",
          username: profile?.username ?? "",
          avatarUrl: profile?.avatarUrl || user.avatarUrl || "",
          providers: user.providers,
          primaryProvider: user.primaryProvider,
          isAdmin: user.isAdmin,
          isBanned: user.isBanned,
          emailConfirmed: user.emailConfirmed,
          submittedCount:
            submittedByUserId.get(user.id) ??
            submittedByEmail.get(user.email.trim().toLowerCase()) ??
            0,
          ownedCount: ownedByUserId.get(user.id) ?? 0,
          createdAt: user.createdAt,
          lastSignInAt: user.lastSignInAt,
        };
      })
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt) || a.email.localeCompare(b.email));
  })();

  const submissions: AdminDashboardSubmission[] = (submissionRows ?? [])
    .map((row) => ({
      id: String(row.id),
      appName: String(row.app_name || "Untitled"),
      tagline: String(row.tagline || ""),
      website: String(row.website || ""),
      icon: String(row.icon || ""),
      email: String(row.email || ""),
      status: String(row.status || "pending"),
      submissionTier: row.submission_tier === "fast_track" ? "fast_track" : "free",
      scheduledFor: row.scheduled_for ? String(row.scheduled_for) : "",
      categoryName: String(row.category_name || "Productivity"),
      badgeOk: Boolean(row.badge_ok),
      dealOffer: String(row.deal_offer || ""),
      createdAt: String(row.created_at || ""),
    }))
    .sort((a, b) => {
      if (a.submissionTier !== b.submissionTier) {
        return a.submissionTier === "fast_track" ? -1 : 1;
      }
      return Date.parse(b.createdAt) - Date.parse(a.createdAt);
    });

  const apps: AdminAppItem[] = (appRows ?? []).map((row) => {
    const rawSocial =
      row.social_links && typeof row.social_links === "object"
        ? (row.social_links as Record<string, unknown>)
        : {};
    const rawX =
      typeof rawSocial.x === "string"
        ? rawSocial.x.trim()
        : typeof rawSocial.twitter === "string"
          ? rawSocial.twitter.trim()
          : "";
    const normalizedX = rawX
      .replace(/^https?:\/\/(?:www\.)?(?:x\.com|twitter\.com)\//i, "")
      .replace(/^@+/, "")
      .split(/[/?#]/)[0]
      ?.trim() || "";
    return {
      id: String(row.id),
      slug: String(row.slug || ""),
      name: String(row.name || "Untitled"),
      tagline: String(row.tagline || ""),
      description: String(row.description || ""),
      website: String(row.website || ""),
      icon: String(row.icon || ""),
      category: String(row.category || ""),
      categoryName: String(row.category_name || ""),
      pricing: String(row.pricing || "free"),
      priceLabel: String(row.price_label || ""),
      status: String(row.status || "draft"),
      featuredSource:
        row.featured_source === "paid" || row.featured_source === "admin"
          ? row.featured_source
          : null,
      featuredAt: row.featured_at ? String(row.featured_at) : null,
      featuredUntil: row.featured_until ? String(row.featured_until) : null,
      editorChoice: Boolean(row.editor_choice),
      hasPaidBacklink: Boolean(row.has_paid_backlink),
      userId: appOwnerById.get(String(row.id)) ?? null,
      badgeVerified: Boolean(row.check_badge || row.is_verified),
      developerName: row.developer_name ? String(row.developer_name) : "",
      xHandle: normalizedX,
    };
  });

  const normalize = (value: unknown) => String(value ?? "").trim().toLowerCase();
  const seenOrphanKeys = new Set<string>();
  const orphanedApprovedSubmissions: AdminDashboardSubmission[] = (approvedSubmissionRows ?? [])
    .filter((submission) => {
      const submissionId = String(submission.id);
      const appName = normalize(submission.app_name);
      const website = normalize(submission.website);
      const alreadyListed = (appRows ?? []).some((app) =>
        String(app.id) === submissionId ||
        normalize(app.name) === appName ||
        (website !== "" && normalize(app.website) === website),
      );
      if (alreadyListed) return false;

      const duplicateKey = website || appName || submissionId;
      if (seenOrphanKeys.has(duplicateKey)) return false;
      seenOrphanKeys.add(duplicateKey);
      return true;
    })
    .map((row) => ({
      id: String(row.id),
      appName: String(row.app_name || "Untitled"),
      tagline: String(row.tagline || ""),
      website: String(row.website || ""),
      icon: String(row.icon || ""),
      email: String(row.email || ""),
      status: String(row.status || "approved"),
      categoryName: String(row.category_name || "Productivity"),
      badgeOk: Boolean(row.badge_ok),
      dealOffer: String(row.deal_offer || ""),
      createdAt: String(row.created_at || ""),
    }));

  const categories: AdminCategoryOption[] = (categoryRows ?? []).map((category) => ({
    slug: String(category.slug),
    name: String(category.name),
  }));

  const orders: AdminFeaturedOrder[] = (orderRows ?? []).map((row) => ({
    paymentId: String(row.payment_id),
    appId: row.app_id ? String(row.app_id) : null,
    appName: String(row.app_name),
    plan: String(row.plan) as LaunchPlan,
    durationDays: Number(row.duration_days),
    amountMinor: Number(row.amount_minor),
    currency: String(row.currency),
    paidAt: String(row.paid_at),
    startsAt: String(row.starts_at),
    expiresAt: String(row.expires_at),
    status: String(row.status) as AdminFeaturedOrder["status"],
  }));
  const legacyOrders: AdminLegacyHotOrder[] = (legacyOrderRows ?? []).map((row) => ({
    paymentId: String(row.payment_id),
    productId: String(row.product_id),
    appId: row.app_id ? String(row.app_id) : null,
    appName: row.app_name ? String(row.app_name) : null,
    durationDays: Number(row.duration_days),
    amountMinor: Number(row.amount_minor),
    currency: String(row.currency),
    paidAt: String(row.paid_at),
    status: String(row.status) as AdminLegacyHotOrder["status"],
  }));
  const combinedRevenueMinor = totalRevenueMinor + legacyHotAppsRevenueMinor;
  if (!Number.isSafeInteger(combinedRevenueMinor)) {
    throw new Error("Total Dodo revenue exceeds the supported amount.");
  }

  const nowMs = Date.parse(now);
  const activePaidFeatured = apps.filter(
    (app) =>
      app.status === "published" &&
      app.featuredSource === "paid" &&
      (!app.featuredAt || Date.parse(app.featuredAt) <= nowMs) &&
      (!app.featuredUntil || Date.parse(app.featuredUntil) > nowMs),
  ).length;

  const overviewStats: AdminOverviewStats = {
    registeredUsers: authUsers.length,
    totalApps,
    activeGoldenApps,
    activePaidFeatured,
    totalRevenueMinor: combinedRevenueMinor,
    blogPosts: mapCatalogPosts().length,
    alternativePages,
    pendingClaims: claims.length,
    unclaimedApps,
    claimedApps: claimedAppsTotal,
  };

  const [domainRating, promoOffer, windowsApps] = await Promise.all([
    getDomainRating(),
    getPromoOffer(),
    getWindowsApps(),
  ]);

  const sevenDaysAgoDate = new Date(Date.now() - 6 * 86_400_000).toISOString().slice(0, 10);
  const [{ data: clickRows }, { data: profileRows }] = await Promise.all([
    serviceClient
      .from("app_click_daily")
      .select("app_id, click_date, click_source, clicks")
      .gte("click_date", sevenDaysAgoDate),
    serviceClient
      .from("profiles")
      .select("id, name, x_handle"),
  ]);

  const profileById = new Map<string, { name: string; xHandle: string }>();
  for (const p of profileRows ?? []) {
    const rawX = typeof p.x_handle === "string" ? p.x_handle.trim().replace(/^@+/, "") : "";
    profileById.set(String(p.id), {
      name: String(p.name || ""),
      xHandle: rawX,
    });
  }

  const clicksByAppId = new Map<
    string,
    { featuredCard: number; outbound: number; daily: Map<string, { featuredCard: number; outbound: number }> }
  >();
  for (const row of clickRows ?? []) {
    const appId = String(row.app_id);
    const date = String(row.click_date).slice(0, 10);
    const count = typeof row.clicks === "number" ? row.clicks : 0;
    const entry = clicksByAppId.get(appId) ?? {
      featuredCard: 0,
      outbound: 0,
      daily: new Map(),
    };
    const dayEntry = entry.daily.get(date) ?? { featuredCard: 0, outbound: 0 };
    if (row.click_source === "outbound_website") {
      entry.outbound += count;
      dayEntry.outbound += count;
    } else {
      entry.featuredCard += count;
      dayEntry.featuredCard += count;
    }
    entry.daily.set(date, dayEntry);
    clicksByAppId.set(appId, entry);
  }

  const featuredStats: AdminFeaturedAppStat[] = apps
    .filter(
      (app) =>
        app.status === "published" &&
        Boolean(app.featuredSource || app.editorChoice) &&
        isWithinFeaturedWindow(app.featuredAt, app.featuredUntil, nowMs),
    )
    .sort((a, b) => (Date.parse(b.featuredAt || "") || 0) - (Date.parse(a.featuredAt || "") || 0))
    .map((app) => {
      const profileInfo = app.userId ? profileById.get(app.userId) : undefined;
      const clicks = clicksByAppId.get(app.id);
      const featuredCardClicks7d = clicks?.featuredCard ?? 0;
      const outboundClicks7d = clicks?.outbound ?? 0;
      return {
        id: app.id,
        slug: app.slug,
        name: app.name,
        tagline: app.tagline,
        icon: app.icon,
        developerName: profileInfo?.name || app.developerName || "",
        xHandle: app.xHandle || profileInfo?.xHandle || "",
        featuredSource: app.featuredSource,
        featuredAt: app.featuredAt,
        featuredUntil: app.featuredUntil,
        featuredCardClicks7d,
        outboundClicks7d,
        totalClicks7d: featuredCardClicks7d + outboundClicks7d,
        dailyClicks: [...(clicks?.daily.entries() ?? [])]
          .sort(([a], [b]) => a.localeCompare(b))
          .map(([date, val]) => ({ date, featuredCard: val.featuredCard, outbound: val.outbound })),
      };
    });

  const todayIso = new Date().toISOString().slice(0, 10);
  const yesterdayIso = new Date(Date.now() - 86_400_000).toISOString().slice(0, 10);
  const fourteenDaysAgoIso = new Date(Date.now() - 14 * 86_400_000).toISOString().slice(0, 10);
  const dailyBuckets = new Map<string, AdminDailyApprovedGroup["apps"]>();
  for (const row of appRows ?? []) {
    if (String(row.status) !== "published") continue;
    const createdIso = row.created_at ? String(row.created_at) : "";
    const dateKey = createdIso.slice(0, 10);
    if (!dateKey || dateKey < fourteenDaysAgoIso) continue;

    const appId = String(row.id);
    const ownerId = appOwnerById.get(appId) ?? null;
    const profileInfo = ownerId ? profileById.get(ownerId) : undefined;
    const matchingApp = apps.find((a) => a.id === appId);
    const isGolden = Boolean(
      (row.featured_source || row.editor_choice) &&
        isWithinFeaturedWindow(row.featured_at, row.featured_until, nowMs),
    );
    const tier = isGolden
      ? "golden"
      : row.is_fast_track
        ? "fast_track"
        : row.check_badge || row.is_verified
          ? "blue"
          : "free";

    const list = dailyBuckets.get(dateKey) ?? [];
    list.push({
      id: appId,
      slug: String(row.slug || ""),
      name: String(row.name || "Untitled"),
      tagline: String(row.tagline || ""),
      icon: String(row.icon || ""),
      categoryName: String(row.category_name || "Utilities"),
      tier,
      makerName: profileInfo?.name || matchingApp?.developerName || "",
      xHandle: matchingApp?.xHandle || profileInfo?.xHandle || "",
      createdAt: createdIso,
    });
    dailyBuckets.set(dateKey, list);
  }

  const dailyApprovedGroups: AdminDailyApprovedGroup[] = [...dailyBuckets.entries()]
    .sort(([a], [b]) => b.localeCompare(a))
    .map(([date, groupApps]) => {
      const formatted = new Intl.DateTimeFormat("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
        timeZone: "UTC",
      }).format(new Date(`${date}T00:00:00.000Z`));
      const label =
        date === todayIso
          ? `Today · ${formatted}`
          : date === yesterdayIso
            ? `Yesterday · ${formatted}`
            : formatted;
      return { date, label, apps: groupApps };
    });

  const adminDrafts: AdminDashboardSubmission[] = (adminDraftRows ?? []).map((row) => ({
    id: String(row.id),
    appName: String(row.app_name || "Untitled Mac App"),
    tagline: String(row.tagline || ""),
    website: String(row.website || ""),
    icon: String(row.icon || ""),
    email: String(row.email || ""),
    status: String(row.status || "draft"),
    categoryName: String(row.category_name || "Productivity"),
    badgeOk: Boolean(row.badge_ok),
    dealOffer: String(row.deal_offer || ""),
    createdAt: String(row.created_at || ""),
  }));

  return (
    <AdminDashboard
      adminEmail={user.email ?? ""}
      initialDomainRating={domainRating}
      initialPromoOffer={promoOffer}
      initialWindowsApps={windowsApps}
      adminDrafts={adminDrafts}
      overviewStats={overviewStats}
      apps={apps}
      featuredStats={featuredStats}
      dailyApprovedGroups={dailyApprovedGroups}
      categories={categories}
      users={adminUsers}
      submissions={submissions}
      orphanedApprovedSubmissions={orphanedApprovedSubmissions}
      claims={claims}
      claimedApps={claimedApps}
      orders={orders}
      legacyOrders={legacyOrders}
    />
  );
}

export default function AdminPage() {
  return (
    <Suspense fallback={<div data-admin-page className="min-h-screen bg-[#f4f5f7] dark:bg-[#09090b]" />}>
      <AdminContent />
    </Suspense>
  );
}
