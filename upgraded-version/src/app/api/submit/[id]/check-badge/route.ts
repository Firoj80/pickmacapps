import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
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

  const { data: sub } = await supabase
    .from("submissions")
    .select("id, user_id, email, website, app_name")
    .eq("id", id)
    .maybeSingle();

  if (!sub) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  const owns = sub.user_id === user.id || (user.email && sub.email === user.email);
  if (!owns) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const targetUrl = String(sub.website || "").trim();
  if (!targetUrl) {
    return NextResponse.json(
      { ok: false, found: false, error: "Add your website URL first." },
      { status: 400 },
    );
  }

  let found = false;
  try {
    const res = await fetch(targetUrl, {
      headers: {
        "User-Agent": "PickMacAppsBadgeChecker/1.0 (+https://pickmacapps.store)",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(7000),
    });

    if (res.ok) {
      const html = await res.text();
      found = /pickmacapps\.store/i.test(html);
    }
  } catch {
    return NextResponse.json({
      ok: false,
      found: false,
      error: `Could not reach ${targetUrl}. Make sure the site is online and publicly accessible.`,
    });
  }

  if (!found) {
    return NextResponse.json({
      ok: true,
      found: false,
      message: `No link to pickmacapps.store found on ${targetUrl} yet.`,
    });
  }

  await supabase
    .from("submissions")
    .update({ badge_ok: true, updated_at: new Date().toISOString() })
    .eq("id", id);

  // Also update live app if already published
  await supabase
    .from("apps")
    .update({ check_badge: true, is_verified: true })
    .eq("website", targetUrl);

  return NextResponse.json({
    ok: true,
    found: true,
    message: "Badge verified! Your listing will get a check mark and dofollow link.",
  });
}
