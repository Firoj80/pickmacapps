import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import {
  getDodoProductId,
  getFastTrackProductId,
  getNoBadgeProductId,
  LAUNCH_PLANS,
  type LaunchPlan,
  verifyDodoSignature,
} from "@/lib/dodo";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { approveSubmissionById } from "@/lib/submission-moderation";
import { repackFreeQueue } from "@/lib/free-queue";
import { notifyPaidAppAutoApproved, notifySubmissionPending } from "@/lib/telegram";

type DodoPaymentEvent = {
  type?: string;
  data?: {
    payment_id?: string;
    total_amount?: number;
    currency?: string;
    created_at?: string;
    metadata?: Record<string, string>;
  };
};

function isLaunchPlan(value: string): value is LaunchPlan {
  return Object.prototype.hasOwnProperty.call(LAUNCH_PLANS, value);
}

export async function POST(request: Request) {
  const rawBody = await request.text();
  const webhookKey = process.env.DODO_PAYMENTS_WEBHOOK_KEY?.trim();
  if (!webhookKey) {
    console.error("DODO_PAYMENTS_WEBHOOK_KEY is not configured.");
    return NextResponse.json({ error: "Webhook is not configured." }, { status: 500 });
  }

  const validSignature = verifyDodoSignature({
    id: request.headers.get("webhook-id") ?? "",
    timestamp: request.headers.get("webhook-timestamp") ?? "",
    signature: request.headers.get("webhook-signature") ?? "",
    body: rawBody,
  });
  if (!validSignature) {
    return NextResponse.json({ error: "Invalid webhook signature." }, { status: 401 });
  }

  let event: DodoPaymentEvent;
  try {
    event = JSON.parse(rawBody) as DodoPaymentEvent;
  } catch {
    return NextResponse.json({ error: "Invalid webhook JSON." }, { status: 400 });
  }

  if (event.type !== "payment.succeeded") {
    return NextResponse.json({ ok: true, ignored: event.type ?? "unknown" });
  }

  const data = event.data;
  const metadata = data?.metadata ?? {};
  const appId = metadata.app_id?.trim() ?? "";
  const userId = metadata.user_id?.trim() ?? "";
  const paymentId = data?.payment_id?.trim() ?? "";
  const flow = metadata.flow?.trim() ?? "";
  const planValue = metadata.plan?.trim() ?? "";
  if (!paymentId) {
    return NextResponse.json({ error: "Payment is missing valid checkout metadata." }, { status: 400 });
  }

  if (!appId || !userId) {
    return NextResponse.json({ error: "Payment is missing valid checkout metadata." }, { status: 400 });
  }

  // A 100% coupon produces a succeeded payment with total_amount 0, and
  // Dodo reports its presentment currency (e.g. INR) instead of USD for
  // zero-amount payments. Accept zero-amount payments in any currency and
  // normalize the stored currency to USD; nonzero payments must be USD.
  const isZeroAmountCoupon =
    typeof data?.total_amount === "number" && data.total_amount === 0;
  if (
    typeof data?.total_amount !== "number" ||
    !Number.isSafeInteger(data.total_amount) ||
    data.total_amount < 0 ||
    (data.currency !== "USD" && !isZeroAmountCoupon)
  ) {
    return NextResponse.json({ error: "Payment amount or currency is invalid." }, { status: 400 });
  }
  const currency = isZeroAmountCoupon ? "USD" : data.currency;

  const supabase = createSupabaseServiceClient();
  if (!supabase) {
    console.error("Supabase service key is not configured for Dodo payment fulfillment.");
    return NextResponse.json({ error: "Payment fulfillment is not configured." }, { status: 500 });
  }

  if (flow === "no_badge") {
    const noBadgeProductId = getNoBadgeProductId();
    if (metadata.product_id !== noBadgeProductId) {
      return NextResponse.json({ error: "Payment product does not match No-Badge Listing." }, { status: 400 });
    }

    const paidAtMs = data?.created_at ? Date.parse(data.created_at) : Date.now();
    const paidAtIso = new Date(Number.isFinite(paidAtMs) ? paidAtMs : Date.now()).toISOString();
    const targetType = metadata.target_type === "app" ? "app" : "submission";

    await supabase.from("payments").upsert(
      {
        id: paymentId,
        submission_id: targetType === "submission" ? appId : null,
        provider: "dodo",
        provider_payment_id: paymentId,
        amount_cents: data.total_amount,
        currency: currency || "USD",
        status: "succeeded",
        created_at: paidAtIso,
      },
      { onConflict: "id" },
    );

    if (targetType === "app") {
      const { data: appRow, error: appErr } = await supabase
        .from("apps")
        .select("id, user_id, slug, name")
        .eq("id", appId)
        .maybeSingle();

      if (appErr || !appRow || appRow.user_id !== userId) {
        return NextResponse.json({ error: "No-Badge app owner mismatch." }, { status: 400 });
      }

      await supabase
        .from("apps")
        .update({
          no_badge_paid_at: paidAtIso,
          badge_grace_until: null,
          badge_status: "exempt",
          status: "published",
          updated_at: new Date().toISOString(),
        })
        .eq("id", appId);

      revalidateTag("catalog-apps", { expire: 0 });
      revalidatePath("/dashboard");
      if (appRow.slug) revalidatePath(`/apps/${String(appRow.slug)}`);
      return NextResponse.json({ ok: true, noBadge: true, target: "app" });
    }

    const { data: sub, error: subError } = await supabase
      .from("submissions")
      .select("id, user_id, app_name, tagline, website, category_name, pricing, status, scheduled_for")
      .eq("id", appId)
      .maybeSingle();

    if (subError || !sub || sub.user_id !== userId) {
      return NextResponse.json({ error: "No-Badge submission owner mismatch." }, { status: 400 });
    }

    await supabase
      .from("submissions")
      .update({
        submission_tier: "no_badge",
        fast_track_paid_at: paidAtIso,
        fast_track_payment_id: paymentId,
        status: sub.status === "scheduled" ? "scheduled" : "pending",
        updated_at: new Date().toISOString(),
      })
      .eq("id", appId);

    await repackFreeQueue(supabase);
    const { data: refreshed } = await supabase
      .from("submissions")
      .select("scheduled_for")
      .eq("id", appId)
      .maybeSingle();

    await notifySubmissionPending({
      id: appId,
      appName: String(sub.app_name || "Mac App"),
      tagline: String(sub.tagline || ""),
      website: String(sub.website || ""),
      categoryName: String(sub.category_name || "Productivity"),
      pricing: String(sub.pricing || "free"),
      submissionTier: "free",
      scheduledFor: refreshed?.scheduled_for ? String(refreshed.scheduled_for) : null,
    });

    revalidatePath("/dashboard");
    revalidatePath("/meadmin");
    return NextResponse.json({ ok: true, noBadge: true, target: "submission" });
  }

  if (flow === "fast_track") {
    const fastTrackProductId = getFastTrackProductId();
    if (metadata.product_id !== fastTrackProductId) {
      return NextResponse.json({ error: "Payment product does not match Fast Track." }, { status: 400 });
    }

    const { data: existingPayment } = await supabase
      .from("payments")
      .select("id")
      .eq("provider_payment_id", paymentId)
      .maybeSingle();
    if (existingPayment) {
      return NextResponse.json({ ok: true, duplicate: true });
    }

    const { data: sub, error: subError } = await supabase
      .from("submissions")
      .select("id, user_id, app_name, tagline, website, category_name, pricing, status, submission_tier")
      .eq("id", appId)
      .maybeSingle();

    if (subError || !sub || sub.user_id !== userId) {
      return NextResponse.json({ error: "Fast Track submission owner mismatch." }, { status: 400 });
    }

    const paidAtMs = data?.created_at ? Date.parse(data.created_at) : Date.now();
    const paidAtIso = new Date(Number.isFinite(paidAtMs) ? paidAtMs : Date.now()).toISOString();

    await supabase.from("payments").upsert(
      {
        id: paymentId,
        submission_id: appId,
        provider: "dodo",
        provider_payment_id: paymentId,
        amount_cents: data.total_amount,
        currency: currency || "USD",
        status: "succeeded",
        created_at: paidAtIso,
      },
      { onConflict: "id" },
    );

    const wasScheduledApproved = sub.status === "scheduled";
    await supabase
      .from("submissions")
      .update({
        submission_tier: "fast_track",
        fast_track_paid_at: paidAtIso,
        fast_track_payment_id: paymentId,
        scheduled_for: null,
        status: wasScheduledApproved ? "scheduled" : "pending",
        updated_at: new Date().toISOString(),
      })
      .eq("id", appId);

    // Repack remaining free submissions so any vacated slot is filled from the next day.
    await repackFreeQueue(supabase);

    const approval = await approveSubmissionById(supabase, appId, { forcePublishNow: true });
    if (approval.ok && approval.status === "approved") {
      await notifyPaidAppAutoApproved({
        appName: approval.appName,
        slug: approval.slug,
        plan: "Fast Track Submission",
        amountMinor: data.total_amount,
        currency: currency || "USD",
        autoApproved: !approval.alreadyApproved,
      });
    } else {
      await notifySubmissionPending({
        id: appId,
        appName: String(sub.app_name || "Mac App"),
        tagline: String(sub.tagline || ""),
        website: String(sub.website || ""),
        categoryName: String(sub.category_name || "Productivity"),
        pricing: String(sub.pricing || "free"),
        submissionTier: "fast_track",
      });
    }

    revalidateTag("catalog-apps", { expire: 0 });
    revalidatePath("/dashboard");
    revalidatePath("/admin");
    return NextResponse.json({
      ok: true,
      fastTrack: true,
      autoApproved: approval.ok && approval.status === "approved",
    });
  }

  if (!isLaunchPlan(planValue)) {
    return NextResponse.json({ error: "Payment has an invalid featured plan." }, { status: 400 });
  }

  const plan = planValue;
  const productId = getDodoProductId(plan);
  if (metadata.product_id !== productId) {
    return NextResponse.json({ error: "Payment product does not match the selected plan." }, { status: 400 });
  }

  const requestedDate = metadata.start_date ?? "";
  const requestedStartMs = Date.parse(`${requestedDate}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(requestedDate) ||
    !Number.isFinite(requestedStartMs) ||
    new Date(requestedStartMs).toISOString().slice(0, 10) !== requestedDate
  ) {
    return NextResponse.json({ error: "Payment has an invalid feature start date." }, { status: 400 });
  }

  let { data: app, error: appError } = await supabase
    .from("apps")
    .select("id, name, slug, user_id, status")
    .eq("id", appId)
    .maybeSingle();

  if (appError) {
    console.error("Unable to verify app for Dodo payment:", appError.message);
    return NextResponse.json({ error: "Unable to verify the paid app." }, { status: 500 });
  }

  let autoApproved = false;
  if (!app) {
    const { data: pendingSub } = await supabase
      .from("submissions")
      .select("id, user_id, status")
      .eq("id", appId)
      .eq("user_id", userId)
      .in("status", ["draft", "pending", "scheduled"])
      .maybeSingle();

    if (pendingSub) {
      const approval = await approveSubmissionById(supabase, appId, { forcePublishNow: true });
      if (approval.ok && approval.status === "approved") {
        autoApproved = !approval.alreadyApproved;
        const reload = await supabase
          .from("apps")
          .select("id, name, slug, user_id, status")
          .eq("id", appId)
          .maybeSingle();
        app = reload.data;
      }
    }
  }

  if (!app || app.status !== "published" || app.user_id !== userId) {
    return NextResponse.json({ error: "Payment does not match a published app owner." }, { status: 400 });
  }

  const paidAtMs = data?.created_at ? Date.parse(data.created_at) : Date.now();
  const paidAt = new Date(Number.isFinite(paidAtMs) ? paidAtMs : Date.now());
  const requestedStart = new Date(Math.max(requestedStartMs, paidAt.getTime()));

  const { error: fulfillmentError } = await supabase.rpc("apply_featured_payment", {
    p_payment_id: paymentId,
    p_app_id: appId,
    p_app_name: app.name,
    p_plan: plan,
    p_duration_days: LAUNCH_PLANS[plan].days,
    p_amount_minor: data.total_amount,
    p_currency: currency,
    p_paid_at: paidAt.toISOString(),
    p_requested_start: requestedStart.toISOString(),
  });

  if (fulfillmentError) {
    console.error("Unable to fulfill Dodo payment:", fulfillmentError.message);
    return NextResponse.json({ error: "Unable to fulfill payment." }, { status: 500 });
  }

  await notifyPaidAppAutoApproved({
    appName: String(app.name),
    slug: String(app.slug),
    plan: LAUNCH_PLANS[plan].label,
    amountMinor: data.total_amount,
    currency: currency || "USD",
    autoApproved,
  });

  revalidateTag("catalog-apps", { expire: 0 });
  revalidatePath("/");
  revalidatePath("/apps");
  revalidatePath("/dashboard");
  return NextResponse.json({ ok: true });
}
