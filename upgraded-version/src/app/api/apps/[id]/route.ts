import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isValidIcon(value: string): boolean {
  return !value || (value.startsWith("/") && !value.startsWith("//")) || isHttpUrl(value);
}

async function getUserAndSupabase() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { response: NextResponse.json({ error: "Supabase not configured." }, { status: 500 }) };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return { response: NextResponse.json({ error: "Please sign in first." }, { status: 401 }) };
  }

  const serviceClient = createSupabaseServiceClient();
  if (!serviceClient) {
    return { response: NextResponse.json({ error: "Supabase service client is not configured." }, { status: 500 }) };
  }

  return { supabase, serviceClient, userId: user.id };
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const prepared = await getUserAndSupabase();
  if ("response" in prepared) return prepared.response;

  const { serviceClient, userId } = prepared;

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (!body || typeof body !== "object" || Array.isArray(body)) {
    return NextResponse.json({ error: "Invalid app details." }, { status: 400 });
  }

  const data = body as Record<string, unknown>;
  const name = typeof data.name === "string" ? data.name.trim() : "";
  const tagline = typeof data.tagline === "string" ? data.tagline.trim() : "";
  const description = typeof data.description === "string" ? data.description.trim() : "";
  const website = typeof data.website === "string" ? data.website.trim() : "";
  const icon = typeof data.icon === "string" ? data.icon.trim() : "";
  const pricing = data.pricing;
  const priceLabel = typeof data.priceLabel === "string" ? data.priceLabel.trim() : "";

  if (!name || name.length > 120 || !tagline || tagline.length > 180 || description.length > 10000) {
    return NextResponse.json({ error: "Please check the app details and try again." }, { status: 400 });
  }
  if (website && (!isHttpUrl(website) || website.length > 2048)) {
    return NextResponse.json({ error: "Please enter a valid website URL." }, { status: 400 });
  }
  if (icon.length > 2048 || !isValidIcon(icon)) {
    return NextResponse.json({ error: "Please enter a valid icon path or URL." }, { status: 400 });
  }
  if (!["free", "freemium", "paid"].includes(String(pricing)) || priceLabel.length > 80) {
    return NextResponse.json({ error: "Please check the pricing details and try again." }, { status: 400 });
  }

  const { data: existing } = await serviceClient
    .from("apps")
    .select("id, user_id")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "App not found." }, { status: 404 });
  }
  if (String(existing.user_id) !== userId) {
    return NextResponse.json({ error: "Not authorized to edit this app." }, { status: 403 });
  }

  const { error } = await serviceClient
    .from("apps")
    .update({
      name,
      tagline,
      description,
      website: website || null,
      icon: icon || "/site-favicon.svg",
      pricing,
      price_label: priceLabel || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id);

  if (error) {
    return NextResponse.json({ error: "Unable to save app changes." }, { status: 500 });
  }

  revalidateTag("catalog-apps", { expire: 0 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const prepared = await getUserAndSupabase();
  if ("response" in prepared) return prepared.response;

  const { serviceClient, userId } = prepared;

  const { data: existing } = await serviceClient
    .from("apps")
    .select("id, user_id")
    .eq("id", id)
    .maybeSingle();

  if (!existing) {
    return NextResponse.json({ error: "App not found." }, { status: 404 });
  }
  if (String(existing.user_id) !== userId) {
    return NextResponse.json({ error: "Not authorized to delete this app." }, { status: 403 });
  }

  const { error } = await serviceClient.from("apps").delete().eq("id", id);

  if (error) {
    return NextResponse.json({ error: "Unable to delete app." }, { status: 500 });
  }

  revalidateTag("catalog-apps", { expire: 0 });
  return NextResponse.json({ ok: true });
}
