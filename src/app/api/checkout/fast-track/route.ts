import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { createFastTrackCheckout } from "@/lib/dodo";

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

  let body: { submissionId?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid Fast Track checkout request." }, { status: 400 });
  }

  const submissionId = String(body.submissionId || "").trim();
  if (!submissionId) {
    return NextResponse.json({ error: "Missing submission ID." }, { status: 400 });
  }

  const db = createSupabaseServiceClient() ?? supabase;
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
      { error: "Only draft, pending, or scheduled submissions can use Fast Track." },
      { status: 400 },
    );
  }

  if (sub.submission_tier === "fast_track") {
    return NextResponse.json(
      { error: "This submission is already on Fast Track." },
      { status: 409 },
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

  const origin = new URL(request.url).origin;
  const returnUrl = `${origin}/dashboard?fast_track=success`;
  const cookieJar = await cookies();

  try {
    const checkoutUrl = await createFastTrackCheckout({
      submissionId: String(sub.id),
      appName,
      userId: user.id,
      email: user.email ?? "",
      name: user.email?.split("@")[0] || "Developer",
      returnUrl,
      mlVisitorId: cookieJar.get("ml_vid")?.value ?? "",
      mlSessionId: cookieJar.get("ml_sid")?.value ?? "",
    });

    return NextResponse.json({ ok: true, checkoutUrl });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Fast Track checkout failed." },
      { status: 500 },
    );
  }
}
