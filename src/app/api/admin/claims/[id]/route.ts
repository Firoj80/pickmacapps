import { NextResponse } from "next/server";
import { isAdminUser } from "@/lib/admin-auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { approveClaimById, rejectClaimById } from "@/lib/claim-moderation";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { id } = await context.params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user || !isAdminUser(user)) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  let body: { action?: unknown; admin_notes?: unknown; adminNotes?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (body.action !== "approve" && body.action !== "reject") {
    return NextResponse.json({ error: "Action must be approve or reject." }, { status: 400 });
  }
  const rawNotes = body.admin_notes ?? body.adminNotes;
  const adminNotes =
    typeof rawNotes === "string" && rawNotes.trim()
      ? rawNotes.trim().slice(0, 2000)
      : null;

  const db = createSupabaseServiceClient() ?? supabase;
  const result =
    body.action === "reject"
      ? await rejectClaimById(db, id, user.id, adminNotes)
      : await approveClaimById(db, id, user.id, adminNotes);

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.httpStatus });
  }

  if (result.status === "rejected") {
    return NextResponse.json({ ok: true, status: "rejected" });
  }

  return NextResponse.json({ ok: true, status: "approved", slug: result.slug });
}
