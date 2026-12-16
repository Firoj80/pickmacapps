import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { BadgeCheck, ChevronRight } from "lucide-react";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { isUuid } from "@/lib/claims";
import { ClaimForm } from "@/components/claim-form";
import { OptimizedImage } from "@/components/optimized-image";

export const metadata: Metadata = {
  title: "Claim your app",
  description: "Claim ownership of a Mac app already listed on PickMacApps.",
  robots: { index: false, follow: false },
};

interface ClaimAppRow {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  icon: string;
  website: string;
  user_id?: string | null;
}

async function ClaimDetailContent({ params }: { params: Promise<{ appId: string }> }) {
  const { appId } = await params;
  const claimPath = `/claim/${appId}`;

  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    redirect(`/login?next=${encodeURIComponent(claimPath)}`);
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) {
    redirect(`/login?next=${encodeURIComponent(claimPath)}`);
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name")
    .eq("id", user.id)
    .maybeSingle();
  if (!profile) {
    redirect(`/onboarding?next=${encodeURIComponent(claimPath)}`);
  }

  // Accept either the app UUID (from app pages) or its slug. The first
  // attempt selects user_id; retry without it before the migration runs.
  const fetchApp = (withUserId: boolean) => {
    const columns = withUserId
      ? "id, slug, name, tagline, icon, website, user_id"
      : "id, slug, name, tagline, icon, website";
    const query = supabase.from("apps").select(columns);
    return (isUuid(appId) ? query.eq("id", appId) : query.eq("slug", appId)).maybeSingle();
  };

  let { data: appData, error: appError } = await fetchApp(true);
  if (appError || !appData) {
    const retry = await fetchApp(false);
    appData = retry.data;
    appError = retry.error;
  }
  const app = appData as ClaimAppRow | null;
  if (appError || !app) {
    notFound();
  }

  if (isUuid(appId) && app.slug) {
    redirect(`/claim/${app.slug}`);
  }

  const appIdText = String(app.id);
  const service = createSupabaseServiceClient();
  const claimClient = service ?? supabase;
  const { data: claims } = await claimClient
    .from("app_claims")
    .select("id, status, user_id, claim_url, created_at")
    .eq("app_id", appIdText)
    .in("status", ["pending", "approved"])
    .order("created_at", { ascending: false });
  const claimRows = claims ?? [];
  const ownPending = claimRows.find(
    (claim) => claim.status === "pending" && String(claim.user_id) === user.id,
  );
  const otherPending = claimRows.find(
    (claim) => claim.status === "pending" && String(claim.user_id) !== user.id,
  );
  const isClaimed = Boolean(app.user_id);
  const website = String(app.website || "");

  return (
    <div className="mx-auto w-full max-w-[640px]">
      <Link
        href={`/apps/${app.slug}`}
        className="inline-flex items-center gap-1 text-[13.5px] font-medium text-muted transition hover:text-ink"
      >
        <span>←</span>
        <span>Back to {app.name}</span>
      </Link>

      <div className="mt-6 flex items-start gap-4">
        {app.icon ? (
          <OptimizedImage
            src={String(app.icon)}
            alt={app.name}
            width={64}
            height={64}
            className="h-16 w-16 shrink-0 rounded-[18px] border border-line bg-surface-2 object-cover"
          />
        ) : (
          <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-[18px] bg-surface-2 text-xl font-bold text-ink">
            {(app.name[0] || "A").toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <h1 className="flex items-center gap-2 text-[26px] font-bold tracking-[-0.02em] text-ink">
            Claim {app.name}
            <BadgeCheck className="h-5 w-5 shrink-0 text-accent" />
          </h1>
          <p className="mt-1 text-[14px] text-muted">{app.tagline}</p>
        </div>
      </div>

      <div className="mt-8 rounded-3xl border border-line bg-surface p-5 sm:p-6">
        {isClaimed ? (
          <div>
            <p className="text-[15px] font-semibold text-ink">This app already has an owner</p>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
              {String(app.user_id) === user.id
                ? "It's bound to your account — find it in your dashboard and launch picker."
                : "Claims are closed for apps that are already bound to an account."}
            </p>
            <Link
              href="/dashboard"
              className="mt-4 inline-flex items-center gap-1 rounded-full bg-accent px-4 py-2 text-[13px] font-semibold text-white hover:brightness-110"
            >
              Go to dashboard <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
        ) : ownPending ? (
          <div>
            <p className="text-[15px] font-semibold text-ink">Your claim is pending review</p>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
              We&apos;re verifying your proof URL. You&apos;ll get control of {app.name} as
              soon as an admin approves it.
            </p>
          </div>
        ) : otherPending ? (
          <div>
            <p className="text-[15px] font-semibold text-ink">A claim is already pending</p>
            <p className="mt-2 text-[13.5px] leading-relaxed text-muted">
              Another user&apos;s claim for {app.name} is awaiting review, so new claims are
              paused for this app.
            </p>
          </div>
        ) : (
          <>
            <p className="text-[14px] leading-relaxed text-body">
              {app.name} is listed on PickMacApps without an owner account. Claim it to bind
              it to <strong className="font-semibold text-ink">{user.email}</strong> — after
              approval you can launch featured placements and manage the listing from your
              dashboard.
            </p>
            <div className="mt-6">
              <ClaimForm appId={appIdText} appName={app.name} appWebsite={website || undefined} />
            </div>
          </>
        )}
      </div>
    </div>
  );
}

export default function ClaimPage({ params }: { params: Promise<{ appId: string }> }) {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-10 pb-20 sm:px-6 lg:px-8">
      <Suspense fallback={<div className="mx-auto h-96 max-w-[640px] animate-pulse rounded-3xl bg-surface" />}>
        <ClaimDetailContent params={params} />
      </Suspense>
    </main>
  );
}
