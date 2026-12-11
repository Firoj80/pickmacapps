import { revalidateTag } from "next/cache";
import { NextResponse } from "next/server";
import { isAdminUser } from "@/lib/admin-auth";
import { createSupabaseServerClient } from "@/lib/supabase/server";

function normalize(value: unknown): string {
  return String(value ?? "").trim().toLowerCase();
}

export async function POST() {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase is not configured." }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!isAdminUser(user)) {
    return NextResponse.json({ error: "Admin access required." }, { status: 403 });
  }

  const [
    { data: submissions, error: submissionError },
    { data: apps, error: appError },
  ] = await Promise.all([
    supabase
      .from("submissions")
      .select("id, app_name, website")
      .eq("status", "approved")
      .limit(1000),
    supabase
      .from("apps")
      .select("id, name, website")
      .eq("status", "published")
      .limit(1000),
  ]);

  if (submissionError) {
    console.error("Unable to load approved submissions for date update:", submissionError.message);
    return NextResponse.json({ error: "Unable to load approved submissions." }, { status: 500 });
  }
  if (appError) {
    console.error("Unable to load published apps for date update:", appError.message);
    return NextResponse.json({ error: "Unable to load published apps." }, { status: 500 });
  }

  const appRows = apps ?? [];
  const updatedIds = new Set<string>();
  const seenSubmissionKeys = new Set<string>();
  const now = new Date().toISOString();
  let unmatchedSubmissions = 0;

  for (const submission of submissions ?? []) {
    const submissionId = String(submission.id);
    const submissionName = normalize(submission.app_name);
    const submissionWebsite = normalize(submission.website);
    const submissionKey = submissionWebsite || submissionName || submissionId;
    if (seenSubmissionKeys.has(submissionKey)) continue;
    seenSubmissionKeys.add(submissionKey);

    const app = appRows.find((candidate) =>
      String(candidate.id) === submissionId ||
      (submissionName !== "" && normalize(candidate.name) === submissionName) ||
      (submissionWebsite !== "" && normalize(candidate.website) === submissionWebsite),
    );

    if (!app) {
      unmatchedSubmissions += 1;
      continue;
    }

    const appId = String(app.id);
    if (updatedIds.has(appId)) continue;

    const { error } = await supabase
      .from("apps")
      .update({ created_at: now, updated_at: now })
      .eq("id", appId)
      .eq("status", "published");

    if (error) {
      console.error(`Unable to update listing date for app ${appId}:`, error.message);
      if (updatedIds.size > 0) revalidateTag("catalog-apps", { expire: 0 });
      return NextResponse.json(
        {
          error: `Updated ${updatedIds.size} app dates before an error occurred.`,
          updatedApps: updatedIds.size,
          unmatchedSubmissions,
        },
        { status: 500 },
      );
    }

    updatedIds.add(appId);
  }

  if (updatedIds.size > 0) revalidateTag("catalog-apps", { expire: 0 });

  return NextResponse.json({
    updatedApps: updatedIds.size,
    unmatchedSubmissions,
  });
}
