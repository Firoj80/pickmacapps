import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { notifyUserRegistered } from "@/lib/telegram";
import {
  decodeImageDataUrl,
  InvalidImageError,
  uploadPublicImage,
} from "@/lib/public-media-storage";

const USERNAME_RE = /^[a-z0-9_]{3,20}$/;

function normalizeWebsite(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const raw = (searchParams.get("username") || "").trim().toLowerCase();

  if (!USERNAME_RE.test(raw)) {
    return NextResponse.json({ available: false, reason: "invalid" });
  }

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ available: true });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: existing } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", raw)
    .maybeSingle();

  const available = !existing || (user != null && existing.id === user.id);
  return NextResponse.json({ available });
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  let body: Record<string, unknown>;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  const username = String(body.username || "").trim().toLowerCase();
  const name = String(body.name || "").trim();
  const headline = String(body.headline || "").trim().slice(0, 120) || null;
  const xHandle = String(body.xHandle || "").trim().replace(/^@+/, "") || null;
  const website = normalizeWebsite(String(body.website || ""));
  const avatarUrl =
    typeof body.avatarUrl === "string" && body.avatarUrl.trim()
      ? body.avatarUrl.trim()
      : null;

  if (!USERNAME_RE.test(username)) {
    return NextResponse.json(
      { error: "Username must be 3–20 lowercase letters, numbers, or _." },
      { status: 400 },
    );
  }

  if (!name) {
    return NextResponse.json({ error: "Please enter your name." }, { status: 400 });
  }

  if (!xHandle) {
    return NextResponse.json({ error: "Please enter your X handle." }, { status: 400 });
  }

  let storedAvatarUrl = avatarUrl;
  if (avatarUrl?.startsWith("data:")) {
    const serviceClient = createSupabaseServiceClient();
    if (!serviceClient) {
      return NextResponse.json(
        { error: "Image storage is not configured on the server." },
        { status: 500 },
      );
    }

    try {
      const { bytes, contentType } = decodeImageDataUrl(avatarUrl);
      storedAvatarUrl = await uploadPublicImage(
        serviceClient,
        `user-uploads/profiles/${user.id}/avatar`,
        bytes,
        contentType,
      );
    } catch (error) {
      const message = error instanceof Error ? error.message : "Could not upload profile photo.";
      const status = error instanceof InvalidImageError ? 400 : 500;
      return NextResponse.json({ error: message }, { status });
    }
  }

  const { data: existing } = await supabase
    .from("profiles")
    .select("id")
    .eq("username", username)
    .maybeSingle();

  if (existing && existing.id !== user.id) {
    return NextResponse.json(
      { error: "That username is already taken. Try another one." },
      { status: 409 },
    );
  }

  const { data: currentProfile } = await supabase
    .from("profiles")
    .select("username")
    .eq("id", user.id)
    .maybeSingle();
  const isNewRegistration = !currentProfile?.username;

  const { error: upsertErr } = await supabase.from("profiles").upsert(
    {
      id: user.id,
      username,
      name,
      headline,
      x_handle: xHandle,
      website,
      avatar_url: storedAvatarUrl,
      updated_at: new Date().toISOString(),
    },
    { onConflict: "id" },
  );

  if (upsertErr) {
    return NextResponse.json({ error: upsertErr.message }, { status: 400 });
  }

  if (isNewRegistration) {
    const rawProvider =
      (typeof user.app_metadata?.provider === "string" && user.app_metadata.provider) ||
      user.identities?.[0]?.provider ||
      "email";
    await notifyUserRegistered({
      name,
      username,
      email: user.email || "",
      method: rawProvider,
    });
  }

  return NextResponse.json({ ok: true, username });
}
