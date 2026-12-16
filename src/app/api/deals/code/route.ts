import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { getAppBySlug, getBackendDealApps } from "@/lib/catalog";
import { dealCodeFor } from "@/lib/catalog-types";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const slug = (searchParams.get("slug") || "").trim();

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json(
      { authenticated: false, codes: {} },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json(
      { authenticated: false, codes: {} },
      { headers: { "Cache-Control": "no-store" } },
    );
  }

  if (slug) {
    const app = await getAppBySlug(slug);
    if (!app || (!app.dealBadge && !app.dealCode)) {
      return NextResponse.json(
        { authenticated: true, codes: {} },
        { headers: { "Cache-Control": "private, no-store" } },
      );
    }
    const code = app.dealCode || dealCodeFor(app.slug, app.dealBadge);
    return NextResponse.json(
      { authenticated: true, codes: { [app.slug]: code } },
      { headers: { "Cache-Control": "private, no-store" } },
    );
  }

  const dealApps = await getBackendDealApps();
  const codes: Record<string, string> = {};
  for (const app of dealApps) {
    codes[app.slug] = app.dealCode || dealCodeFor(app.slug, app.dealBadge);
  }

  return NextResponse.json(
    { authenticated: true, codes },
    { headers: { "Cache-Control": "private, no-store" } },
  );
}
