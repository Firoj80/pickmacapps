import { Suspense } from "react";
import type { Metadata } from "next";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isAdminUser } from "@/lib/admin-auth";
import {
  AdminDashboard,
  type AdminDashboardSubmission,
} from "@/components/admin-dashboard";
import { AdminLoginForm } from "@/components/admin-login-form";
import type {
  AdminAppItem,
  AdminCategoryOption,
} from "@/components/admin-app-manager";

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
  }));

  const categories: AdminCategoryOption[] = (categoryRows ?? []).map((category) => ({
    slug: String(category.slug),
    name: String(category.name),
  }));

  return (
    <AdminDashboard
      adminEmail={user.email ?? ""}
      apps={apps}
      categories={categories}
      submissions={submissions}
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
