import { Suspense } from "react";
import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { isAdminUser } from "@/lib/admin-auth";
import { loadEditorListing } from "@/lib/editor-listing";
import { DraftEditor } from "@/components/draft-editor";

export const metadata: Metadata = {
  title: "Edit app · Admin",
  description: "Edit app metadata as an admin.",
  robots: { index: false, follow: false },
};

/**
 * Admin-panel entry to the one DraftEditor: same editor as /submit/[id],
 * but opened and kept inside the admin area — back link, save, and delete
 * all return to /admin.
 */
async function AdminEditAppContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const editPath = `/admin/apps/${id}/edit`;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect(`/login?next=${encodeURIComponent(editPath)}`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(editPath)}`);
  }
  if (!isAdminUser(user)) {
    redirect("/dashboard");
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name")
    .eq("id", user.id)
    .maybeSingle();

  const db = createSupabaseServiceClient() ?? supabase;
  const listing = await loadEditorListing(db, user, id, profile?.name || undefined);

  if (!listing || !listing.access.canEdit) {
    notFound();
  }

  return <DraftEditor initial={listing.initial} isAdmin />;
}

export default function AdminEditAppPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    // data-admin-page hides the public site header/footer (globals.css) so
    // the editor stays inside the admin panel instead of the frontend site.
    <div
      data-admin-page
      className="min-h-screen bg-[#f4f5f7] text-zinc-950 dark:bg-[#09090b] dark:text-zinc-50"
    >
      <main className="mx-auto w-full max-w-[1140px] px-4 pt-10 pb-20 sm:px-6 lg:px-8">
        <Suspense fallback={<div className="h-96 w-full animate-pulse rounded-3xl bg-surface" />}>
          <AdminEditAppContent params={params} />
        </Suspense>
      </main>
    </div>
  );
}
