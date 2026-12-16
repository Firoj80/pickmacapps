import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { isUuid } from "@/lib/claims";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { notifyClaimPending } from "@/lib/telegram";

function safeHttpUrl(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const raw = value.trim();
  if (!raw || raw.length > 2048) return null;
  try {
    const url = new URL(raw);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Sign in to claim an app." }, { status: 401 });
  }

  let body: { app_id?: unknown; appId?: unknown; claim_url?: unknown; claimUrl?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const rawAppId = typeof body.app_id === "string" ? body.app_id : body.appId;
  const appId = typeof rawAppId === "string" ? rawAppId.trim() : "";
  const claimUrl = safeHttpUrl(body.claim_url ?? body.claimUrl);

  if (!appId) {
    return NextResponse.json({ error: "App is required." }, { status: 400 });
  }
  if (!claimUrl) {
    return NextResponse.json(
      { error: "Enter a valid proof URL (your app website, App Store page, or GitHub repo)." },
      { status: 400 },
    );
  }

  // Service client (when configured) so existence checks see other users'
  // claims under RLS; the write still pins user_id to the signed-in user.
  const db = createSupabaseServiceClient() ?? supabase;

  interface ClaimedAppRow {
    id: unknown;
    slug: unknown;
    name: unknown;
    status: unknown;
    user_id?: unknown;
  }
  const fetchApp = async (withUserId: boolean) => {
    const query = withUserId
      ? db.from("apps").select("id, slug, name, status, user_id")
      : db.from("apps").select("id, slug, name, status");
    const keyed = isUuid(appId) ? query.eq("id", appId) : query.eq("slug", appId);
    const result = await keyed.maybeSingle();
    return {
      data: (result.data ?? null) as ClaimedAppRow | null,
      error: result.error,
    };
  };
  let { data: app, error: appError } = await fetchApp(true);
  if (appError) {
    // Pre-migration schema (no apps.user_id yet): retry without the column.
    const retry = await fetchApp(false);
    app = retry.data;
    appError = retry.error;
  }

  if (appError) {
    return NextResponse.json({ error: "Unable to load this app." }, { status: 500 });
  }
  if (!app) {
    return NextResponse.json({ error: "App not found." }, { status: 404 });
  }
  const appUserId = app.user_id ? String(app.user_id) : null;
  if (app.status !== "published") {
    return NextResponse.json({ error: "Only published apps can be claimed." }, { status: 400 });
  }
  if (appUserId) {
    return NextResponse.json({ error: "This app already has an owner." }, { status: 409 });
  }

  const appIdText = String(app.id);
  const { data: existingClaims, error: claimLookupError } = await db
    .from("app_claims")
    .select("id, status, user_id")
    .eq("app_id", appIdText)
    .in("status", ["pending", "approved"]);
  if (claimLookupError) {
    return NextResponse.json({ error: "Unable to check existing claims." }, { status: 500 });
  }
  if (existingClaims && existingClaims.length > 0) {
    const isOwnPending = existingClaims.some(
      (claim) => claim.status === "pending" && String(claim.user_id) === user.id,
    );
    return NextResponse.json(
      {
        error: isOwnPending
          ? "You already have a pending claim for this app."
          : "This app already has a claim pending review.",
      },
      { status: 409 },
    );
  }

  const { data: claim, error: insertError } = await db
    .from("app_claims")
    .insert({
      app_id: appIdText,
      user_id: user.id,
      claim_url: claimUrl,
      status: "pending",
    })
    .select("id, app_id, status, created_at")
    .single();
  if (insertError) {
    // Unique partial index: a concurrent pending claim won the race.
    if (insertError.code === "23505") {
      return NextResponse.json(
        { error: "This app already has a claim pending review." },
        { status: 409 },
      );
    }
    return NextResponse.json({ error: "Unable to submit your claim." }, { status: 500 });
  }

  await notifyClaimPending({
    claimId: String(claim.id),
    appName: String(app.name || "Mac App"),
    appSlug: app.slug ? String(app.slug) : undefined,
    claimUrl,
    claimantEmail: user.email || undefined,
  });

  revalidateTag("catalog-apps", { expire: 0 });
  return NextResponse.json(
    {
      ok: true,
      claim: {
        id: String(claim.id),
        appId: String(claim.app_id),
        status: String(claim.status),
        createdAt: String(claim.created_at),
      },
    },
    { status: 201 },
  );
}
