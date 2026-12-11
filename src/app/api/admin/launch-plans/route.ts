import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isAdminUser } from "@/lib/admin-auth";
import {
  getLaunchPlanPrices,
  LAUNCH_PLANS,
  type LaunchPlan,
  updateLaunchPlanPrice,
} from "@/lib/dodo";

async function requireAdmin() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { response: NextResponse.json({ error: "Supabase is not configured." }, { status: 500 }) };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!isAdminUser(user)) {
    return { response: NextResponse.json({ error: "Admin access required." }, { status: 403 }) };
  }

  return { response: null };
}

function isLaunchPlan(value: unknown): value is LaunchPlan {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(LAUNCH_PLANS, value);
}

export async function GET() {
  const { response } = await requireAdmin();
  if (response) return response;

  try {
    const plans = await getLaunchPlanPrices();
    return NextResponse.json({ plans });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to load Dodo plan prices.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}

export async function PATCH(request: Request) {
  const { response } = await requireAdmin();
  if (response) return response;

  let body: { plan?: unknown; priceCents?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid price update request." }, { status: 400 });
  }

  if (!isLaunchPlan(body.plan)) {
    return NextResponse.json({ error: "Select a valid featured plan." }, { status: 400 });
  }
  if (
    typeof body.priceCents !== "number" ||
    !Number.isSafeInteger(body.priceCents) ||
    body.priceCents <= 0 ||
    body.priceCents > 2_147_483_647
  ) {
    return NextResponse.json({ error: "Enter a valid price in USD." }, { status: 400 });
  }

  try {
    const plan = await updateLaunchPlanPrice(body.plan, body.priceCents);
    return NextResponse.json({ plan });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update the Dodo product price.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
