import { revalidatePath, revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminUser } from "@/lib/admin-auth";
import { LAUNCH_PLANS, type LaunchPlan } from "@/lib/dodo";
import { createSupabaseServerClient } from "@/lib/supabase/server";

async function getAdminClient() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return { response: NextResponse.json({ error: "Supabase is not configured." }, { status: 500 }) };
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!isAdminUser(user)) {
    return { response: NextResponse.json({ error: "Admin access required." }, { status: 403 }) };
  }

  return { supabase, response: null };
}

function isLaunchPlan(value: unknown): value is LaunchPlan {
  return typeof value === "string" && Object.prototype.hasOwnProperty.call(LAUNCH_PLANS, value);
}

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { supabase, response } = await getAdminClient();
  if (response) return response;

  let body: { plan?: unknown };
  try {
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json({ error: "Invalid feature request." }, { status: 400 });
  }
  if (!isLaunchPlan(body.plan)) {
    return NextResponse.json({ error: "Select a valid featured duration." }, { status: 400 });
  }

  const { id } = await context.params;
  const { error } = await supabase.rpc("set_admin_feature", {
    p_app_id: id,
    p_duration_days: LAUNCH_PLANS[body.plan].days,
  });
  if (error) {
    console.error("Unable to set admin featured period:", error.message);
    return NextResponse.json({ error: "Unable to feature this app." }, { status: 400 });
  }

  revalidateTag("catalog-apps", { expire: 0 });
  revalidatePath("/");
  revalidatePath("/apps");
  return NextResponse.json({ ok: true });
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> },
) {
  const { supabase, response } = await getAdminClient();
  if (response) return response;

  const { id } = await context.params;
  const { error } = await supabase.rpc("remove_admin_feature", { p_app_id: id });
  if (error) {
    console.error("Unable to remove admin featured app:", error.message);
    return NextResponse.json({ error: "Unable to remove this app from featured." }, { status: 400 });
  }

  revalidateTag("catalog-apps", { expire: 0 });
  revalidatePath("/");
  revalidatePath("/apps");
  return NextResponse.json({ ok: true });
}
