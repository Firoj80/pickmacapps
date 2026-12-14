import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import {
  getDodoProductId,
  LAUNCH_PLANS,
  type LaunchPlan,
  verifyDodoSignature,
} from "@/lib/dodo";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { approveSubmissionById } from "@/lib/submission-moderation";
import { notifyPaidAppAutoApproved } from "@/lib/telegram";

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
  const planValue = metadata.plan?.trim() ?? "";
  if (!paymentId) {
    return NextResponse.json({ error: "Payment is missing valid checkout metadata." }, { status: 400 });
  }

  if (!appId || !userId) {
    return NextResponse.json({ error: "Payment is missing valid checkout metadata." }, { status: 400 });
  }

  if (!isLaunchPlan(planValue)) {
    return NextResponse.json({ error: "Payment has an invalid featured plan." }, { status: 400 });
  }

  const plan = planValue;
  const productId = getDodoProductId(plan);
  if (metadata.product_id !== productId) {
    return NextResponse.json({ error: "Payment product does not match the selected plan." }, { status: 400 });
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

  const requestedDate = metadata.start_date ?? "";
  const requestedStartMs = Date.parse(`${requestedDate}T00:00:00.000Z`);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(requestedDate) ||
    !Number.isFinite(requestedStartMs) ||
    new Date(requestedStartMs).toISOString().slice(0, 10) !== requestedDate
  ) {
    return NextResponse.json({ error: "Payment has an invalid feature start date." }, { status: 400 });
  }

  const supabase = createSupabaseServiceClient();
  if (!supabase) {
    console.error("Supabase service key is not configured for Dodo payment fulfillment.");
    return NextResponse.json({ error: "Payment fulfillment is not configured." }, { status: 500 });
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
      .eq("status", "pending")
      .maybeSingle();

    if (pendingSub) {
      const approval = await approveSubmissionById(supabase, appId);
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
  return NextResponse.json({ ok: true });
}
