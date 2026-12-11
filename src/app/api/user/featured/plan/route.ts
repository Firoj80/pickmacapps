import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { LAUNCH_PLANS, type LaunchPlan } from "@/lib/dodo";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function isLaunchPlan(value: unknown): value is LaunchPlan {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(LAUNCH_PLANS, value);
}

export async function PATCH(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: { app_id?: string; plan?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!body.app_id || !isLaunchPlan(body.plan)) {
    return NextResponse.json({ error: "App ID and valid plan are required." }, { status: 400 });
  }

  const { error } = await supabase.rpc("apply_featured_payment", {
    p_payment_id: `user-edit-${crypto.randomUUID()}`,
    p_app_id: body.app_id,
    p_app_name: "",
    p_plan: body.plan,
    p_duration_days: LAUNCH_PLANS[body.plan].days,
    p_amount_minor: 0,
    p_currency: "USD",
    p_paid_at: new Date().toISOString(),
    p_requested_start: new Date().toISOString(),
  });

  if (error) {
    console.error("Unable to update featured plan:", error.message);
    return NextResponse.json({ error: "Unable to update featured plan." }, { status: 500 });
  }

  revalidateTag("catalog-apps", { expire: 0 });
  return NextResponse.json({ ok: true });
}
