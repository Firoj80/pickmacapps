import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { isAdminUser } from "@/lib/admin-auth";
import { loadEditorListing } from "@/lib/editor-listing";
import { getDodoPayment, getFastTrackPrice, getLaunchPlanPrices } from "@/lib/dodo";
import { getNextFreeSlotInfo, repackFreeQueue } from "@/lib/free-queue";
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
function normalizePlanParam(raw?: string): "free" | "no_badge" | "week" | "month" | null {
  if (raw === "free" || raw === "no_badge" || raw === "week" || raw === "month") return raw;
  if (raw === "featured") return "month";
  if (raw === "fast_track") return "week";
  return null;
}

async function DraftEditorContent({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ plan?: string; tier?: string; payment?: string; payment_id?: string; status?: string }>;
}) {
  const { id } = await params;
  const query = await searchParams;
  const initialPlan = normalizePlanParam(query.plan || query.tier);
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

  // When Dodo redirects back to /submit/[id]?payment=return&plan=...&payment_id=...&status=...,
  // verify the payment status. Success -> auto-submit/redirect to dashboard; failure -> stay in draft.
  let paymentError = "";
  if (query.payment === "return" && !isAdminOnlyContext) {
    const paymentId = typeof query.payment_id === "string" ? query.payment_id.trim() : "";
    const statusParam = typeof query.status === "string" ? query.status.trim().toLowerCase() : "";

    if (statusParam === "succeeded" || paymentId) {
      let verifiedSucceeded = false;
      if (paymentId) {
        try {
          const verified = await getDodoPayment(paymentId);
          verifiedSucceeded =
            verified.status === "succeeded" &&
            verified.metadata.app_id === id &&
            verified.metadata.user_id === user.id;
        } catch {
          verifiedSucceeded = false;
        }
      } else if (statusParam === "succeeded") {
        // Fallback when provider omitted payment_id: check DB state updated by webhook
        verifiedSucceeded =
          listing.initial.status === "pending" ||
          listing.initial.status === "approved" ||
          listing.initial.status === "scheduled";
      }

      if (verifiedSucceeded) {
        if (initialPlan === "no_badge" && listing.initial.status === "draft") {
          await db
            .from("submissions")
            .update({
              submission_tier: "no_badge",
              status: "pending",
              fast_track_paid_at: new Date().toISOString(),
              ...(paymentId ? { fast_track_payment_id: paymentId } : {}),
              updated_at: new Date().toISOString(),
            })
            .eq("id", id);
          await repackFreeQueue(db);
          redirect("/dashboard?submitted=1");
        }
        if (initialPlan === "no_badge") {
          redirect("/dashboard?submitted=1");
        }
        redirect("/dashboard?launch=success");
      }
    }

    paymentError =
      "Payment was not completed. Your app is safely saved as a draft — click Pay & Submit whenever you're ready.";
  }

  const [slotInfo, fastTrackPrice, launchPrices, promoOffer] = await Promise.all([
    getNextFreeSlotInfo(db).catch(() => null),
    getFastTrackPrice().catch(() => null),
    getLaunchPlanPrices().catch(() => []),
    getPromoOffer(),
  ]);
  const noBadgePriceLabel = fastTrackPrice
    ? `$${Math.round(fastTrackPrice.priceCents / 100)}`
    : "$2";
  const weekPrice = launchPrices.find((p) => p.plan === "week");
  const featuredWeekPriceLabel = weekPrice
    ? `$${Math.round(applyPromoDiscountCents(weekPrice.priceCents, promoOffer).finalCents / 100)}/wk`
    : "$7/wk";
  const monthPrice = launchPrices.find((p) => p.plan === "month");
  const featuredMonthPriceLabel = monthPrice
    ? `$${Math.round(applyPromoDiscountCents(monthPrice.priceCents, promoOffer).finalCents / 100)}/mo`
    : null;

  return (
    <DraftEditor
      initial={listing.initial}
      isAdmin={isAdminOnlyContext}
      nextFreeSlotLabel={slotInfo?.nextDateLabel ?? null}
      fastTrackPriceLabel={noBadgePriceLabel}
      featuredWeekPriceLabel={featuredWeekPriceLabel}
      featuredMonthPriceLabel={featuredMonthPriceLabel}
      initialPlan={initialPlan}
      paymentError={paymentError}
    />
  );
}

export default function SubmitDraftPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ plan?: string; tier?: string; payment?: string; payment_id?: string; status?: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-8 pb-16 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="mx-auto h-96 max-w-5xl animate-pulse rounded-3xl bg-surface" />}>
        <DraftEditorContent params={params} searchParams={searchParams} />
      </Suspense>
    </main>
  );
}
