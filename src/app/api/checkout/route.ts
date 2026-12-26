import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createLaunchCheckout, LAUNCH_PLANS, type LaunchPlan } from "@/lib/dodo";
import { canBookFeaturedWindow, getFeaturedSlotAvailability } from "@/lib/featured-slots";
import { getPromoOffer } from "@/lib/site-metrics";

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  let body: { appId?: string; plan?: string; startDate?: string; fromSubmit?: boolean };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid checkout request." }, { status: 400 });
  }

  const appId = String(body.appId || "").trim();
  const rawPlan = String(body.plan || "month");
  if (!Object.prototype.hasOwnProperty.call(LAUNCH_PLANS, rawPlan)) {
    return NextResponse.json({ error: "Select a valid featured plan." }, { status: 400 });
  }
  const plan = rawPlan as LaunchPlan;
  const startDate = String(body.startDate || "").trim();

  if (!appId) {
    return NextResponse.json({ error: "Please select an app." }, { status: 400 });
  }
  const startDateMs = Date.parse(`${startDate}T00:00:00.000Z`);
  const today = new Date().toISOString().slice(0, 10);
  if (
    !/^\d{4}-\d{2}-\d{2}$/.test(startDate) ||
    !Number.isFinite(startDateMs) ||
    new Date(startDateMs).toISOString().slice(0, 10) !== startDate ||
    startDate < today
  ) {
    return NextResponse.json({ error: "Choose today or a future start date." }, { status: 400 });
  }

  const [{ data: publishedApp, error: appError }, { data: eligibleSub, error: subError }] =
    await Promise.all([
      supabase
        .from("apps")
        .select("id, name, slug, user_id, status")
        .eq("id", appId)
        .eq("user_id", user.id)
        .eq("status", "published")
        .maybeSingle(),
      supabase
        .from("submissions")
        .select("id, app_name, user_id, status")
        .eq("id", appId)
        .eq("user_id", user.id)
        .in("status", ["pending", "scheduled", "draft"])
        .maybeSingle(),
    ]);

  if (appError || subError) {
    return NextResponse.json({ error: "Unable to verify the selected app." }, { status: 500 });
  }
  const app = publishedApp
    ? { id: String(publishedApp.id), name: String(publishedApp.name), slug: String(publishedApp.slug) }
    : eligibleSub
      ? { id: String(eligibleSub.id), name: String(eligibleSub.app_name || "Untitled Mac App"), slug: "" }
      : null;
  if (!app) {
    return NextResponse.json(
      { error: "Choose an app or submission from your own account." },
      { status: 404 },
    );
  }

  const durationDays = LAUNCH_PLANS[plan].days;
  const bookingCheck = await canBookFeaturedWindow(supabase, startDate, durationDays, app.id, plan);
  if (!bookingCheck.ok) {
    const availability = await getFeaturedSlotAvailability(supabase, app.id, plan);
    return NextResponse.json(
      {
        error: `All 3 ${LAUNCH_PLANS[plan].label} slots are booked on ${startDate}. Next available slot opens on ${availability.nextAvailableLabel}.`,
        nextAvailableDate: availability.nextAvailableDate,
      },
      { status: 409 },
    );
  }

  const origin = new URL(request.url).origin;
  const returnUrl = body.fromSubmit
    ? `${origin}/submit/${encodeURIComponent(app.id)}?payment=return&plan=${plan}`
    : app.slug
      ? `${origin}/dashboard?launch=success&app=${encodeURIComponent(app.slug)}`
      : `${origin}/dashboard?launch=success`;
  const cookieJar = await cookies();

  try {
    const promoOffer = await getPromoOffer();
    const serverDiscountCode =
      promoOffer.enabled && promoOffer.couponCode ? promoOffer.couponCode : undefined;

    const checkoutUrl = await createLaunchCheckout({
      appId: String(app.id),
      appName: String(app.name),
      userId: user.id,
      plan,
      startDate,
      email: user.email ?? "",
      name: user.email?.split("@")[0] || "Developer",
      returnUrl,
      mlVisitorId: cookieJar.get("ml_vid")?.value ?? "",
      mlSessionId: cookieJar.get("ml_sid")?.value ?? "",
      discountCode: serverDiscountCode,
    });

    return NextResponse.json({ ok: true, checkoutUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Checkout failed." },
      { status: 500 },
    );
  }
}
