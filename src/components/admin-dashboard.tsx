"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  Boxes,
  CircleDollarSign,
  FileText,
  GitCompareArrows,
  LayoutDashboard,
  LogOut,
  Newspaper,
  ShieldCheck,
  Star,
  Users,
} from "lucide-react";
import { AdminAppManager, type AdminAppItem, type AdminCategoryOption } from "@/components/admin-app-manager";
import {
  AdminFeaturedManager,
  type AdminFeaturedOrder,
  type AdminLegacyHotOrder,
} from "@/components/admin-featured-manager";
import { AdminReviewList } from "@/components/admin-review-list";
import { AdminClaimsList, type AdminClaimItem } from "@/components/admin-claims-list";
import {
  AdminClaimedAppsList,
  type AdminClaimedAppItem,
} from "@/components/admin-claimed-apps-list";
import { PickMacAppsIcon } from "@/components/brand-logo";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export interface AdminDashboardSubmission {
  id: string;
  appName: string;
  tagline: string;
  website: string;
  icon: string;
  email: string;
  status: string;
  categoryName: string;
  badgeOk: boolean;
  dealOffer: string;
  createdAt: string;
}

export interface AdminOverviewStats {
  registeredUsers: number;
  totalApps: number;
  activeGoldenApps: number;
  totalRevenueMinor: number;
  blogPosts: number;
  alternativePages: number;
  pendingClaims?: number;
  unclaimedApps?: number;
  claimedApps?: number;
}

type DashboardSection = "overview" | "apps" | "featured" | "claims" | "claimed";

