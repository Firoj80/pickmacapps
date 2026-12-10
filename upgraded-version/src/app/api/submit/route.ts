import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { CATEGORY_MAP } from "@/lib/categories-data";

export async function POST(request: Request) {
  try {
    const supabase = await createSupabaseServerClient();
    if (!supabase) {
      return NextResponse.json({ ok: false, error: "Supabase not configured" }, { status: 500 });
    }

    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      return NextResponse.json({ ok: false, error: "Please sign in first." }, { status: 401 });
    }

    const { data: profile } = await supabase
      .from("profiles")
      .select("id")
      .eq("id", user.id)
      .maybeSingle();

    if (!profile) {
      return NextResponse.json(
        { ok: false, error: "Please finish onboarding before submitting an app." },
        { status: 403 },
      );
    }

    const body = (await request.json().catch(() => ({}))) as Record<string, unknown>;
    const appName = String(body.appName ?? "").trim();
    const website = String(body.website ?? "").trim();
    const tagline = String(body.tagline ?? "").trim();
    const description = String(body.description ?? "").trim();
    const category = String(body.category ?? "productivity").trim();
    const pricing = String(body.pricing ?? "free").trim();
    const iconUrl = String(body.iconUrl ?? "").trim();
    const demoUrl = String(body.demoUrl ?? "").trim();
    const plan = body.plan === "featured" ? "choice" : "free";

    if (!appName || !website || !tagline || !description) {
      return NextResponse.json(
        { ok: false, error: "App name, website, tagline, and description are required." },
        { status: 400 },
      );
    }

    const catName = CATEGORY_MAP.get(category)?.name ?? "Productivity";
    const id = randomUUID();

    const { error } = await supabase.from("submissions").insert({
      id,
      user_id: user.id,
      app_name: appName,
      website,
      tagline,
      description,
      category,
      category_name: catName,
      pricing: pricing === "paid" || pricing === "freemium" ? pricing : "free",
      email: user.email ?? "",
      icon: iconUrl || "/site-favicon.svg",
      demo: demoUrl || "",
      plan,
      tier: plan === "choice" ? "featured" : "free",
      status: plan === "choice" ? "awaiting_payment" : "pending",
      badge_ok: false,
      dashboard_token: randomUUID().replace(/-/g, ""),
    });

    if (error) {
      return NextResponse.json(
        { ok: false, error: error.message || "Failed to save submission." },
        { status: 500 },
      );
    }

    return NextResponse.json({ ok: true, id });
  } catch {
    return NextResponse.json({ ok: false, error: "Invalid request." }, { status: 400 });
  }
}
