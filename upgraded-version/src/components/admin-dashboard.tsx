"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  Boxes,
  LayoutDashboard,
  LogOut,
  PackageCheck,
  ShieldCheck,
  Star,
} from "lucide-react";
import { AdminAppManager, type AdminAppItem, type AdminCategoryOption } from "@/components/admin-app-manager";
import { AdminCurrentWeekAction } from "@/components/admin-current-week-action";
import { AdminFeaturedManager, type AdminFeaturedOrder } from "@/components/admin-featured-manager";
import { AdminReviewList } from "@/components/admin-review-list";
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

type DashboardSection = "overview" | "apps" | "featured";

export function AdminDashboard({
  adminEmail,
  apps,
  categories,
  submissions,
  orphanedApprovedSubmissions,
  orders,
}: {
  adminEmail: string;
  apps: AdminAppItem[];
  categories: AdminCategoryOption[];
  submissions: AdminDashboardSubmission[];
  orphanedApprovedSubmissions: AdminDashboardSubmission[];
  orders: AdminFeaturedOrder[];
}) {
  const router = useRouter();
  const [section, setSection] = useState<DashboardSection>("overview");
  const [error, setError] = useState("");
  const [signingOut, setSigningOut] = useState(false);
  const publishedApps = apps.filter((app) => app.status === "published").length;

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
                        {apps.length}
                      </span>
                    )}
                  </button>
                ))}
              </div>
            </nav>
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
                      : "Featured & Payments"}
                </h1>
                <p className="mt-1.5 text-sm text-zinc-500 dark:text-zinc-400">
                  {section === "overview"
                    ? "A quick view of your app directory and pending reviews."
                    : section === "apps"
                      ? "Edit, remove, and review the published app directory."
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
                <AdminCurrentWeekAction />

                <div className="grid gap-4 sm:grid-cols-3">
                  <article className="rounded-2xl border border-black/5 bg-white p-5 dark:border-white/10 dark:bg-[#141416]">
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">Total apps</p>
                    <p className="mt-3 text-3xl font-bold tracking-tight">{apps.length}</p>
                    <div className="mt-3 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <Boxes className="h-3.5 w-3.5" />
                      Listings in the directory
                    </div>
                  </article>
                  <article className="rounded-2xl border border-black/5 bg-white p-5 dark:border-white/10 dark:bg-[#141416]">
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">Published</p>
                    <p className="mt-3 text-3xl font-bold tracking-tight">{publishedApps}</p>
                    <div className="mt-3 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <PackageCheck className="h-3.5 w-3.5" />
                      Live app listings
                    </div>
                  </article>
                  <article className="rounded-2xl border border-black/5 bg-white p-5 dark:border-white/10 dark:bg-[#141416]">
                    <p className="text-sm text-zinc-500 dark:text-zinc-400">Pending reviews</p>
                    <p className="mt-3 text-3xl font-bold tracking-tight">{submissions.length}</p>
                    <div className="mt-3 flex items-center gap-2 text-xs text-zinc-500 dark:text-zinc-400">
                      <LayoutDashboard className="h-3.5 w-3.5" />
                      Awaiting your decision
                    </div>
                  </article>
                </div>

                <section>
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
            ) : (
              <section aria-label="Featured and payments">
                <AdminFeaturedManager apps={apps} orders={orders} />
              </section>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}
