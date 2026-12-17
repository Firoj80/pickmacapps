import { NextResponse } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { isAdminUser } from "@/lib/admin-auth";
import {
  approveSubmissionById,
  rejectSubmissionById,
} from "@/lib/submission-moderation";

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

  if (!isAdminUser(user)) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Invalid request body." }, { status: 400 });
  }

  if (
    !body ||
    typeof body !== "object" ||
    !("action" in body) ||
    (body.action !== "approve" && body.action !== "reject")
  ) {
    return NextResponse.json({ error: "Action must be approve or reject." }, { status: 400 });
  }

  const result =
    body.action === "reject"
      ? await rejectSubmissionById(supabase, id)
      : await approveSubmissionById(supabase, id);

  if (!result.ok) {
    return NextResponse.json({ error: result.error }, { status: result.httpStatus });
  }

  if (result.status === "rejected") {
    return NextResponse.json({ ok: true, status: "rejected" });
  }

  if (result.status === "scheduled") {
    return NextResponse.json({
      ok: true,
      status: "scheduled",
      scheduledFor: result.scheduledFor,
    });
  }

  return NextResponse.json({ ok: true, status: "approved", slug: result.slug });
}
