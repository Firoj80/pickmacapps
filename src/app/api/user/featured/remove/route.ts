import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  let body: { app_id?: string };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request." }, { status: 400 });
  }

  if (!body.app_id) {
    return NextResponse.json({ error: "App ID is required." }, { status: 400 });
  }

  const { error } = await supabase
    .from("apps")
    .update({
      editor_choice: false,
      featured_tier: null,
      featured_source: null,
      featured_at: null,
      featured_until: null,
    })
    .eq("id", body.app_id)
    .eq("user_id", user.id);

  if (error) {
    console.error("Unable to remove featured app:", error.message);
    return NextResponse.json({ error: "Unable to remove featured app." }, { status: 500 });
  }

  revalidateTag("catalog-apps", { expire: 0 });
  return NextResponse.json({ ok: true });
}