function formatUsdMinor(amountMinor: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

export function AdminDashboard({
  adminEmail,
  supabaseUsersUrl,
  overviewStats,
  apps,
  categories,
  submissions,
  orphanedApprovedSubmissions,
  claims = [],
  claimedApps = [],
  orders,
  legacyOrders,
}: {
  adminEmail: string;
  supabaseUsersUrl?: string;
  overviewStats: AdminOverviewStats;
  apps: AdminAppItem[];
  categories: AdminCategoryOption[];
  submissions: AdminDashboardSubmission[];
  orphanedApprovedSubmissions: AdminDashboardSubmission[];
  claims?: AdminClaimItem[];
  claimedApps?: AdminClaimedAppItem[];
  orders: AdminFeaturedOrder[];
  legacyOrders: AdminLegacyHotOrder[];
}) {
  const pendingClaims = overviewStats.pendingClaims ?? claims.length;
  const unclaimedApps = overviewStats.unclaimedApps ?? 0;
  const claimedCount = overviewStats.claimedApps ?? claimedApps.length;
  const claimProgress =
    overviewStats.totalApps > 0
      ? Math.round((claimedCount / overviewStats.totalApps) * 100)
      : 0;
  const router = useRouter();
  const [section, setSection] = useState<DashboardSection>("overview");
  const [error, setError] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const overviewCards: {
    title: string;
    value: string;
    caption: string;
    icon: typeof LayoutDashboard;
    iconClass: string;
    action: "users" | "apps" | "featured" | "blog" | "alternatives" | "pending" | "claims";
  }[] = [
    {
      title: "Registered users",
      value: overviewStats.registeredUsers.toLocaleString("en-US"),
      caption: "Open Supabase user accounts",
      icon: Users,
      iconClass: "bg-sky-500/10 text-sky-600 dark:text-sky-300",
      action: "users",
    },
    {
      title: "Total apps",
      value: overviewStats.totalApps.toLocaleString("en-US"),
      caption: "Across all listing statuses",
      icon: Boxes,
      iconClass: "bg-violet-500/10 text-violet-600 dark:text-violet-300",
      action: "apps",
    },
    {
      title: "Golden badge apps",
      value: overviewStats.activeGoldenApps.toLocaleString("en-US"),
      caption: "Currently active paid or admin placements",
      icon: Star,
      iconClass: "bg-amber-500/10 text-amber-600 dark:text-amber-300",
      action: "featured",
    },
    {
      title: "Total revenue",
      value: formatUsdMinor(overviewStats.totalRevenueMinor),
      caption: "Recorded featured and legacy Hot Apps payments",
      icon: CircleDollarSign,
      iconClass: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-300",
      action: "featured",
    },
    {
      title: "Blog posts",
      value: overviewStats.blogPosts.toLocaleString("en-US"),
      caption: "Published editorial articles",
      icon: Newspaper,
      iconClass: "bg-amber-500/10 text-amber-600 dark:text-amber-300",
      action: "blog",
    },
    {
      title: "Alternative pages",
      value: overviewStats.alternativePages.toLocaleString("en-US"),
      caption: "Linked from published app listings",
      icon: GitCompareArrows,
      iconClass: "bg-indigo-500/10 text-indigo-600 dark:text-indigo-300",
      action: "alternatives",
    },
    {
      title: "Pending reviews",
      value: submissions.length.toLocaleString("en-US"),
      caption: "Awaiting an admin decision",
      icon: FileText,
      iconClass: "bg-rose-500/10 text-rose-600 dark:text-rose-300",
      action: "pending",
    },
    {
      title: "Pending claims",
      value: pendingClaims.toLocaleString("en-US"),
      caption: "Claim-your-app requests to verify",
      icon: BadgeCheck,
      iconClass: "bg-teal-500/10 text-teal-600 dark:text-teal-300",
      action: "claims",
    },
    {
      title: "Unclaimed apps",
      value: unclaimedApps.toLocaleString("en-US"),
      caption:
        unclaimedApps === 0
          ? "All apps claimed — claim system stopped"
          : "Still claimable by their owners",
      icon: BadgeCheck,
      iconClass: "bg-cyan-500/10 text-cyan-600 dark:text-cyan-300",
      action: "claims",
    },
  ];

  const handleOverviewAction = (action: (typeof overviewCards)[number]["action"]) => {
    switch (action) {
      case "users":
        if (supabaseUsersUrl) {
          window.open(supabaseUsersUrl, "_blank", "noopener,noreferrer");
        } else {
          setError("Supabase user management is unavailable because the project URL is not configured.");
        }
        break;
      case "apps":
        setSection("apps");
        break;
      case "featured":
        setSection("featured");
        break;
      case "blog":
        router.push("/blog");
        break;
      case "alternatives":
        router.push("/alternatives");
        break;
      case "pending":
        document.getElementById("pending-submissions")?.scrollIntoView({ behavior: "smooth" });
        break;
      case "claims":
        setSection("claims");
        break;
    }
  };

  const handleSignOut = async () => {
    setError("");
    setSigningOut(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setError("Supabase is not configured.");
        return;
      }
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        setError("Unable to sign out. Please try again.");
        return;
      }
      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Unable to sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  };

  const navigation: {
    id: DashboardSection;
    label: string;
    icon: typeof LayoutDashboard;
  }[] = [
    { id: "overview", label: "Overview", icon: LayoutDashboard },
    { id: "apps", label: "Manage Apps", icon: Boxes },
    { id: "featured", label: "Featured & Payments", icon: Star },
    { id: "claims", label: "App Claims", icon: BadgeCheck },
    { id: "claimed", label: "Claimed Apps", icon: BadgeCheck },
  ];

  return (
    <div data-admin-page className="min-h-screen bg-[#f4f5f7] text-zinc-950 dark:bg-[#09090b] dark:text-zinc-50">
      <div className="flex min-h-screen flex-col md:flex-row">
        <aside className="flex shrink-0 flex-col bg-[#111318] text-white md:sticky md:top-0 md:h-screen md:w-[260px]">
          <div className="flex items-center gap-3 px-5 py-5">
            <PickMacAppsIcon className="h-10 w-10" />
            <div>
              <p className="text-sm font-bold tracking-tight">PickMacApps</p>
              <p className="mt-0.5 text-[11px] text-white/50">Admin workspace</p>
            </div>
          </div>

          <div className="px-3 pb-3 pt-2 md:flex-1">
            <p className="px-3 pb-2 text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
              Workspace
            </p>
            <nav aria-label="Admin dashboard">
              <div className="flex gap-1 md:flex-col">
                {navigation.map(({ id, label, icon: Icon }) => (
                  <button
                    key={id}
                    type="button"
                    aria-current={section === id ? "page" : undefined}
                    onClick={() => setSection(id)}
                    className={`flex min-h-10 flex-1 items-center gap-3 rounded-xl px-3 text-left text-[13px] font-medium transition md:flex-none ${
                      section === id
                        ? "bg-white/12 text-white"
                        : "text-white/60 hover:bg-white/6 hover:text-white"
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    {label}
                    {id === "apps" && (
                      <span className="ml-auto hidden rounded-md bg-white/10 px-1.5 py-0.5 text-[10px] text-white/65 md:inline">
                        {overviewStats.totalApps}
                      </span>
                    )}
                    {id === "claims" && pendingClaims > 0 && (
                      <span className="ml-auto hidden rounded-md bg-teal-400/20 px-1.5 py-0.5 text-[10px] font-semibold text-teal-200 md:inline">
                        {pendingClaims}
                      </span>
                    )}
                    {id === "claimed" && claimedCount > 0 && (
                      <span className="ml-auto hidden rounded-md bg-emerald-400/20 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-200 md:inline">
                        {claimedCount}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </nav>

            <div className="mt-4 hidden rounded-xl bg-white/5 p-3.5 md:block">
              <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-white/40">
                Claim progress
              </p>
              <div className="mt-2.5 flex items-center justify-between text-xs">
                <span className="text-white/55">Claimed</span>
                <span className="font-semibold text-emerald-300">{claimedCount}</span>
              </div>
              <div className="mt-1.5 flex items-center justify-between text-xs">
                <span className="text-white/55">Remaining to claim</span>
                <span className="font-semibold text-white">{unclaimedApps}</span>
              </div>
              <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-teal-400 transition-all"
                  style={{ width: `${claimProgress}%` }}
                />
              </div>
              <p className="mt-2 text-[11px] text-white/45">{claimProgress}% claimed</p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-3 border-t border-white/10 px-4 py-4">
            <div className="flex min-w-0 items-center gap-2.5">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-blue-500/20 text-blue-300">
                <ShieldCheck className="h-4 w-4" />
              </span>
              <span className="truncate text-xs text-white/70">{adminEmail}</span>
            </div>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              aria-label="Sign out"
              title="Sign out"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/55 transition hover:bg-white/10 hover:text-white disabled:opacity-50"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-7 sm:px-7 sm:py-9 lg:px-10">
          <div className="mx-auto max-w-6xl">
            <header className="mb-8 flex flex-wrap items-start justify-between gap-4">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-zinc-500 dark:text-zinc-400">
                  PickMacApps / Admin
                </p>
                <h1 className="mt-2 text-2xl font-bold tracking-tight sm:text-3xl">
                  {section === "overview"
                    ? "Overview"
                    : section === "apps"
                      ? "Manage Apps"
                      : section === "claims"
                        ? "App Claims"
                        : section === "claimed"
                          ? "Claimed Apps"
                          : "Featured & Payments"}
                </h1>
                <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
                  {section === "overview"
                    ? "Platform growth, content, and revenue at a glance."
                    : section === "apps"
                      ? "Edit, remove, and review the published app directory."
                      : section === "claims"
                        ? "Verify proof URLs and bind claimed apps to their owners."
                        : section === "claimed"
                          ? "Apps already bound to an owner account after an approved claim."
                          : "Manage featured pricing, placements, and paid orders."}
                </p>
              </div>
              <span className="inline-flex items-center gap-2 rounded-full border border-emerald-500/20 bg-emerald-500/10 px-3 py-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                Admin session
              </span>
            </header>

            {error && (
              <p role="alert" className="mb-5 rounded-xl border border-rose-500/25 bg-rose-500/10 px-4 py-3 text-sm text-rose-600 dark:text-rose-400">
                {error}
              </p>
            )}

            {section === "overview" ? (
              <section aria-label="Overview" className="space-y-8">
                <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                  {overviewCards.map(({ title, value, caption, icon: Icon, iconClass, action }) => (
                    <button
                      key={title}
                      type="button"
                      onClick={() => handleOverviewAction(action)}
                      className="group w-full rounded-2xl border border-zinc-200/80 bg-white p-5 text-left shadow-sm transition hover:-translate-y-0.5 hover:border-zinc-300 hover:shadow-md focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:border-white/10 dark:bg-[#141416] dark:hover:border-white/20"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <span className={`flex h-11 w-11 items-center justify-center rounded-xl ${iconClass}`}>
                          <Icon className="h-5 w-5" />
                        </span>
                        <span aria-hidden="true" className="mt-1 text-xs text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-blue-600">↗</span>
                      </div>
                      <p className="mt-5 text-[13px] font-medium text-zinc-500 dark:text-zinc-400">
                        {title}
                      </p>
                      <p className="mt-1 text-3xl font-bold tracking-tight text-zinc-950 dark:text-white">
                        {value}
                      </p>
                      <p className="mt-2 text-xs text-zinc-500 dark:text-zinc-500">{caption}</p>
                    </button>
                  ))}
                </div>

                <section id="pending-submissions">
                  <div className="mb-4">
                    <h2 className="text-lg font-bold tracking-tight">Pending submissions</h2>
                    <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                      Approve submissions to publish them, or reject them.
                    </p>
                  </div>
                  <AdminReviewList items={submissions} />
                </section>

                {orphanedApprovedSubmissions.length > 0 && (
                  <section>
                    <div className="mb-4">
                      <h2 className="text-lg font-bold tracking-tight">
                        Approved submissions missing app listings
                      </h2>
                      <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                        Restore these approved submissions to the public app directory.
                      </p>
                    </div>
                    <AdminReviewList items={orphanedApprovedSubmissions} mode="restore" />
                  </section>
                )}
              </section>
            ) : section === "apps" ? (
              <section aria-label="Manage apps">
                <AdminAppManager apps={apps} categories={categories} />
              </section>
            ) : section === "claims" ? (
              <section aria-label="App claims" className="space-y-4">
                <p className="text-sm text-zinc-500 dark:text-zinc-400">
                  {unclaimedApps === 0
                    ? "Every app has an owner — the claim system has stopped."
                    : `${unclaimedApps} of ${overviewStats.totalApps} apps are still unclaimed.`}
                </p>
                <AdminClaimsList items={claims} />
              </section>
            ) : section === "claimed" ? (
              <section aria-label="Claimed apps">
                <AdminClaimedAppsList
                  items={claimedApps}
                  remainingCount={unclaimedApps}
                  claimedCount={claimedCount}
                />
              </section>
            ) : (
              <section aria-label="Featured and payments">
                <AdminFeaturedManager apps={apps} orders={orders} legacyOrders={legacyOrders} />
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
