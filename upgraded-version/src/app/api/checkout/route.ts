import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createLaunchCheckout, LAUNCH_PLANS, type LaunchPlan } from "@/lib/dodo";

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

  const body = (await request.json().catch(() => ({}))) as {
    appId?: string;
    plan?: string;
    startDate?: string;
  };

  const appId = String(body.appId || "").trim();
  const rawPlan = String(body.plan || "week");
  const plan = (rawPlan in LAUNCH_PLANS ? rawPlan : "week") as LaunchPlan;
  const startDate = String(body.startDate || new Date().toISOString().slice(0, 10)).trim();

  if (!appId) {
    return NextResponse.json({ error: "Please select an app." }, { status: 400 });
  }

  const { data: app } = await supabase
    .from("apps")
    .select("id, name, slug")
    .eq("id", appId)
    .maybeSingle();

  if (!app) {
    return NextResponse.json({ error: "App not found." }, { status: 404 });
  }

  const origin = new URL(request.url).origin;
  const returnUrl = `${origin}/dashboard?launch=success&app=${encodeURIComponent(String(app.slug))}`;
  const cookieJar = await cookies();

  try {
    const checkoutUrl = await createLaunchCheckout({
      appId: String(app.id),
      appName: String(app.name),
      plan,
      startDate,
      email: user.email ?? "",
      name: user.email?.split("@")[0] || "Developer",
      returnUrl,
      mlVisitorId: cookieJar.get("ml_vid")?.value ?? "",
      mlSessionId: cookieJar.get("ml_sid")?.value ?? "",
    });

    return NextResponse.json({ ok: true, checkoutUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Checkout failed." },
      { status: 500 },
    );
  }
}
