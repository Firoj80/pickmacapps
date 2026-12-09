import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isAdminUser } from "@/lib/admin-auth";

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

async function getAdminClient() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { response: NextResponse.json({ error: "Supabase not configured." }, { status: 500 }) };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!isAdminUser(user)) {
    return { response: NextResponse.json({ error: "Admin access required." }, { status: 403 }) };
  }

  return { supabase };
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { supabase, response } = await getAdminClient();
  if (response) return response;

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
  const categorySlug = typeof data.category === "string" ? data.category.trim() : "";
  const pricing = data.pricing;
  const priceLabel = typeof data.priceLabel === "string" ? data.priceLabel.trim() : "";

  if (
    !name ||
    name.length > 120 ||
    !tagline ||
    tagline.length > 180 ||
    description.length > 10000 ||
    !isHttpUrl(website) ||
    website.length > 2048 ||
    icon.length > 2048 ||
    !isValidIcon(icon) ||
    !categorySlug ||
    !["free", "freemium", "paid"].includes(String(pricing)) ||
    priceLabel.length > 80
  ) {
    return NextResponse.json({ error: "Please check the app details and try again." }, { status: 400 });
  }

  const { data: category, error: categoryError } = await supabase
    .from("categories")
    .select("slug, name")
    .eq("slug", categorySlug)
    .maybeSingle();

  if (categoryError) {
    return NextResponse.json({ error: "Unable to verify the app category." }, { status: 500 });
  }
  if (!category) {
    return NextResponse.json({ error: "Select a valid app category." }, { status: 400 });
  }

  const { id } = await context.params;
  const { data: updated, error } = await supabase
    .from("apps")
    .update({
      name,
      tagline,
      description,
      website,
      icon: icon || "/site-favicon.svg",
      category: category.slug,
      category_name: category.name,
      pricing,
      price_label: priceLabel || null,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Unable to save app changes." }, { status: 500 });
  }
  if (!updated) {
    return NextResponse.json({ error: "App not found." }, { status: 404 });
  }

  revalidateTag("catalog-apps", { expire: 0 });
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { supabase, response } = await getAdminClient();
  if (response) return response;

  const { id } = await context.params;
  const { data: deleted, error } = await supabase
    .from("apps")
    .delete()
    .eq("id", id)
    .select("id")
    .maybeSingle();

  if (error) {
    return NextResponse.json({ error: "Unable to delete app." }, { status: 500 });
  }
  if (!deleted) {
    return NextResponse.json({ error: "App not found." }, { status: 404 });
  }

  revalidateTag("catalog-apps", { expire: 0 });
  return NextResponse.json({ ok: true });
}
