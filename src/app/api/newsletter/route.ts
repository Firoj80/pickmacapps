import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { rateLimit, getClientIp } from "@/lib/rate-limit";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const ALLOWED_ORIGINS = [
  process.env.NEXT_PUBLIC_SITE_URL || "https://pickmacapps.store",
].filter(Boolean);

function isSameOriginRequest(request: Request): boolean {
  const origin = request.headers.get("origin");
  const referer = request.headers.get("referer");

  if (origin) {
    try {
      const originUrl = new URL(origin);
      return ALLOWED_ORIGINS.some((allowed) =>
        originUrl.origin === allowed.replace(/^https?:\/\//, "https://"),
      );
    } catch {
      return false;
    }
  }

  if (referer) {
    try {
      const refererUrl = new URL(referer);
      return ALLOWED_ORIGINS.some((allowed) =>
        refererUrl.origin === allowed.replace(/^https?:\/\//, "https://"),
      );
    } catch {
      return false;
    }
  }

  // No origin/referer - allow (e.g., server-to-server or curl)
  return true;
}

export async function POST(request: Request) {
  try {
    const body = (await request.json().catch(() => ({}))) as { email?: string };
    const email = (body.email ?? "").trim().toLowerCase();

    if (!email || !EMAIL_RE.test(email)) {
      return NextResponse.json(
        { ok: false, error: "Please enter a valid email address." },
        { status: 400 },
      );
    }

    if (!isSameOriginRequest(request)) {
      return NextResponse.json(
        { ok: false, error: "Cross-origin requests are not allowed." },
        { status: 403 },
      );
    }

    const clientIp = getClientIp(request);
    const rateLimitResult = rateLimit(clientIp);
    if (!rateLimitResult.allowed) {
      return NextResponse.json(
        { ok: false, error: "Too many requests. Please try again later." },
        { status: 429 },
      );
    }

    const supabase = createSupabaseServiceClient() ?? (await createSupabaseServerClient());
    if (!supabase) {
      return NextResponse.json(
        { ok: false, error: "Newsletter subscriptions are temporarily unavailable." },
        { status: 503 },
      );
    }

    const { error } = await supabase
      .from("newsletter_subscribers")
      .upsert({ email, source: "footer" }, { onConflict: "email", ignoreDuplicates: true });

    if (error) {
      return NextResponse.json(
        { ok: false, error: "Could not save subscription right now." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, email });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Invalid request." },
      { status: 400 },
    );
  }
}
