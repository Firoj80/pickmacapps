import { NextResponse } from "next/server";
import { verifyDodoSignature } from "@/lib/dodo";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export async function POST(request: Request) {
  const serviceClient = createSupabaseServiceClient();
  if (!serviceClient) {
    return NextResponse.json(
      { ok: false, error: "Supabase service client is not configured." },
      { status: 500 },
    );
  }

  // Read the raw body as text for signature verification
  const body = await request.text();

  // Extract Dodo webhook headers
  const id = request.headers.get("dodo-id") ?? "";
  const timestamp = request.headers.get("dodo-timestamp") ?? "";
  const signature = request.headers.get("dodo-signature") ?? "";

  if (!id || !timestamp || !signature) {
    return NextResponse.json(
      { ok: false, error: "Missing Dodo webhook headers." },
      { status: 400 },
    );
  }

  // Verify the webhook signature
  if (!verifyDodoSignature({ id, timestamp, signature, body })) {
    return NextResponse.json(
      { ok: false, error: "Invalid Dodo webhook signature." },
      { status: 401 },
    );
  }

  let event: {
    type?: string;
    data?: {
      payment_id?: string;
      status?: string;
      app_id?: string;
      app_name?: string;
      plan?: string;
      duration_days?: number;
      amount_minor?: number;
      currency?: string;
      paid_at?: string;
      starts_at?: string;
      expires_at?: string;
      metadata?: Record<string, string>;
    };
  };

  try {
    event = JSON.parse(body);
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid JSON body." },
      { status: 400 },
    );
  }

  const payment = event.data;
  if (!payment?.payment_id) {
    return NextResponse.json(
      { ok: false, error: "No payment data in event." },
      { status: 400 },
    );
  }

  // Only handle payment completed events
  if (event.type !== "payment.completed" && event.type !== "payment.paid") {
    return NextResponse.json({ ok: true, received: true });
  }

  const {
    payment_id,
    status,
    app_id,
    app_name,
    plan,
    duration_days,
    amount_minor,
    currency,
    paid_at,
    starts_at,
    expires_at,
    metadata,
  } = payment;

  try {
    // Upsert the featured order
    const { error } = await serviceClient
      .from("featured_orders")
      .upsert(
        {
          payment_id,
          app_id: app_id ?? null,
          app_name: app_name ?? "",
          plan: plan ?? "",
          duration_days: duration_days ?? 0,
          amount_minor: amount_minor ?? 0,
          currency: currency ?? "USD",
          paid_at: paid_at ?? new Date().toISOString(),
          starts_at: starts_at ?? null,
          expires_at: expires_at ?? null,
          status: status ?? "paid",
          updated_at: new Date().toISOString(),
        },
        { onConflict: "payment_id" },
      );

    if (error) {
      return NextResponse.json(
        { ok: false, error: `Failed to update featured order: ${error.message}` },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, paymentId: payment_id });
  } catch (error) {
    return NextResponse.json(
      { ok: false, error: "Internal server error." },
      { status: 500 },
    );
  }
}