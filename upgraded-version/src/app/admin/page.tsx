import { Suspense } from "react";
import type { Metadata } from "next";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isAdminUser } from "@/lib/admin-auth";
import {
  AdminDashboard,
  type AdminDashboardSubmission,
} from "@/components/admin-dashboard";
import type { AdminFeaturedOrder } from "@/components/admin-featured-manager";
import { AdminLoginForm } from "@/components/admin-login-form";
import type {
  AdminAppItem,
  AdminCategoryOption,
} from "@/components/admin-app-manager";
import { LAUNCH_PLANS, type LaunchPlan } from "@/lib/dodo";

export const metadata: Metadata = {
  title: "Admin Dashboard · PickMacApps",
  description: "Manage apps and review submissions.",
};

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

  const [
    { data: submissionRows, error: submissionError },
    { data: approvedSubmissionRows, error: approvedSubmissionError },
    { data: appRows, error: appError },
    { data: categoryRows, error: categoryError },
    { data: orderRows, error: orderError },
  ] = await Promise.all([
    supabase
      .from("submissions")
      .select("id, app_name, tagline, website, icon, email, status, category_name, badge_ok, deal_offer, created_at")
      .in("status", ["pending", "awaiting_payment"])
      .order("created_at", { ascending: false })
      .limit(100),
    supabase
      .from("submissions")
      .select("id, app_name, tagline, website, icon, email, status, category_name, badge_ok, deal_offer, created_at")
      .eq("status", "approved")
      .order("created_at", { ascending: false })
      .limit(1000),
    supabase
      .from("apps")
      .select("id, slug, name, tagline, description, website, icon, category, category_name, pricing, price_label, status, featured_source, featured_at, featured_until")
      .order("created_at", { ascending: false })
      .limit(1000),
    supabase.from("categories").select("slug, name").order("sort_order").order("name"),
    supabase
      .from("featured_orders")
      .select("payment_id, app_id, app_name, plan, duration_days, amount_minor, currency, paid_at, starts_at, expires_at, status")
      .order("paid_at", { ascending: false })
      .limit(500),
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

  const submissions: AdminDashboardSubmission[] = (submissionRows ?? []).map((row) => ({
    id: String(row.id),
    appName: String(row.app_name || "Untitled"),
    tagline: String(row.tagline || ""),
    website: String(row.website || ""),
    icon: String(row.icon || ""),
    email: String(row.email || ""),
    status: String(row.status || "pending"),
    categoryName: String(row.category_name || "Productivity"),
    badgeOk: Boolean(row.badge_ok),
    dealOffer: String(row.deal_offer || ""),
    createdAt: String(row.created_at || ""),
  }));

  const apps: AdminAppItem[] = (appRows ?? []).map((row) => ({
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
  }));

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
  for (const order of orders) {
    if (!Object.prototype.hasOwnProperty.call(LAUNCH_PLANS, order.plan)) {
      throw new Error(`Featured order ${order.paymentId} has an invalid plan.`);
    }
  }

  return (
    <AdminDashboard
      adminEmail={user.email ?? ""}
      apps={apps}
      categories={categories}
      submissions={submissions}
      orphanedApprovedSubmissions={orphanedApprovedSubmissions}
      orders={orders}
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
