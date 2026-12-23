"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  BadgeCheck,
  BarChart3,
  Boxes,
  CalendarDays,
  CircleDollarSign,
  ExternalLink,
  FileText,
  GitCompareArrows,
  LayoutDashboard,
  LogOut,
  Newspaper,
  Plus,
  PlusCircle,
  ShieldCheck,
  Star,
  Tag,
  TrendingUp,
  Users,
} from "lucide-react";
import type { PromoOfferConfig, WindowsAppItem } from "@/lib/site-metrics";
import { AdminAppManager, type AdminAppItem, type AdminCategoryOption } from "@/components/admin-app-manager";
import {
  AdminFeaturedManager,
  type AdminFeaturedOrder,
  type AdminLegacyHotOrder,
} from "@/components/admin-featured-manager";
import { AdminReviewList } from "@/components/admin-review-list";
import { AdminFeaturedStats, type AdminFeaturedAppStat } from "@/components/admin-featured-stats";
import { AdminDailyApproved, type AdminDailyApprovedGroup } from "@/components/admin-daily-approved";
import { InlineAlert } from "@/components/inline-alert";
import { AdminClaimsList, type AdminClaimItem } from "@/components/admin-claims-list";
import {
  AdminClaimedAppsList,
  type AdminClaimedAppItem,
} from "@/components/admin-claimed-apps-list";
import { AdminUsersList, type AdminUserItem } from "@/components/admin-users-list";
import { AdminPaidFeaturedList } from "@/components/admin-paid-featured-list";
import { PickMacAppsIcon } from "@/components/brand-logo";
import { SubmitForm } from "@/components/submit-form";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";

export interface AdminDashboardSubmission {
  id: string;
  appName: string;
  tagline: string;
  website: string;
  icon: string;
  email: string;
  status: string;
  submissionTier?: string;
  scheduledFor?: string;
  categoryName: string;
  badgeOk: boolean;
  dealOffer: string;
  createdAt: string;
}

export interface AdminOverviewStats {
  registeredUsers: number;
  totalApps: number;
  activeGoldenApps: number;
  activePaidFeatured?: number;
  totalRevenueMinor: number;
  blogPosts: number;
  alternativePages: number;
  pendingClaims?: number;
  unclaimedApps?: number;
  claimedApps?: number;
}

type DashboardSection =
  | "overview"
  | "submissions"
  | "apps"
  | "users"
  | "featured"
  | "featured-stats"
  | "daily-approved"
  | "paid-featured"
  | "claims"
  | "claimed"
  | "dr"
  | "offer"
  | "add-app";

function formatUsdMinor(amountMinor: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 2,
  }).format(amountMinor / 100);
}

