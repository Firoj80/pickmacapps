import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { getListingAccess } from "@/lib/listing-access";

export async function PATCH(request: Request) {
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

  let body: Record<string, unknown>;
  try {
    body = (await request.json()) as Record<string, unknown>;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const listingId = String(body.listingId ?? "").trim();
  if (!listingId) {
    return NextResponse.json({ error: "Select an app first." }, { status: 400 });
  }

  const dealOffer = String(body.dealOffer ?? "").trim().slice(0, 40) || null;
  const dealCode = String(body.dealCode ?? "").trim().slice(0, 80) || null;
  const dealEndsAt = String(body.dealEndsAt ?? "").trim() || null;

  if (dealCode && !dealOffer) {
    return NextResponse.json(
      { error: "Enter a discount offer (e.g. 30% off) along with your coupon code." },
      { status: 400 },
    );
  }

  const db = createSupabaseServiceClient() ?? supabase;

  const [{ data: existing }, { data: app }] = await Promise.all([
    db.from("submissions").select("id, user_id, email, status").eq("id", listingId).maybeSingle(),
    db.from("apps").select("id, slug, user_id, status").eq("id", listingId).maybeSingle(),
  ]);

  if (!existing && !app) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  const access = getListingAccess(user, existing, app);
  if (!access.canEdit) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  const nowIso = new Date().toISOString();

  if (existing) {
    const { error: subErr } = await db
      .from("submissions")
      .update({
        deal_offer: dealOffer,
        deal_code: dealCode,
        deal_ends_at: dealEndsAt,
        updated_at: nowIso,
      })
      .eq("id", listingId);

    if (subErr) {
      return NextResponse.json({ error: subErr.message }, { status: 500 });
    }
  }

  if (app) {
    const payload: Record<string, unknown> = {
      deal_badge: dealOffer,
      deal_code: dealCode,
      deal_ends_at: dealEndsAt,
      updated_at: nowIso,
    };

    for (let attempt = 0; attempt < 5; attempt += 1) {
      const result = await db
        .from("apps")
        .update(payload)
        .eq("id", listingId);
      if (!result.error) break;

      const match =
        (result.error.message || "").match(/'([a-z_][a-z0-9_]*)' column/) ||
        (result.error.message || "").match(/column "?([a-z_][a-z0-9_]*)"?/);
      const column = match?.[1] ?? null;
      if (!column || !(column in payload)) {
        return NextResponse.json({ error: result.error.message }, { status: 500 });
      }
      delete payload[column];
    }

    revalidateTag("catalog-apps", { expire: 0 });
    revalidatePath("/deals");
    if (app.slug) revalidatePath(`/apps/${String(app.slug)}`);
  }

  revalidatePath("/dashboard");

  return NextResponse.json({
    ok: true,
    dealOffer: dealOffer ?? "",
    dealCode: dealCode ?? "",
    dealEndsAt: dealEndsAt ?? "",
  });
}
