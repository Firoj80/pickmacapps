import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { createNoBadgeCheckout } from "@/lib/dodo";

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

  let body: { submissionId?: string; appId?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid checkout request." }, { status: 400 });
  }

  const submissionId = String(body.submissionId || "").trim();
  const appId = String(body.appId || "").trim();
  if (!submissionId && !appId) {
    return NextResponse.json({ error: "Missing submission or app ID." }, { status: 400 });
  }

  const db = createSupabaseServiceClient() ?? supabase;
  const origin = new URL(request.url).origin;
  const cookieJar = await cookies();

  if (appId) {
    const { data: app, error } = await db
      .from("apps")
      .select("id, name, user_id, status, no_badge_paid_at")
      .eq("id", appId)
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: "Unable to load app." }, { status: 500 });
    }
    if (!app || app.user_id !== user.id) {
      return NextResponse.json({ error: "App not found in your account." }, { status: 404 });
    }
    if (app.no_badge_paid_at) {
      return NextResponse.json({ error: "This app is already exempt from badge requirements." }, { status: 409 });
    }

    try {
      const checkoutUrl = await createNoBadgeCheckout({
        targetType: "app",
        targetId: String(app.id),
        appName: String(app.name || "Mac App"),
        userId: user.id,
        email: user.email ?? "",
        name: user.email?.split("@")[0] || "Developer",
        returnUrl: `${origin}/dashboard?no_badge=success`,
        mlVisitorId: cookieJar.get("ml_vid")?.value ?? "",
        mlSessionId: cookieJar.get("ml_sid")?.value ?? "",
      });
      return NextResponse.json({ ok: true, checkoutUrl });
    } catch (err) {
      return NextResponse.json(
        { error: err instanceof Error ? err.message : "No-Badge checkout failed." },
        { status: 500 },
      );
    }
  }

  const { data: sub, error } = await db
    .from("submissions")
    .select("id, user_id, email, app_name, tagline, description, website, screenshots, status, submission_tier")
    .eq("id", submissionId)
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Unable to load submission." }, { status: 500 });
  }

  const ownerMatch =
    sub &&
    (sub.user_id === user.id ||
      (user.email && sub.email && String(sub.email).toLowerCase() === user.email.toLowerCase()));

  if (!sub || !ownerMatch) {
    return NextResponse.json({ error: "Submission not found in your account." }, { status: 404 });
  }

  if (!["draft", "pending", "scheduled"].includes(String(sub.status))) {
    return NextResponse.json(
      { error: "Only draft, pending, or scheduled submissions can use No-Badge checkout." },
      { status: 400 },
    );
  }

  const appName = String(sub.app_name || "").trim();
  const tagline = String(sub.tagline || "").trim();
  const description = String(sub.description || "").trim();
  const website = String(sub.website || "").trim();
  const screenshots = Array.isArray(sub.screenshots) ? sub.screenshots : [];
  if (!appName || !tagline || description.length < 80 || !website) {
    return NextResponse.json(
      { error: "Please complete Name, Tagline, Description (80+ chars), and Website first." },
      { status: 400 },
    );
  }
  if (screenshots.length < 3) {
    return NextResponse.json(
      { error: "Please upload at least 3 screenshots before submitting." },
      { status: 400 },
    );
  }

  try {
    const checkoutUrl = await createNoBadgeCheckout({
      targetType: "submission",
      targetId: String(sub.id),
      appName,
      userId: user.id,
      email: user.email ?? "",
      name: user.email?.split("@")[0] || "Developer",
      returnUrl: `${origin}/submit/${sub.id}?payment=return&plan=no_badge`,
      mlVisitorId: cookieJar.get("ml_vid")?.value ?? "",
      mlSessionId: cookieJar.get("ml_sid")?.value ?? "",
    });
    return NextResponse.json({ ok: true, checkoutUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "No-Badge checkout failed." },
      { status: 500 },
    );
  }
}
