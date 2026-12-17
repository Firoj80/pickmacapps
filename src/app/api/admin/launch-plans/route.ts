import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isAdminUser } from "@/lib/admin-auth";
import {
  getFastTrackPrice,
  getLaunchPlanPrices,
  LAUNCH_PLANS,
  type LaunchPlan,
  updateFastTrackPrice,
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
    const [plans, fastTrackResult] = await Promise.all([
      getLaunchPlanPrices(),
      getFastTrackPrice()
        .then((ft) => ({ data: ft, error: "" }))
        .catch((err) => ({
          data: null,
          error: err instanceof Error ? err.message : "Unable to load Fast Track price.",
        })),
    ]);
    return NextResponse.json({
      plans,
      fastTrack: fastTrackResult.data,
      fastTrackError: fastTrackResult.error,
    });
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

  if (body.plan !== "fast_track" && !isLaunchPlan(body.plan)) {
    return NextResponse.json({ error: "Select a valid plan." }, { status: 400 });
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
    if (body.plan === "fast_track") {
      const fastTrack = await updateFastTrackPrice(body.priceCents);
      return NextResponse.json({ fastTrack });
    }
    const plan = await updateLaunchPlanPrice(body.plan, body.priceCents);
    return NextResponse.json({ plan });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unable to update the Dodo product price.";
    return NextResponse.json({ error: message }, { status: 502 });
  }
}
