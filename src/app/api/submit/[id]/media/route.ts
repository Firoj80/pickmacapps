import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import {
  InvalidImageError,
  MAX_PUBLIC_IMAGE_BYTES,
  uploadPublicImage,
} from "@/lib/public-media-storage";
import { getListingAccess } from "@/lib/listing-access";

const IMAGE_KINDS = new Set(["icon", "screenshot"]);

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured." }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const db = createSupabaseServiceClient() ?? supabase;
  const [{ data: submission }, { data: app }] = await Promise.all([
    db.from("submissions").select("id, user_id, email").eq("id", id).maybeSingle(),
    db.from("apps").select("id, user_id").eq("id", id).maybeSingle(),
  ]);

  if (!submission && !app) {
    return NextResponse.json({ error: "Listing not found." }, { status: 404 });
  }

  if (!getListingAccess(user, submission, app).canEdit) {
    return NextResponse.json({ error: "Not authorized." }, { status: 403 });
  }

  let formData: FormData;
  try {
    formData = await request.formData();
  } catch {
    return NextResponse.json({ error: "Invalid image upload request." }, { status: 400 });
  }
  const kind = formData.get("kind");
  const file = formData.get("file");
  if (!IMAGE_KINDS.has(String(kind)) || !(file instanceof File)) {
    return NextResponse.json({ error: "Choose an app icon or screenshot to upload." }, { status: 400 });
  }
  if (file.size > MAX_PUBLIC_IMAGE_BYTES) {
    return NextResponse.json({ error: "Image must be smaller than 5 MB." }, { status: 413 });
  }

  const serviceClient = createSupabaseServiceClient();
  if (!serviceClient) {
    return NextResponse.json(
      { error: "Image storage is not configured on the server." },
      { status: 500 },
    );
  }

  try {
    const bytes = new Uint8Array(await file.arrayBuffer());
    const path = `user-uploads/submissions/${id}/${String(kind)}`;
    const url = await uploadPublicImage(serviceClient, path, bytes, file.type);
    return NextResponse.json({ ok: true, url });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Could not upload image.";
    const status = error instanceof InvalidImageError ? 400 : 500;
    return NextResponse.json({ error: message }, { status });
  }
}
