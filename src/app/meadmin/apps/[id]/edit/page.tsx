import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { isAdminUser } from "@/lib/admin-auth";
import { loadEditorListing } from "@/lib/editor-listing";
import { DraftEditor } from "@/components/draft-editor";
import { PickMacAppsIcon } from "@/components/brand-logo";

export const metadata: Metadata = {
  title: "Admin Edit Listing · PickMacApps",
  description: "Edit or publish an app listing from the Admin workspace.",
  robots: { index: false, follow: false },
};

async function AdminEditContent({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect("/meadmin");
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user || !isAdminUser(user)) {
    redirect("/meadmin");
  }

  const db = createSupabaseServiceClient() ?? supabase;
  const listing = await loadEditorListing(db, user, id);

  if (!listing) {
    notFound();
  }

  return <DraftEditor initial={listing.initial} isAdmin={true} />;
}

export default function AdminEditAppPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <div
      data-admin-page
      className="min-h-screen bg-[#f4f5f7] text-zinc-950 dark:bg-[#09090b] dark:text-zinc-50"
    >
      <div className="flex min-h-screen flex-col md:flex-row">
        <aside className="flex shrink-0 flex-col bg-[#111318] text-white md:sticky md:top-0 md:h-screen md:w-[260px]">
          <div className="flex items-center gap-3 px-5 py-5">
            <PickMacAppsIcon className="h-10 w-10" />
            <div>
              <p className="text-sm font-bold tracking-tight">PickMacApps</p>
              <p className="mt-0.5 text-[11px] text-white/50">Admin workspace</p>
            </div>
          </div>

          <div className="px-3 pb-4 pt-2">
            <Link
              href="/meadmin"
              className="flex min-h-10 items-center gap-2.5 rounded-xl bg-white/10 px-3 text-[13px] font-medium text-white transition hover:bg-white/15"
            >
              <ArrowLeft className="h-4 w-4 shrink-0" />
              Back to Admin
            </Link>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-7 sm:px-7 sm:py-9 lg:px-10">
          <div className="mx-auto max-w-5xl">
            <Suspense
              fallback={
                <div className="mx-auto h-96 max-w-5xl animate-pulse rounded-3xl bg-surface" />
              }
            >
              <AdminEditContent params={params} />
            </Suspense>
          </div>
        </main>
      </div>
    </div>
  );
}
