import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { isAdminUser } from "@/lib/admin-auth";
import { loadEditorListing } from "@/lib/editor-listing";
import { getFastTrackPrice, getLaunchPlanPrices } from "@/lib/dodo";
import { getNextFreeSlotInfo } from "@/lib/free-queue";
import { applyPromoDiscountCents, getPromoOffer } from "@/lib/site-metrics";
import { DraftEditor } from "@/components/draft-editor";

export const metadata: Metadata = {
  title: "Your listing",
  description: "Edit and submit your Mac app listing on PickMacApps.",
  robots: { index: false, follow: false },
};

/**
 * The one editor for every app: drafts and pending submissions come from
 * `submissions`; approved, claimed, and admin-managed apps come from the
 * live `apps` row (same id). Either way the same DraftEditor renders.
 * Admins editing from the admin panel use /admin/apps/[id]/edit instead,
 * which renders the same editor inside the admin area.
 */
async function DraftEditorContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect(`/login?next=${encodeURIComponent(`/submit/${id}`)}`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect(`/login?next=${encodeURIComponent(`/submit/${id}`)}`);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name")
    .eq("id", user.id)
    .maybeSingle();

  // Admins may not have a developer profile; the editor must still open.
  const isAdmin = isAdminUser(user);

  if (!profile && !isAdmin) {
    redirect(`/onboarding?next=${encodeURIComponent(`/submit/${id}`)}`);
  }

  // Reads go through the service client when available so an admin can open
  // another user's submission; authorization is enforced manually below.
  const db = createSupabaseServiceClient() ?? supabase;
  const listing = await loadEditorListing(db, user, id, profile?.name || undefined);

  if (!listing) {
    notFound();
  }

  if (!listing.access.canEdit) {
    redirect("/dashboard");
  }

  const isAdminOnlyContext =
    listing.access.isAdmin &&
    !listing.access.ownsSubmission &&
    !listing.access.ownsApp;

  const [slotInfo, fastTrackPrice, launchPrices, promoOffer] = await Promise.all([
    getNextFreeSlotInfo(db).catch(() => null),
    getFastTrackPrice().catch(() => null),
    getLaunchPlanPrices().catch(() => []),
    getPromoOffer(),
  ]);
  const fastTrackPriceLabel = fastTrackPrice
    ? `$${Math.round(fastTrackPrice.priceCents / 100)}`
    : null;
  const monthPrice = launchPrices.find((p) => p.plan === "month");
  const featuredMonthPriceLabel = monthPrice
    ? `$${Math.round(applyPromoDiscountCents(monthPrice.priceCents, promoOffer).finalCents / 100)}/mo`
    : null;

  return (
    <DraftEditor
      initial={listing.initial}
      isAdmin={isAdminOnlyContext}
      nextFreeSlotLabel={slotInfo?.nextDateLabel ?? null}
      fastTrackPriceLabel={fastTrackPriceLabel}
      featuredMonthPriceLabel={featuredMonthPriceLabel}
    />
  );
}

export default function SubmitDraftPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-8 pb-16 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="mx-auto h-96 max-w-5xl animate-pulse rounded-3xl bg-surface" />}>
        <DraftEditorContent params={params} />
      </Suspense>
    </main>
  );
}
