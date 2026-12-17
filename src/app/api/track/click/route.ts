import { NextResponse } from "next/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

const VALID_SOURCES = new Set(["featured_card", "outbound_website"]);

export async function POST(request: Request) {
  let body: { appId?: unknown; source?: unknown } = {};
  try {
    const raw = await request.text();
    if (raw) {
      body = JSON.parse(raw) as typeof body;
    }
  } catch {
    return new NextResponse(null, { status: 400 });
  }

  const appId = typeof body.appId === "string" ? body.appId.trim() : "";
  const source = typeof body.source === "string" ? body.source.trim() : "featured_card";

  if (!appId || !VALID_SOURCES.has(source)) {
    return new NextResponse(null, { status: 400 });
  }

  const db = createSupabaseServiceClient();
  if (!db) {
    return new NextResponse(null, { status: 204 });
  }

  await db
    .rpc("increment_app_click", {
      p_app_id: appId,
      p_source: source,
    })
    .then(
      () => undefined,
      () => undefined,
    );

  return new NextResponse(null, { status: 204 });
}
