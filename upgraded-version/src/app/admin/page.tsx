import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isAdminUser } from "@/lib/admin-auth";
import { AdminReviewList, type AdminSubmissionItem } from "@/components/admin-review-list";
import {
  AdminAppManager,
  type AdminAppItem,
  type AdminCategoryOption,
} from "@/components/admin-app-manager";

export const metadata: Metadata = {
  title: "Admin Dashboard · PickMacApps",
  description: "Manage apps and review submissions.",
};

async function AdminContent() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login?next=%2Fadmin");

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/login?next=%2Fadmin");
  }

  if (!isAdminUser(user)) {
    return (
      <div className="mx-auto max-w-2xl rounded-3xl border border-line bg-surface p-8">
        <h1 className="text-2xl font-bold tracking-tight text-ink">Admin access not enabled</h1>
        <p className="mt-3 text-sm leading-6 text-muted">
          This account is signed in, but it does not have confirmed admin access. An administrator
          must set <code className="rounded bg-surface-2 px-1.5 py-0.5">app_metadata.role</code> to{" "}
          <code className="rounded bg-surface-2 px-1.5 py-0.5">admin</code> in Supabase Auth.
          After the role is set, sign out and sign back in to refresh your session.
        </p>
        <Link
          href="/"
          className="mt-6 inline-flex rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink transition hover:bg-surface-2"
        >
          Return to PickMacApps
        </Link>
      </div>
    );
  }

  const [
    { data: submissionRows, error: submissionError },
    { data: appRows, error: appError },
    { data: categoryRows, error: categoryError },
  ] = await Promise.all([
    supabase
      .from("submissions")
      .select("id, app_name, tagline, website, icon, email, status, category_name, badge_ok, deal_offer, created_at")
      .in("status", ["pending", "awaiting_payment"])
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("apps")
      .select("id, slug, name, tagline, description, website, icon, category, category_name, pricing, price_label, status")
      .order("created_at", { ascending: false })
      .limit(1000),
    supabase.from("categories").select("slug, name").order("sort_order").order("name"),
  ]);

  if (submissionError) {
    throw new Error(`Unable to load admin submissions: ${submissionError.message}`);
  }
  if (appError) throw new Error(`Unable to load apps: ${appError.message}`);
  if (categoryError) throw new Error(`Unable to load app categories: ${categoryError.message}`);

  const submissions: AdminSubmissionItem[] = (submissionRows ?? []).map((r) => ({
    id: String(r.id),
    appName: String(r.app_name || "Untitled"),
    tagline: String(r.tagline || ""),
    website: String(r.website || ""),
    icon: String(r.icon || ""),
    email: String(r.email || ""),
    status: String(r.status || "pending"),
    categoryName: String(r.category_name || "Productivity"),
    badgeOk: Boolean(r.badge_ok),
    dealOffer: String(r.deal_offer || ""),
    createdAt: String(r.created_at || ""),
  }));

  const apps: AdminAppItem[] = (appRows ?? []).map((r) => ({
    id: String(r.id),
    slug: String(r.slug || ""),
    name: String(r.name || "Untitled"),
    tagline: String(r.tagline || ""),
    description: String(r.description || ""),
    website: String(r.website || ""),
    icon: String(r.icon || ""),
    category: String(r.category || ""),
    categoryName: String(r.category_name || ""),
    pricing: String(r.pricing || "free"),
    priceLabel: String(r.price_label || ""),
    status: String(r.status || "draft"),
  }));
  const categories: AdminCategoryOption[] = (categoryRows ?? []).map((category) => ({
    slug: String(category.slug),
    name: String(category.name),
  }));

  return (
    <div className="mx-auto max-w-6xl">
      <h1 className="text-[28px] font-bold tracking-tight text-ink sm:text-[32px]">Admin Dashboard</h1>
      <p className="mt-1 text-[14.5px] text-muted">Manage app listings and review submissions.</p>

      <section className="mt-9">
        <h2 className="text-xl font-bold tracking-tight text-ink">Pending submissions</h2>
        <p className="mt-1 text-sm text-muted">Approve submissions to publish them, or reject them.</p>
        <div className="mt-4">
          <AdminReviewList items={submissions} />
        </div>
      </section>

      <section className="mt-12">
        <h2 className="text-xl font-bold tracking-tight text-ink">App management</h2>
        <p className="mt-1 text-sm text-muted">Edit listing details or permanently remove an app.</p>
        <div className="mt-4">
          <AdminAppManager apps={apps} categories={categories} />
        </div>
      </section>
    </div>
  );
}

export default function AdminPage() {
  return (
    <main className="mx-auto w-full max-w-7xl flex-1 px-4 pt-12 pb-20 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="mx-auto h-72 max-w-4xl animate-pulse rounded-3xl bg-surface" />}>
        <AdminContent />
      </Suspense>
    </main>
  );
}
