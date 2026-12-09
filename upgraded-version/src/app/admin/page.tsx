import { Suspense } from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { AdminReviewList, type AdminSubmissionItem } from "@/components/admin-review-list";

export const metadata: Metadata = {
  title: "Admin Review · PickMacApps",
  description: "Review and publish submitted Mac apps.",
};

const DEFAULT_ADMINS = ["firojalama80@gmail.com", "alamtech9@gmail.com"];

function isAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const raw = process.env.ADMIN_EMAILS?.trim();
  const list = raw
    ? raw.split(",").map((e) => e.trim().toLowerCase()).filter(Boolean)
    : DEFAULT_ADMINS;
  return list.includes(email.toLowerCase());
}

async function AdminContent() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) redirect("/login?next=%2Fadmin");

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAdminEmail(user.email)) {
    redirect("/");
  }

  const { data: rows } = await supabase
    .from("submissions")
    .select("id, app_name, tagline, website, icon, email, status, category_name, badge_ok, deal_offer, created_at")
    .in("status", ["pending", "awaiting_payment", "draft"])
    .order("created_at", { ascending: false })
    .limit(50);

  const items: AdminSubmissionItem[] = (rows ?? []).map((r) => ({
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

  return (
    <div className="mx-auto max-w-4xl">
      <h1 className="text-[28px] font-bold tracking-tight text-ink sm:text-[32px]">
        Submission Review
      </h1>
      <p className="mt-1 text-[14.5px] text-muted">
        Approve pending apps to publish them live into PickMacApps.
      </p>
      <div className="mt-8">
        <AdminReviewList items={items} />
      </div>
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
