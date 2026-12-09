import { NextResponse } from "next/server";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { verifyDodoSignature } from "@/lib/dodo";

export async function POST(request: Request) {
  const rawBody = await request.text();
  const id = request.headers.get("webhook-id") ?? "";
  const timestamp = request.headers.get("webhook-timestamp") ?? "";
  const signature = request.headers.get("webhook-signature") ?? "";

  if (process.env.DODO_PAYMENTS_WEBHOOK_KEY?.trim()) {
    const valid = verifyDodoSignature({ id, timestamp, signature, body: rawBody });
    if (!valid) {
      return NextResponse.json({ error: "Invalid webhook signature" }, { status: 401 });
    }
  }

  let event: {
    type?: string;
    data?: {
      payment_id?: string;
      total_amount?: number;
      metadata?: Record<string, string>;
    };
  };
  try {
    event = JSON.parse(rawBody);
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  if (event.type !== "payment.succeeded") {
    return NextResponse.json({ ok: true, ignored: event.type ?? "unknown" });
  }

  const meta = event.data?.metadata ?? {};
  const appId = String(meta.app_id || "").trim();
  const days = Math.max(1, Number(meta.days || 7));
  const startMs = meta.start_date ? Date.parse(meta.start_date) : Date.now();
  const featuredAt = new Date(Number.isFinite(startMs) ? startMs : Date.now());
  const featuredUntil = new Date(featuredAt.getTime() + days * 24 * 60 * 60 * 1000);

  if (appId) {
    const supabase = createSupabasePublicClient();
    if (supabase) {
      await supabase
        .from("apps")
        .update({
          editor_choice: true,
          featured_tier: "featured",
          featured_at: featuredAt.toISOString(),
          featured_until: featuredUntil.toISOString(),
        })
        .eq("id", appId);

      await supabase
        .from("submissions")
        .update({
          tier: "featured",
          plan: "choice",
          status: "approved",
          featured_until: featuredUntil.toISOString(),
          payment_id: event.data?.payment_id ?? null,
          payment_amount:
            typeof event.data?.total_amount === "number"
              ? event.data.total_amount / 100
              : null,
        })
        .eq("id", appId);
    }
  }

  return NextResponse.json({ ok: true });
}
