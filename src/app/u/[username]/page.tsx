import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight, Globe } from "lucide-react";
import { getPublicMakerByUsername } from "@/lib/maker-profiles";
import { DirectoryAppCard } from "@/components/app-cards";
import { OptimizedImage } from "@/components/optimized-image";
import { CopyProfileLinkButton } from "@/components/copy-profile-link-button";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo";

function safeExternalUrl(value: string): string | null {
  const raw = value.trim();
  const candidate = /^[a-z][a-z\d+.-]*:\/\//i.test(raw) ? raw : `https://${raw}`;
  try {
    const url = new URL(candidate);
    return url.protocol === "http:" || url.protocol === "https:" ? url.toString() : null;
  } catch {
    return null;
  }
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ username: string }>;
}): Promise<Metadata> {
  const { username } = await params;
  const data = await getPublicMakerByUsername(username);
  if (!data) {
    return { title: "Maker not found", robots: { index: false, follow: false } };
  }

  const { profile, apps } = data;
  const ogImage = `/api/og?type=maker&username=${encodeURIComponent(profile.username)}`;
  const description =
    profile.headline ||
    `${profile.name} (@${profile.username}) has ${apps.length} Mac ${apps.length === 1 ? "app" : "apps"} listed on PickMacApps.`;

  return {
    title: `${profile.name} (@${profile.username})`,
    description,
    alternates: { canonical: `/u/${profile.username}` },
    openGraph: {
      type: "profile",
      title: `${profile.name} (@${profile.username}) | PickMacApps`,
      description,
      url: `/u/${profile.username}`,
      images: [{ url: ogImage, width: 1200, height: 630, alt: `${profile.name} on PickMacApps` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${profile.name} (@${profile.username}) | PickMacApps`,
      description,
      images: [ogImage],
    },
  };
}

async function MakerProfileContent({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  const { username } = await params;
  const data = await getPublicMakerByUsername(username);
  if (!data) {
    notFound();
  }

  const { profile, apps } = data;
  const websiteHref = profile.website ? safeExternalUrl(profile.website) : null;
  const xHref = profile.xHandle
    ? `https://x.com/${encodeURIComponent(profile.xHandle.replace(/^@+/, ""))}`
    : null;

  return (
    <>
      <JsonLdScript
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: `${profile.name} (@${profile.username})`, path: `/u/${profile.username}` },
        ])}
      />

      <Link
        href="/apps"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>All Mac apps</span>
      </Link>

      {/* Maker Profile Header Card */}
      <section className="mt-5 rounded-3xl border border-line bg-surface p-6 sm:p-8">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            {profile.avatarUrl ? (
              <OptimizedImage
                src={profile.avatarUrl}
                alt={profile.name}
                width={72}
                height={72}
                className="h-16 w-16 shrink-0 rounded-2xl border border-line object-cover sm:h-[72px] sm:w-[72px]"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl bg-accent/10 text-[24px] font-bold text-accent sm:h-[72px] sm:w-[72px]">
                {(profile.name.trim()[0] || "@").toUpperCase()}
              </div>
            )}

            <div className="min-w-0">
              <h1 className="text-[24px] font-bold tracking-tight text-ink sm:text-[30px]">
                {profile.name}
              </h1>
              <p className="text-[14px] font-medium text-muted">@{profile.username}</p>
              {profile.headline && (
                <p className="mt-2 max-w-xl text-[14.5px] leading-relaxed text-body">
                  {profile.headline}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-2.5 text-[12.5px]">
                <span className="rounded-full bg-surface-2 px-3 py-1 font-medium text-ink">
                  {apps.length} {apps.length === 1 ? "app" : "apps"} listed
                </span>
                {xHref && (
                  <a
                    href={xHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas px-3 py-1 font-medium text-ink transition hover:bg-surface-2"
                  >
                    <span>@{profile.xHandle?.replace(/^@+/, "")}</span>
                    <ArrowUpRight className="h-3 w-3 text-muted" />
                  </a>
                )}
                {websiteHref && (
                  <a
                    href={websiteHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas px-3 py-1 font-medium text-ink transition hover:bg-surface-2"
                  >
                    <Globe className="h-3.5 w-3.5 text-muted" />
                    <span>Website</span>
                    <ArrowUpRight className="h-3 w-3 text-muted" />
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="shrink-0">
            <CopyProfileLinkButton username={profile.username} label="Share profile" />
          </div>
        </div>
      </section>

      {/* Maker's Approved Apps */}
      <section aria-labelledby="maker-apps-heading" className="mt-10">
        <h2
          id="maker-apps-heading"
          className="text-[20px] font-bold tracking-tight text-ink"
        >
          Mac apps by {profile.name}
        </h2>
        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {apps.map((app) => (
            <DirectoryAppCard key={app.slug} app={app} />
          ))}
        </div>
      </section>
    </>
  );
}

export default function MakerProfilePage({
  params,
}: {
  params: Promise<{ username: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-10 pb-16 sm:px-6 sm:pt-14 lg:px-8">
      <Suspense fallback={<div className="h-72 animate-pulse rounded-3xl bg-surface" />}>
        <MakerProfileContent params={params} />
      </Suspense>
    </main>
  );
}