export function AdminDashboard({
  adminEmail,
  overviewStats,
  apps,
  featuredStats = [],
  dailyApprovedGroups = [],
  categories,
  submissions,
  orphanedApprovedSubmissions,
  claims = [],
  claimedApps = [],
  users = [],
  orders,
  legacyOrders,
  initialDomainRating = 17,
  initialPromoOffer,
  initialWindowsApps = [],
  adminDrafts = [],
}: {
  adminEmail: string;
  initialDomainRating?: number;
  initialPromoOffer?: PromoOfferConfig;
  initialWindowsApps?: WindowsAppItem[];
  adminDrafts?: AdminDashboardSubmission[];
  overviewStats: AdminOverviewStats;
  apps: AdminAppItem[];
  featuredStats?: AdminFeaturedAppStat[];
  dailyApprovedGroups?: AdminDailyApprovedGroup[];
  categories: AdminCategoryOption[];
  submissions: AdminDashboardSubmission[];
  orphanedApprovedSubmissions: AdminDashboardSubmission[];
  claims?: AdminClaimItem[];
  claimedApps?: AdminClaimedAppItem[];
  users?: AdminUserItem[];
  orders: AdminFeaturedOrder[];
  legacyOrders: AdminLegacyHotOrder[];
}) {
  const pendingClaims = overviewStats.pendingClaims ?? claims.length;
  const activePaidFeatured = overviewStats.activePaidFeatured ?? 0;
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
  const [drValue, setDrValue] = useState(String(initialDomainRating));
  const [windowsApps, setWindowsApps] = useState<WindowsAppItem[]>(initialWindowsApps);
  const [winName, setWinName] = useState("");
  const [winUrl, setWinUrl] = useState("");
  const [winTagline, setWinTagline] = useState("");
  const [savingWinApps, setSavingWinApps] = useState(false);
  const [winNotice, setWinNotice] = useState("");

  const handleSaveWindowsApps = async (nextApps: WindowsAppItem[]) => {
    setWinNotice("");
    setSavingWinApps(true);
    try {
      const res = await fetch("/api/admin/site-metrics", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ windowsApps: nextApps }),
      });
      const json = (await res.json()) as { windowsApps?: WindowsAppItem[]; error?: string };
      if (!res.ok) {
        setWinNotice(json.error || "Could not save Windows Apps.");
        return;
      }
      if (json.windowsApps) setWindowsApps(json.windowsApps);
      setWinNotice("Saved!");
    } catch {
      setWinNotice("Network error while saving Windows Apps.");
    } finally {
      setSavingWinApps(false);
    }
  };

  const handleAddWindowsApp = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = winName.trim();
    const url = winUrl.trim();
    const tagline = winTagline.trim();
    if (!name || !/^https?:\/\//i.test(url)) {
      setWinNotice("Enter a name and a valid https:// URL.");
      return;
    }
    if (windowsApps.length >= 4) {
      setWinNotice("Maximum 4 links allowed.");
      return;
    }
    const next = [
      ...windowsApps,
      { id: crypto.randomUUID(), name, url, tagline },
    ];
    setWinName("");
    setWinUrl("");
    setWinTagline("");
    await handleSaveWindowsApps(next);
  };
  const [savingDr, setSavingDr] = useState(false);
  const [drNotice, setDrNotice] = useState("");
  const [offerForm, setOfferForm] = useState<PromoOfferConfig>(
    initialPromoOffer ?? {
      enabled: false,
      badge: "Limited offer",
      bannerText: "Save on featured Mac app launches",
      ctaLabel: "See pricing",
      offerName: "Featured Launch Offer",
      couponCode: "LAUNCH20",
      discountText: "20% off",
    },
  );
  const [savingOffer, setSavingOffer] = useState(false);
  const [offerNotice, setOfferNotice] = useState("");

  const handleSaveOffer = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setOfferNotice("");
    setSavingOffer(true);
    try {
      const res = await fetch("/api/admin/site-metrics", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ promoOffer: offerForm }),
      });
      const json = (await res.json()) as { promoOffer?: PromoOfferConfig; error?: string };
      if (!res.ok) {
        setError(json.error || "Could not update offer banner.");
        return;
      }
      if (json.promoOffer) {
        setOfferForm(json.promoOffer);
      }
      setOfferNotice("Offer banner saved.");
      router.refresh();
    } catch {
      setError("Network error while saving offer banner.");
    } finally {
      setSavingOffer(false);
    }
  };

  const handleSaveDr = async (e: React.FormEvent) => {
    e.preventDefault();
    setError("");
    setDrNotice("");
    setSavingDr(true);
    try {
      const res = await fetch("/api/admin/site-metrics", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ domainRating: Number(drValue) }),
      });
      const json = (await res.json()) as { domainRating?: number; error?: string };
      if (!res.ok) {
        setError(json.error || "Could not update DR.");
        return;
      }
      if (typeof json.domainRating === "number") {
        setDrValue(String(json.domainRating));
      }
      setDrNotice("Homepage DR updated.");
      router.refresh();
    } catch {
      setError("Network error while updating DR.");
    } finally {
      setSavingDr(false);
    }
  };
  const overviewCards: {
    title: string;
    value: string;
    caption: string;
    icon: typeof LayoutDashboard;
    iconClass: string;
    action: "users" | "apps" | "featured" | "paid-featured" | "blog" | "alternatives" | "pending" | "claims";
  }[] = [
    {
      title: "Registered users",
      value: overviewStats.registeredUsers.toLocaleString("en-US"),
      caption: "Accounts with submission and ownership counts",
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
      action: "paid-featured",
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
        setSection("users");
        break;
      case "apps":
        setSection("apps");
        break;
      case "featured":
        setSection("featured");
        break;
      case "paid-featured":
        setSection("paid-featured");
        break;
      case "blog":
        router.push("/blog");
        break;
      case "alternatives":
        router.push("/alternatives");
        break;
      case "pending":
        setSection("submissions");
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
      router.replace("/meadmin");
      router.refresh();
    } catch {
      setError("Unable to sign out. Please try again.");
    } finally {
      setSigningOut(false);
    }
  };

  const navGroups: {
    group: string;
    items: {
      id: DashboardSection;
      label: string;
      icon: typeof LayoutDashboard;
    }[];
  }[] = [
    {
      group: "Core",
      items: [
        { id: "overview", label: "Overview", icon: LayoutDashboard },
        { id: "submissions", label: "Submissions", icon: FileText },
        { id: "apps", label: "Manage Apps", icon: Boxes },
        { id: "add-app", label: "Add App", icon: PlusCircle },
        { id: "users", label: "Users", icon: Users },
      ],
    },
    {
      group: "Featured & Claims",
      items: [
        { id: "featured", label: "Featured", icon: Star },
        { id: "featured-stats", label: "Featured Stats", icon: BarChart3 },
        { id: "daily-approved", label: "Daily Updates", icon: CalendarDays },
        { id: "paid-featured", label: "Paid Orders", icon: CircleDollarSign },
        { id: "claims", label: "App Claims", icon: BadgeCheck },
        { id: "claimed", label: "Claimed", icon: BadgeCheck },
      ],
    },
    {
      group: "Site & SEO",
      items: [
        { id: "dr", label: "Domain Rating", icon: TrendingUp },
        { id: "offer", label: "Offer Banner", icon: Tag },
      ],
    },
  ];

  const headings: Record<DashboardSection, { title: string; description: string }> = {
    overview: {
      title: "Overview",
      description: "Platform growth, content, and revenue at a glance.",
    },
    submissions: {
      title: "Submissions",
      description: "Approve submissions to publish them, or reject them.",
    },
    apps: {
      title: "Manage Apps",
      description: "Edit, remove, and review the published app directory.",
    },
    users: {
      title: "Users",
      description: "Registered accounts with their submitted and owned apps.",
    },
    featured: {
      title: "Featured Controls",
      description: "Manage featured pricing and admin placements.",
    },
    "featured-stats": {
      title: "Featured 7-Day Stats",
      description: "Track 7-day clicks across all featured apps and share reports on X.",
    },
    "daily-approved": {
      title: "Daily Approved Apps",
      description: "Per-day approved apps with makers and X handles for daily update screenshots.",
    },
    "paid-featured": {
      title: "Paid Featured Apps",
      description: "Paid featured orders and legacy Hot Apps payments.",
    },
    claims: {
      title: "App Claims",
      description: "Verify proof URLs and bind claimed apps to their owners.",
    },
    claimed: {
      title: "Claimed Apps",
      description: "Apps already bound to an owner account after an approved claim.",
    },
    dr: {
      title: "Domain Rating (DR)",
      description: "Update the Domain Rating badge displayed on the homepage hero pill.",
    },
    offer: {
      title: "Top Offer Banner & Coupon",
      description: "Control the announcement banner at the top of the site and the coupon shown on /pricing.",
    },
    "add-app": {
      title: "Add App Directly",
      description: "Publish an unclaimed Mac app straight to the directory so its maker can claim it.",
    },
  };

  return (
    <div data-admin-page className="min-h-screen bg-[#f4f5f7] text-zinc-950 dark:bg-[#09090b] dark:text-zinc-50">
      <div className="flex min-h-screen flex-col md:flex-row">
        <aside className="flex shrink-0 flex-col border-b border-white/10 bg-[#111318] text-white md:sticky md:top-0 md:h-screen md:w-[272px] md:border-r md:border-b-0">
          <div className="flex items-center justify-between gap-2.5 px-4 py-3.5">
            <div className="flex items-center gap-2.5">
              <PickMacAppsIcon className="h-8 w-8 shrink-0" />
              <div>
                <p className="text-[14px] font-bold tracking-tight">PickMacApps</p>
                <p className="text-[11px] text-white/45">Admin workspace</p>
              </div>
            </div>
          </div>

          <div className="px-2.5 pb-2.5 md:flex-1 md:overflow-y-auto">
            <nav aria-label="Admin dashboard" className="flex gap-1 overflow-x-auto pb-1 md:block md:space-y-4 md:overflow-x-visible md:pb-0">
              {navGroups.map((group) => (
                <div key={group.group} className="flex shrink-0 gap-1 md:block">
                  <p className="hidden px-2.5 pb-1.5 text-[10.5px] font-semibold uppercase tracking-[0.14em] text-white/35 md:block">
                    {group.group}
                  </p>
                  <div className="flex gap-1 md:flex-col md:gap-0.5">
                    {group.items.map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        aria-current={section === id ? "page" : undefined}
                        onClick={() => setSection(id)}
                        className={`flex h-9 shrink-0 items-center gap-2.5 rounded-lg px-2.5 text-left text-[13.5px] font-medium transition cursor-pointer ${
                          section === id
                            ? "bg-white/12 text-white"
                            : "text-white/60 hover:bg-white/6 hover:text-white"
                        }`}
                      >
                        <Icon className="h-4 w-4 shrink-0" />
                        <span className="truncate">{label}</span>
                        {id === "apps" && (
                          <span className="ml-auto hidden rounded bg-white/10 px-1.5 py-0.5 text-[11px] tabular-nums text-white/65 md:inline">
                            {overviewStats.totalApps}
                          </span>
                        )}
                        {id === "add-app" && adminDrafts.length > 0 && (
                          <span className="ml-auto hidden rounded bg-blue-400/20 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-blue-200 md:inline">
                            {adminDrafts.length}
                          </span>
                        )}
                        {id === "submissions" && submissions.length > 0 && (
                          <span className="ml-auto hidden rounded bg-rose-400/20 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-rose-200 md:inline">
                            {submissions.length}
                          </span>
                        )}
                        {id === "users" && (
                          <span className="ml-auto hidden rounded bg-white/10 px-1.5 py-0.5 text-[11px] tabular-nums text-white/65 md:inline">
                            {overviewStats.registeredUsers}
                          </span>
                        )}
                        {id === "paid-featured" && activePaidFeatured > 0 && (
                          <span className="ml-auto hidden rounded bg-amber-400/20 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-amber-200 md:inline">
                            {activePaidFeatured}
                          </span>
                        )}
                        {id === "claims" && pendingClaims > 0 && (
                          <span className="ml-auto hidden rounded bg-teal-400/20 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-teal-200 md:inline">
                            {pendingClaims}
                          </span>
                        )}
                        {id === "claimed" && claimedCount > 0 && (
                          <span className="ml-auto hidden rounded bg-emerald-400/20 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-emerald-200 md:inline">
                            {claimedCount}
                          </span>
                        )}
                        {id === "dr" && (
                          <span className="ml-auto hidden rounded bg-blue-400/20 px-1.5 py-0.5 text-[11px] font-semibold tabular-nums text-blue-200 md:inline">
                            {drValue || 17}
                          </span>
                        )}
                        {id === "offer" && (
                          <span
                            className={`ml-auto hidden rounded px-1.5 py-0.5 text-[11px] font-semibold md:inline ${
                              offerForm.enabled
                                ? "bg-emerald-400/20 text-emerald-200"
                                : "bg-white/10 text-white/50"
                            }`}
                          >
                            {offerForm.enabled ? "ON" : "OFF"}
                          </span>
                        )}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </nav>

            <div className="mt-4 hidden rounded-xl bg-white/5 p-3 md:block">
              <div className="flex items-center justify-between text-[12px]">
                <span className="font-semibold uppercase tracking-[0.12em] text-white/40">Claims</span>
                <span className="tabular-nums text-emerald-300 font-semibold">{claimProgress}%</span>
              </div>
              <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-emerald-400 transition-all"
                  style={{ width: `${Math.min(100, Math.max(0, claimProgress))}%` }}
                />
              </div>
              <p className="mt-1.5 text-[11.5px] text-white/45">
                {claimedCount} claimed · {unclaimedApps} left
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2 border-t border-white/10 px-3.5 py-2.5">
            <div className="flex min-w-0 items-center gap-2">
              <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-blue-500/20 text-blue-300">
                <ShieldCheck className="h-3.5 w-3.5" />
              </span>
              <span className="truncate text-[12.5px] text-white/70">{adminEmail}</span>
            </div>
            <button
              type="button"
              onClick={() => void handleSignOut()}
              disabled={signingOut}
              aria-label="Sign out"
              title="Sign out"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-white/55 transition hover:bg-white/10 hover:text-white disabled:opacity-50 cursor-pointer"
            >
              <LogOut className="h-3.5 w-3.5" />
            </button>
          </div>
        </aside>

        <div className="min-w-0 flex-1 flex flex-col">
          {/* Compact Sticky Top Bar */}
          <header className="sticky top-0 z-30 flex h-14 items-center justify-between gap-3 border-b border-zinc-200/80 bg-white/85 px-4 backdrop-blur-md sm:px-6 lg:px-8 dark:border-white/10 dark:bg-[#09090b]/85">
            <div className="flex min-w-0 items-center gap-2.5">
              <h1 className="truncate text-[17px] font-bold tracking-tight text-zinc-950 dark:text-white">
                {headings[section].title}
              </h1>
              <span className="hidden text-xs text-zinc-400 sm:inline">·</span>
              <p className="hidden truncate text-[13px] text-zinc-500 sm:block dark:text-zinc-400">
                {headings[section].description}
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <button
                type="button"
                onClick={() => setSection("add-app")}
                className="inline-flex h-8.5 items-center gap-1 rounded-lg bg-blue-600 px-3 text-[13px] font-semibold text-white transition hover:bg-blue-500 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                Add App
              </button>
              <a
                href="/"
                target="_blank"
                rel="noopener noreferrer"
                className="hidden sm:inline-flex h-8.5 items-center gap-1 rounded-lg border border-zinc-200 bg-white px-3 text-[13px] font-medium text-zinc-700 transition hover:bg-zinc-50 dark:border-white/10 dark:bg-white/5 dark:text-zinc-200 dark:hover:bg-white/10"
              >
                <span>Site</span>
                <ExternalLink className="h-3.5 w-3.5" />
              </a>
            </div>
          </header>

          <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 lg:px-8">
            <div className="w-full">
            {error && (
              <InlineAlert variant="error" className="mb-4">
                {error}
              </InlineAlert>
            )}

            {section === "overview" ? (
              <section aria-label="Overview" className="space-y-5">
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {overviewCards.map(({ title, value, caption, icon: Icon, iconClass, action }) => (
                    <button
                      key={title}
                      type="button"
                      onClick={() => handleOverviewAction(action)}
                      className="group w-full rounded-xl border border-zinc-200/80 bg-white p-3.5 text-left shadow-2xs transition hover:border-zinc-300 hover:shadow-sm focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-500 dark:border-white/10 dark:bg-[#141416] dark:hover:border-white/20 cursor-pointer"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <div className="flex items-center gap-2">
                          <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${iconClass}`}>
                            <Icon className="h-4 w-4" />
                          </span>
                          <span className="text-[13px] font-medium text-zinc-500 dark:text-zinc-400">
                            {title}
                          </span>
                        </div>
                        <span aria-hidden="true" className="text-xs text-zinc-400 transition group-hover:translate-x-0.5 group-hover:text-blue-500">↗</span>
                      </div>
                      <p className="mt-2.5 text-[26px] font-bold tracking-tight tabular-nums text-zinc-950 dark:text-white">
                        {value}
                      </p>
                      <p className="mt-0.5 truncate text-[12px] text-zinc-500 dark:text-zinc-500">
                        {caption}
                      </p>
                    </button>
                  ))}
                </div>

                {/* Compact Action Queue & Site Controls */}
                <div className="grid gap-3 md:grid-cols-2">
                  <div className="rounded-xl border border-zinc-200/80 bg-white p-4 shadow-2xs dark:border-white/10 dark:bg-[#141416]">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-zinc-400">
                      Action Queue
                    </p>
                    <div className="mt-3 divide-y divide-zinc-100 text-[13px] dark:divide-white/5">
                      <div className="flex items-center justify-between py-2">
                        <span className="text-zinc-600 dark:text-zinc-300">Pending submissions</span>
                        <button
                          type="button"
                          onClick={() => setSection("submissions")}
                          className="font-semibold text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
                        >
                          {submissions.length} review →
                        </button>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="text-zinc-600 dark:text-zinc-300">Pending app claims</span>
                        <button
                          type="button"
                          onClick={() => setSection("claims")}
                          className="font-semibold text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
                        >
                          {pendingClaims} verify →
                        </button>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="text-zinc-600 dark:text-zinc-300">Unclaimed admin drafts</span>
                        <button
                          type="button"
                          onClick={() => setSection("add-app")}
                          className="font-semibold text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
                        >
                          {adminDrafts.length} drafts →
                        </button>
                      </div>
                    </div>
                  </div>

                  <div className="rounded-xl border border-zinc-200/80 bg-white p-4 shadow-2xs dark:border-white/10 dark:bg-[#141416]">
                    <p className="text-xs font-semibold uppercase tracking-[0.1em] text-zinc-400">
                      Site &amp; Promo Controls
                    </p>
                    <div className="mt-3 divide-y divide-zinc-100 text-[13px] dark:divide-white/5">
                      <div className="flex items-center justify-between py-2">
                        <span className="text-zinc-600 dark:text-zinc-300">
                          Homepage Domain Rating
                        </span>
                        <button
                          type="button"
                          onClick={() => setSection("dr")}
                          className="font-semibold text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
                        >
                          DR {drValue || 17} · Edit →
                        </button>
                      </div>
                      <div className="flex items-center justify-between py-2">
                        <span className="text-zinc-600 dark:text-zinc-300">
                          Top Offer Banner ({offerForm.enabled ? offerForm.couponCode || "Active" : "Disabled"})
                        </span>
                        <button
                          type="button"
                          onClick={() => setSection("offer")}
                          className="font-semibold text-blue-600 hover:underline dark:text-blue-400 cursor-pointer"
                        >
                          {offerForm.enabled ? "ON · Edit →" : "OFF · Enable →"}
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            ) : section === "submissions" ? (
              (() => {
                const todayIso = new Date().toISOString().slice(0, 10);
                const isFutureScheduled = (item: AdminDashboardSubmission) =>
                  item.submissionTier !== "fast_track" &&
                  Boolean(item.scheduledFor) &&
                  item.scheduledFor!.slice(0, 10) > todayIso;

                const pendingReviewItems = submissions.filter((item) => !isFutureScheduled(item));
                const scheduledQueueItems = submissions
                  .filter(isFutureScheduled)
                  .sort((a, b) => (a.scheduledFor || "").localeCompare(b.scheduledFor || ""));

                return (
                  <section aria-label="Submissions" className="space-y-8">
                    <section>
                      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                        <div>
                          <h2 className="text-lg font-bold tracking-tight">Pending review</h2>
                          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                            Fast Track, unscheduled, and due-today submissions ready for approval.
                          </p>
                        </div>
                        <span className="rounded-full bg-surface-2 px-2.5 py-1 text-xs font-semibold text-muted">
                          {pendingReviewItems.length} ready
                        </span>
                      </div>
                      <AdminReviewList
                        items={pendingReviewItems}
                        emptyMessage="No submissions ready for review today."
                      />
                    </section>

                    <section>
                      <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
                        <div>
                          <h2 className="text-lg font-bold tracking-tight">Scheduled queue</h2>
                          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
                            Free submissions scheduled for future dates (3 apps/day). Approval unlocks on the scheduled date.
                          </p>
                        </div>
                        <span className="rounded-full bg-sky-500/15 px-2.5 py-1 text-xs font-semibold text-sky-500">
                          {scheduledQueueItems.length} scheduled
                        </span>
                      </div>
                      <AdminReviewList
                        items={scheduledQueueItems}
                        emptyMessage="No future-scheduled free submissions in the queue."
                      />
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
                );
              })()
            ) : section === "apps" ? (
              <section aria-label="Manage apps">
                <AdminAppManager apps={apps} categories={categories} />
              </section>
            ) : section === "users" ? (
              <section aria-label="Users">
                <AdminUsersList users={users} />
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
            ) : section === "featured-stats" ? (
              <section aria-label="Featured 7-day stats">
                <AdminFeaturedStats items={featuredStats} />
              </section>
            ) : section === "daily-approved" ? (
              <section aria-label="Daily approved apps">
                <AdminDailyApproved groups={dailyApprovedGroups} />
              </section>
            ) : section === "paid-featured" ? (
              <section aria-label="Paid featured apps">
                <AdminPaidFeaturedList orders={orders} legacyOrders={legacyOrders} />
              </section>
            ) : section === "dr" ? (
              <section aria-label="Domain rating" className="w-full">
                <form
                  onSubmit={handleSaveDr}
                  className="space-y-5 rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#141416]"
                >
                  <div>
                    <h2 className="text-base font-bold text-zinc-950 dark:text-white">
                      Homepage Domain Rating
                    </h2>
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                      Set the DR value (0–100) shown in the homepage hero pill.
                    </p>
                  </div>

                  <div className="inline-flex items-center gap-2 rounded-full border border-zinc-200 bg-zinc-50 px-3 py-1.5 text-xs font-medium text-zinc-600 dark:border-white/10 dark:bg-black/40 dark:text-zinc-300">
                    <span className="rounded-full bg-blue-500/15 px-2 py-0.5 text-[10.5px] font-bold text-blue-600 dark:text-blue-400">
                      DR {drValue || 17}
                    </span>
                    <span>Free backlink · {overviewStats.totalApps} apps listed</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label htmlFor="admin-dr-input" className="sr-only">
                      Domain Rating
                    </label>
                    <input
                      id="admin-dr-input"
                      type="number"
                      min={0}
                      max={100}
                      value={drValue}
                      onChange={(e) => setDrValue(e.target.value)}
                      className="h-10 w-28 rounded-xl border border-zinc-200 bg-zinc-50 px-3.5 text-sm font-semibold text-zinc-950 focus:border-blue-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white"
                    />
                    <button
                      type="submit"
                      disabled={savingDr}
                      className="inline-flex h-10 items-center justify-center rounded-xl bg-blue-600 px-5 text-xs font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
                    >
                      {savingDr ? "Saving..." : "Save DR"}
                    </button>
                    {drNotice && (
                      <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        {drNotice}
                      </span>
                    )}
                  </div>
                </form>
              </section>
            ) : section === "add-app" ? (
              <section aria-label="Add app via user submit flow" className="w-full space-y-6">
                <div className="space-y-4 rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#141416]">
                  <div>
                    <h2 className="text-base font-bold text-zinc-950 dark:text-white">
                      Add an Unclaimed App (Same User Submit Flow)
                    </h2>
                    <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                      Paste a Mac App Store, website, or GitHub URL. It auto-scrapes metadata and opens `/meadmin/apps/[id]/edit` with `user_id = null` so the maker can claim it after approval.
                    </p>
                  </div>
                  <SubmitForm unclaimed />
                </div>

                {adminDrafts.length > 0 && (
                  <div className="space-y-3 rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#141416]">
                    <div>
                      <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                        Unclaimed Admin Drafts ({adminDrafts.length})
                      </h3>
                      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                        Pick up an incomplete admin draft and finish submitting it.
                      </p>
                    </div>
                    <div className="space-y-2">
                      {adminDrafts.map((draft) => (
                        <a
                          key={draft.id}
                          href={`/meadmin/apps/${draft.id}/edit`}
                          className="flex items-center justify-between gap-3 rounded-xl border border-zinc-200/80 bg-zinc-50 px-4 py-3 transition hover:border-zinc-300 dark:border-white/10 dark:bg-black/30 dark:hover:border-white/20"
                        >
                          <div className="flex min-w-0 items-center gap-3">
                            {draft.icon ? (
                              <img
                                src={draft.icon}
                                alt={draft.appName}
                                className="h-9 w-9 shrink-0 rounded-xl border border-zinc-200/80 object-cover dark:border-white/10"
                              />
                            ) : (
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-zinc-200 text-xs font-bold text-zinc-700 dark:bg-white/10 dark:text-white">
                                {(draft.appName[0] || "D").toUpperCase()}
                              </span>
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-zinc-950 dark:text-white">
                                {draft.appName}
                              </p>
                              <p className="truncate text-xs text-zinc-500 dark:text-zinc-400">
                                {draft.website || draft.tagline || "Draft"}
                              </p>
                            </div>
                          </div>
                          <span className="shrink-0 rounded-full bg-blue-500/15 px-2.5 py-1 text-[11px] font-semibold text-blue-600 dark:text-blue-400">
                            Continue Draft ↗
                          </span>
                        </a>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            ) : section === "offer" ? (
              <section aria-label="Offer banner" className="w-full space-y-6">
                <form
                  onSubmit={handleSaveOffer}
                  className="space-y-5 rounded-2xl border border-zinc-200/80 bg-white p-6 shadow-sm dark:border-white/10 dark:bg-[#141416]"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <h2 className="text-base font-bold text-zinc-950 dark:text-white">
                        Site-wide Offer Banner &amp; Pricing Coupon
                      </h2>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                        When enabled, visitors see this bar above the header and click through to /pricing with the coupon visible.
                      </p>
                    </div>
                    <label className="inline-flex items-center gap-2 text-xs font-semibold text-zinc-800 dark:text-zinc-200 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={offerForm.enabled}
                        onChange={(e) =>
                          setOfferForm((prev) => ({ ...prev, enabled: e.target.checked }))
                        }
                        className="h-4 w-4 rounded border-zinc-300 text-blue-600 focus:ring-blue-500"
                      />
                      Banner Enabled
                    </label>
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Top Banner Label / Badge
                      </label>
                      <input
                        type="text"
                        value={offerForm.badge}
                        onChange={(e) =>
                          setOfferForm((prev) => ({ ...prev, badge: e.target.value }))
                        }
                        placeholder="New Year"
                        className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-950 focus:border-blue-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Banner Link Text
                      </label>
                      <input
                        type="text"
                        value={offerForm.ctaLabel}
                        onChange={(e) =>
                          setOfferForm((prev) => ({ ...prev, ctaLabel: e.target.value }))
                        }
                        placeholder="See pricing"
                        className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-950 focus:border-blue-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                      Top Banner Message
                    </label>
                    <input
                      type="text"
                      value={offerForm.bannerText}
                      onChange={(e) =>
                        setOfferForm((prev) => ({ ...prev, bannerText: e.target.value }))
                      }
                      placeholder="40% off featured Mac app launches until January 8"
                      className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-950 focus:border-blue-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white"
                    />
                  </div>

                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Offer Name (on /pricing)
                      </label>
                      <input
                        type="text"
                        value={offerForm.offerName}
                        onChange={(e) =>
                          setOfferForm((prev) => ({ ...prev, offerName: e.target.value }))
                        }
                        placeholder="New Year Launch Offer"
                        className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-950 focus:border-blue-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Discount % (0–100)
                      </label>
                      <input
                        type="number"
                        min={0}
                        max={100}
                        value={offerForm.discountPercent ?? 0}
                        onChange={(e) => {
                          const pct = Math.max(0, Math.min(100, Math.round(Number(e.target.value) || 0)));
                          setOfferForm((prev) => ({
                            ...prev,
                            discountPercent: pct,
                            discountText: pct > 0 ? `${pct}% off` : prev.discountText,
                          }));
                        }}
                        placeholder="30"
                        className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm font-semibold text-zinc-950 focus:border-blue-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Discount Badge
                      </label>
                      <input
                        type="text"
                        value={offerForm.discountText}
                        onChange={(e) =>
                          setOfferForm((prev) => ({ ...prev, discountText: e.target.value }))
                        }
                        placeholder="40% off"
                        className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-sm text-zinc-950 focus:border-blue-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-zinc-700 dark:text-zinc-300">
                        Coupon Code
                      </label>
                      <input
                        type="text"
                        value={offerForm.couponCode}
                        onChange={(e) =>
                          setOfferForm((prev) => ({
                            ...prev,
                            couponCode: e.target.value.toUpperCase(),
                          }))
                        }
                        placeholder="LAUNCH40"
                        className="mt-1.5 h-10 w-full rounded-xl border border-zinc-200 bg-zinc-50 px-3 font-mono text-sm font-semibold uppercase text-zinc-950 focus:border-blue-500 focus:outline-none dark:border-white/15 dark:bg-black/40 dark:text-white"
                      />
                    </div>
                  </div>

                  {/* Preview */}
                  <div className="rounded-xl border border-[#2997FF]/35 bg-[#0B254D] p-3.5 text-center text-xs text-white/85">
                    <span className="font-semibold text-white">
                      {offerForm.badge || "Offer"}
                    </span>{" "}
                    <span>{offerForm.bannerText}</span>{" "}
                    <span className="font-semibold text-[#60A5FA]">
                      {offerForm.ctaLabel || "See pricing"} ›
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="submit"
                      disabled={savingOffer}
                      className="inline-flex h-10 items-center justify-center rounded-xl bg-blue-600 px-5 text-xs font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
                    >
                      {savingOffer ? "Saving..." : "Save Offer Banner"}
                    </button>
                    {offerNotice && (
                      <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                        {offerNotice}
                      </span>
                    )}
                  </div>
                </form>

                {/* Windows Apps (Footer dofollow links) */}
                <div className="mt-6 rounded-2xl border border-zinc-200 bg-white p-5 dark:border-white/10 dark:bg-[#111318]">
                  <div className="flex items-center justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-zinc-950 dark:text-white">
                        My Portfolio (Footer)
                      </h3>
                      <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">
                        Add up to 4 clickable dofollow links shown under &ldquo;My Portfolio&rdquo; in the site footer.
                      </p>
                    </div>
                    <span className="rounded-full bg-zinc-100 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-600 dark:bg-white/10 dark:text-zinc-300">
                      {windowsApps.length} / 4
                    </span>
                  </div>

                  <form onSubmit={handleAddWindowsApp} className="mt-4 grid gap-3 sm:grid-cols-3">
                    <input
                      type="text"
                      placeholder="App name (e.g. ScanMyDisk)"
                      value={winName}
                      onChange={(e) => setWinName(e.target.value)}
                      required
                      className="h-10 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs text-zinc-950 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-black/30 dark:text-white"
                    />
                    <input
                      type="url"
                      placeholder="https://scanmydisk.com"
                      value={winUrl}
                      onChange={(e) => setWinUrl(e.target.value)}
                      required
                      className="h-10 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs text-zinc-950 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-black/30 dark:text-white"
                    />
                    <input
                      type="text"
                      placeholder="Short tagline (optional)"
                      value={winTagline}
                      onChange={(e) => setWinTagline(e.target.value)}
                      className="h-10 rounded-xl border border-zinc-200 bg-zinc-50 px-3 text-xs text-zinc-950 outline-none focus:border-blue-500 dark:border-white/10 dark:bg-black/30 dark:text-white"
                    />
                    <div className="flex items-center gap-3 sm:col-span-3">
                      <button
                        type="submit"
                        disabled={savingWinApps || windowsApps.length >= 4}
                        className="inline-flex h-9 items-center gap-1.5 rounded-xl bg-blue-600 px-4 text-xs font-semibold text-white transition hover:bg-blue-500 disabled:opacity-50 cursor-pointer"
                      >
                        <Plus className="h-3.5 w-3.5" />
                        {savingWinApps ? "Saving..." : "Add Portfolio Link"}
                      </button>
                      {winNotice && (
                        <span className="text-xs font-medium text-emerald-600 dark:text-emerald-400">
                          {winNotice}
                        </span>
                      )}
                    </div>
                  </form>

                  {windowsApps.length > 0 && (
                    <ul className="mt-4 divide-y divide-zinc-100 rounded-xl border border-zinc-200 dark:divide-white/5 dark:border-white/10">
                      {windowsApps.map((item) => (
                        <li
                          key={item.id}
                          className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
                        >
                          <div className="min-w-0">
                            <a
                              href={item.url}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 font-semibold text-zinc-950 hover:text-blue-600 dark:text-white dark:hover:text-blue-400"
                            >
                              <span className="truncate">{item.name}</span>
                              <ExternalLink className="h-3 w-3 shrink-0" />
                            </a>
                            {item.tagline && (
                              <p className="truncate text-[11px] text-zinc-500 dark:text-zinc-400">
                                {item.tagline}
                              </p>
                            )}
                            <p className="truncate text-[11px] text-zinc-400">{item.url}</p>
                          </div>
                          <button
                            type="button"
                            disabled={savingWinApps}
                            onClick={() =>
                              void handleSaveWindowsApps(
                                windowsApps.filter((w) => w.id !== item.id),
                              )
                            }
                            className="shrink-0 rounded-lg border border-rose-500/30 bg-rose-500/10 px-2.5 py-1 text-[11px] font-semibold text-rose-500 transition hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
                          >
                            Remove
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </section>
            ) : (
              <section aria-label="Featured controls">
                <AdminFeaturedManager apps={apps} />
              </section>
            )}
            </div>
          </main>
        </div>
      </div>
    </div>
  );
}
