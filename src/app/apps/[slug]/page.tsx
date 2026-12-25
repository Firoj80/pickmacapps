import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeftRight, ArrowUpRight, BadgeCheck, ChevronLeft, ChevronRight, Download, ShieldCheck } from "lucide-react";
import { getAppBySlug, getAppsInCategory, getHomepageData } from "@/lib/catalog";
import { appWebsiteRel, formatUsdPriceLabel, pricingText } from "@/lib/catalog-types";
import { DealSidebarCard } from "@/components/deal-card";
import { SponsorsCard } from "@/components/sponsors-card";
import { getLaunchPlanPrices } from "@/lib/dodo";
import { applyPromoDiscountCents, getPromoOffer } from "@/lib/site-metrics";
import { ScreenshotCarousel } from "@/components/screenshot-carousel";
import { DirectoryAppCard } from "@/components/app-cards";
import { AskAiSection } from "@/components/ask-ai";
import { TrackedOutboundLink } from "@/components/tracked-link";
import { CategoryIcon } from "@/components/category-icon";
import { CATEGORY_MAP } from "@/lib/categories-data";
import { DEFAULT_ALTERNATIVES } from "@/lib/catalog";
import { OptimizedImage } from "@/components/optimized-image";
import { YouTubeVideo } from "@/components/youtube-video";
import { ClaimButton } from "@/components/claim-button";
import { getClaimStateForApp } from "@/lib/claims";
import { getPublicProfileSummaryByUserId } from "@/lib/maker-profiles";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const app = await getAppBySlug(slug);
  if (!app) {
    return { title: { absolute: "PickMacApps" } };
  }

  const firstScreenshot =
    (app.demo && !/\.mp4($|\?)/i.test(app.demo) ? app.demo : undefined) ||
    app.galleryImages?.[0] ||
    undefined;
  const ogImage = firstScreenshot || app.icon || "/og-v3.jpg";

  return {
    title: `${app.name} for Mac`,
    description: app.tagline,
    alternates: { canonical: `/apps/${slug}` },
    openGraph: {
      type: "website",
      title: `${app.name} for Mac | PickMacApps`,
      description: app.tagline,
      url: `/apps/${slug}`,
      images: [
        {
          url: ogImage,
          alt: `${app.name} screenshot`,
        },
      ],
    },
    twitter: {
      card: "summary_large_image",
      title: `${app.name} for Mac | PickMacApps`,
      description: app.tagline,
      images: [ogImage],
    },
  };
}

export const revalidate = 60;

const SOCIAL_LINK_LABELS: Record<string, string> = {
  x: "X",
  bluesky: "Bluesky",
  threads: "Threads",
  mastodon: "Mastodon",
  linkedin: "LinkedIn",
  github: "GitHub",
  discord: "Discord",
  youtube: "YouTube",
};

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

function safeAppStoreUrl(value: string): string | null {
  const href = safeExternalUrl(value);
  if (!href) return null;

  const hostname = new URL(href).hostname.toLowerCase();
  return hostname === "apps.apple.com" || hostname === "itunes.apple.com" ? href : null;
}

function socialHref(platform: string, value: string): string | null {
  const raw = value.trim();
  const directUrl = /^https?:\/\//i.test(raw) ? safeExternalUrl(raw) : null;
  if (directUrl) return directUrl;

  const handle = raw.replace(/^@/, "");
  if (!handle || /\s/.test(handle)) return null;

  const profileBases: Record<string, string> = {
    x: "https://x.com/",
    bluesky: "https://bsky.app/profile/",
    threads: "https://threads.net/@",
    github: "https://github.com/",
    youtube: "https://youtube.com/@",
  };
  const base = profileBases[platform];
  if (!base) return null;

  const path = platform === "github"
    ? handle.split("/").map(encodeURIComponent).join("/")
    : encodeURIComponent(handle);
  return `${base}${path}`;
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime())
    ? value
    : date.toLocaleDateString("en-US", { month: "long", day: "numeric", year: "numeric" });
}

function GoldenBadge({ className = "h-5 w-5 shrink-0" }: { className?: string }) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2.25"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`${className} fill-amber-500 text-stone-950 drop-shadow-xs`}
      aria-hidden="true"
    >
      <path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z" />
      <path d="m9 12 2 2 4-4" fill="none" />
    </svg>
  );
}

async function AppDetailContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const app = await getAppBySlug(slug);

  if (!app) {
    notFound();
  }

  const appsInSameCategory = await getAppsInCategory(app.category);
  const publicSupabase = createSupabasePublicClient();

  if (publicSupabase) {
    void publicSupabase.rpc("increment_app_views", { p_app_id: app.id }).then(
      () => undefined,
      () => undefined,
    );
  }

  const claimState = app.userId
    ? { hasOpenClaim: true, hasPendingClaim: false, hasApprovedClaim: true }
    : await getClaimStateForApp(app.id);
  const showClaimButton = !app.userId && !claimState.hasOpenClaim;

  const ownerProfile = app.userId
    ? await getPublicProfileSummaryByUserId(app.userId)
    : null;
  const developerDisplayName =
    ownerProfile?.name || app.developerName || `${app.name} Team`;

  const websiteUrl = safeExternalUrl(app.website) ?? app.website;
  const websiteHref = (() => {
    try {
      const u = new URL(websiteUrl);
      u.searchParams.set("ref", "pickmacapps.store");
      return u.toString();
    } catch {
      return websiteUrl;
    }
  })();

  const websiteDomain = (() => {
    try {
      return new URL(app.website).hostname.replace(/^www\./, "");
    } catch {
      return app.website;
    }
  })();
  const appStoreHref = app.macAppStoreUrl ? safeAppStoreUrl(app.macAppStoreUrl) : null;
  const trialHref = app.trialUrl ? safeExternalUrl(app.trialUrl) : null;
  const showTrialCta = trialHref && trialHref !== websiteUrl;
  const showAppStoreCta =
    appStoreHref && appStoreHref !== websiteUrl && appStoreHref !== trialHref;
  const isPaid = app.pricing === "paid" || app.pricing === "subscription";
  const formattedPrice = formatUsdPriceLabel(app.priceLabel);
  const websiteCtaLabel = isPaid
    ? `Buy on website${formattedPrice ? ` · ${formattedPrice}` : ""}`
    : showTrialCta
      ? "Visit website"
      : "Download";
  const socialLinks = Object.entries(app.socialLinks ?? {}).flatMap(([platform, value]) => {
    if (typeof value !== "string") return [];
    const href = socialHref(platform, value);
    return href
      ? [{ platform, href, label: SOCIAL_LINK_LABELS[platform] ?? platform }]
      : [];
  });

  const screenshots = Array.from(
    new Set(
      [
        ...(app.demo && !/\.mp4($|\?)/i.test(app.demo) ? [app.demo] : []),
        ...(app.galleryImages ?? []),
      ].filter(Boolean),
    ),
  );

  const paragraphs = app.description
    ? app.description
        .split(/\n{2,}/)
        .map((p) => p.trim())
        .filter(Boolean)
    : [app.tagline];

  const listedDate =
    app.listedDate ||
    (() => {
      try {
        return new Date(app.createdAt).toLocaleDateString("en-US", {
          month: "long",
          day: "numeric",
          year: "numeric",
        });
      } catch {
        return "2026";
      }
    })();

  const moreInCategory = appsInSameCategory
    .filter((a) => a.slug !== app.slug)
    .slice(0, 6);

  const [{ apps: catalogApps, featuredApps }, launchPrices, promoOffer] = await Promise.all([
    getHomepageData(),
    getLaunchPlanPrices().catch(() => []),
    getPromoOffer(),
  ]);
  const monthRaw = launchPrices.find((p) => p.plan === "month")?.priceCents;
  const monthlyPrice =
    typeof monthRaw === "number"
      ? `$${Math.round(applyPromoDiscountCents(monthRaw, promoOffer).finalCents / 100)}`
      : undefined;

  const slugifyAltName = (value: string) =>
    value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

  const catalogByAltKey = new Map<string, (typeof catalogApps)[number]>();
  for (const item of catalogApps) {
    if (item.slug) catalogByAltKey.set(item.slug.toLowerCase(), item);
    catalogByAltKey.set(slugifyAltName(item.name), item);
  }

  const altNames =
    app.alternatives && app.alternatives.length > 0
      ? app.alternatives.slice(0, 4)
      : DEFAULT_ALTERNATIVES.slice(0, 4).map((item) => item.name);

  const relatedAlternatives = altNames
    .map((name) => {
      const slug = slugifyAltName(name);
      const matched = catalogByAltKey.get(slug);
      if (!matched || matched.slug === app.slug) return null;
      return {
        name: matched.name,
        slug: matched.slug,
        href: `/apps/${matched.slug}`,
        icon: matched.icon,
        tagline: matched.tagline,
      };
    })
    .filter((alt): alt is NonNullable<typeof alt> => alt !== null);

  const reverseAlternatives = catalogApps
    .filter(
      (candidate) =>
        candidate.slug !== app.slug &&
        Array.isArray(candidate.alternatives) &&
        candidate.alternatives.some((rawName) => {
          const s = slugifyAltName(rawName);
          return s === app.slug.toLowerCase() || s === slugifyAltName(app.name);
        }),
    )
    .slice(0, 6);

  const categoryPills = Array.from(
    new Set([app.category, ...(app.secondaryCategories ?? [])]),
  )
    .map((slug) => CATEGORY_MAP.get(slug))
    .filter((c): c is NonNullable<typeof c> => Boolean(c));

  const siteUrl = (process.env.NEXT_PUBLIC_SITE_URL || "https://pickmacapps.store").replace(/\/+$/, "");

  const numericPrice = app.priceLabel?.match(/\d+(?:\.\d+)?/)?.[0];
  const offerPrice = numericPrice ?? "0";

  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "SoftwareApplication",
    name: app.name,
    applicationCategory: app.categoryName,
    operatingSystem: "macOS",
    description: app.tagline,
    url: `${siteUrl}/apps/${app.slug}`,
    image: app.icon,
    author: {
      "@type": "Person",
      name: developerDisplayName,
    },
    offers: {
      "@type": "Offer",
      price: offerPrice,
      priceCurrency: "USD",
      availability: "https://schema.org/InStock",
      ...(app.macAppStoreUrl ? { url: app.macAppStoreUrl } : {}),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <JsonLdScript
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Categories", path: "/categories" },
          { name: app.categoryName, path: `/categories/${app.category}` },
          { name: app.name, path: `/apps/${app.slug}` },
        ])}
      />
      {/* 1. Back Navigation */}
      <Link
        href={`/categories/${app.category}`}
        className="inline-flex items-center gap-1 text-[13.5px] font-medium text-muted transition hover:text-ink"
      >
        <ChevronLeft className="h-4 w-4" />
        <span>{app.categoryName}</span>
      </Link>

      {/* 2. App Hero Card (Nested Card Style) */}
      <div className="mt-4 rounded-[24px] border border-line bg-surface p-2">
        <div className="flex flex-col justify-between gap-5 rounded-[18px] border border-line bg-gradient-to-br from-emerald-500/[0.06] via-surface-2/60 to-surface-2/80 p-5 sm:flex-row sm:items-center sm:p-6">
          <div className="flex items-center gap-4 sm:gap-5">
            <OptimizedImage
              src={app.icon}
              alt={app.name}
              width={72}
              height={72}
              className="h-16 w-16 shrink-0 rounded-[16px] border border-line bg-surface-2 object-cover shadow-md sm:h-[72px] sm:w-[72px] sm:rounded-[18px]"
            />
            <div className="min-w-0">
              <div className="flex items-center gap-2">
                <h1 className="text-[26px] font-bold leading-tight tracking-[-0.03em] text-ink sm:text-[32px]">
                  {app.name}
                </h1>
                {app.editorChoice || app.featured ? (
                  <a href="https://pickmacapps.store/sponsor" title="Featured on PickMacApps">
                    <GoldenBadge className="h-5 w-5" />
                  </a>
                ) : app.isFastTrack ? (
                  <span title="Verified Fast Track on PickMacApps">
                    <BadgeCheck className="h-5 w-5 fill-accent/15 text-accent" />
                  </span>
                ) : null}
              </div>
              <p className="mt-1 text-[14.5px] leading-snug text-muted sm:text-[15.5px]">{app.tagline}</p>
              <p className="mt-1.5 text-[12.5px] text-faint">
                {pricingText(app)} · {app.macosVersion || "macOS 14 or later"}
              </p>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2 sm:justify-end">
            {showTrialCta && (
              <a
                href={trialHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-[13.5px] font-medium text-ink shadow-xs transition hover:border-line-2 hover:bg-surface-2"
              >
                {isPaid ? "Free trial" : "Download"}
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
            {showAppStoreCta && (
              <a
                href={appStoreHref}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-[13.5px] font-medium text-ink shadow-xs transition hover:border-line-2 hover:bg-surface-2"
              >
                Mac App Store
                <ArrowUpRight className="h-3.5 w-3.5" />
              </a>
            )}
            <Link
              href={`/compare?apps=${app.slug}`}
              className="inline-flex h-10 items-center gap-1.5 rounded-full border border-line bg-surface px-4 text-[13.5px] font-medium text-ink shadow-xs transition hover:border-line-2 hover:bg-surface-2"
            >
              <ArrowLeftRight className="h-3.5 w-3.5" />
              <span>Compare</span>
            </Link>
            <TrackedOutboundLink
              appId={app.id}
              href={websiteHref}
              target="_blank"
              rel={appWebsiteRel(app)}
              className="inline-flex h-10 items-center gap-1.5 rounded-full bg-orange-500 px-5 text-[13.5px] font-semibold text-white shadow-sm shadow-orange-500/25 transition hover:bg-orange-400"
            >
              {isPaid ? <ArrowUpRight className="h-4 w-4" /> : <Download className="h-4 w-4" />}
              <span>{websiteCtaLabel}</span>
            </TrackedOutboundLink>
          </div>
        </div>
      </div>

      {/* 3. Unified Two-Column Layout: Gallery + About (Left) & Facts + Extras Sidebar (Right) */}
      <div className="mt-5 flex flex-col gap-6 lg:grid lg:grid-cols-[minmax(0,1fr)_320px] lg:items-start lg:gap-x-6 lg:gap-y-0">
        {/* Left Column */}
        <div className="contents lg:col-start-1 lg:block lg:min-w-0 lg:space-y-8">
          <div className="order-1">
            <ScreenshotCarousel appName={app.name} images={screenshots} className="relative" />
          </div>

          <section aria-labelledby="about-heading" className="order-2">
            <h2 id="about-heading" className="text-[21px] font-semibold tracking-[-0.02em] text-ink">
              About {app.name}
            </h2>
            <div className="mt-3.5 space-y-4 text-[15.5px] leading-[1.65] text-body">
              {paragraphs.map((p, idx) => (
                <p key={idx} className="whitespace-pre-line">
                  {p}
                </p>
              ))}
            </div>
          </section>

          {app.youtubeUrl && (
            <div className="order-3">
              <YouTubeVideo appName={app.name} url={app.youtubeUrl} />
            </div>
          )}

          {/* Reverse Alternatives: Apps listed as alternatives TO this app */}
          {reverseAlternatives.length > 0 && (
          <section aria-labelledby="alternatives-to-this-heading" className="order-6">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h2 id="alternatives-to-this-heading" className="text-[21px] font-semibold tracking-[-0.02em] text-ink">
                  Alternatives to {app.name}
                </h2>
                <p className="mt-1 text-[13.5px] text-muted">
                  Mac apps listed as alternatives to {app.name}.
                </p>
              </div>
              <Link
                href={`/alternatives/${app.slug}`}
                className="shrink-0 text-[13px] font-medium text-accent hover:underline"
              >
                See all
              </Link>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2">
              {reverseAlternatives.map((alt) => (
                <Link
                  key={alt.slug}
                  href={`/apps/${alt.slug}`}
                  className="group flex h-[72px] items-center justify-between gap-3 rounded-2xl bg-surface-2/80 px-4 transition hover:bg-surface-2 dark:bg-[#161618] dark:hover:bg-[#222226]"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    {alt.icon ? (
                      <OptimizedImage
                        src={alt.icon}
                        alt={alt.name}
                        width={40}
                        height={40}
                        className="h-10 w-10 shrink-0 rounded-xl object-cover ring-1 ring-line"
                      />
                    ) : (
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-surface text-[15px] font-bold text-ink ring-1 ring-line">
                        {alt.name.charAt(0)}
                      </span>
                    )}
                    <div className="min-w-0">
                      <p className="truncate text-[14px] font-semibold text-ink">{alt.name}</p>
                      <p className="truncate text-[12px] text-muted">{alt.tagline || "Mac app"}</p>
                    </div>
                  </div>
                  <ChevronRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
                </Link>
              ))}
            </div>
          </section>
          )}
        </div>

        {/* Right Sidebar */}
        <aside
          aria-label="App metadata"
          className="contents lg:sticky lg:top-20 lg:col-start-2 lg:block lg:max-h-[calc(100vh-6rem)] lg:space-y-5 lg:self-start lg:overflow-y-auto lg:[scrollbar-width:none]"
        >
          {app.dealBadge || app.dealCode ? (
            <div className="order-4">
              <DealSidebarCard
                badge={app.dealBadge || "Member deal"}
                appSlug={app.slug}
                priceLabel={app.priceLabel}
                websiteHref={websiteHref}
                endsLabel={app.dealEndsAt ? `Ends ${formatDate(app.dealEndsAt)}` : undefined}
                loginHref={`/login?next=${encodeURIComponent(`/apps/${app.slug}`)}`}
              />
            </div>
          ) : showClaimButton ? (
            <div className="order-4">
              <ClaimButton appId={app.id} appSlug={app.slug} variant="card" />
            </div>
          ) : null}

          <div className="order-5 rounded-[22px] border border-line bg-surface p-2">
            <div className="rounded-[16px] border border-line bg-surface-2/70 p-5 text-[13px]">
              <h2 className="text-[14.5px] font-semibold tracking-tight text-ink">
                Mac compatibility &amp; facts
              </h2>
              <dl className="mt-3.5 divide-y divide-line">
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-muted">Category</dt>
                  <dd className="min-w-0 truncate text-right font-medium text-ink">
                    <Link href={`/categories/${app.category}`} className="inline-flex items-center gap-0.5 hover:text-accent">
                      <span>{app.categoryName}</span>
                      <ChevronRight className="h-3.5 w-3.5 text-muted" />
                    </Link>
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-muted">Price</dt>
                  <dd className="text-right font-medium text-ink">{pricingText(app)}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-muted">Requires</dt>
                  <dd className="text-right font-medium text-ink">{app.macosVersion || "macOS 14 or later"}</dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-muted">Apple silicon</dt>
                  <dd className="text-right font-medium text-ink">
                    {app.appleSilicon !== false ? "Native or Universal" : "Intel only"}
                  </dd>
                </div>
                {app.languages && app.languages.length > 0 && (
                  <div className="flex items-start justify-between gap-4 py-2">
                    <dt className="shrink-0 text-muted">Languages</dt>
                    <dd className="text-right font-medium text-ink">{app.languages.join(", ")}</dd>
                  </div>
                )}
                {app.trialDuration && (
                  <div className="flex items-center justify-between gap-3 py-2">
                    <dt className="text-muted">Free trial</dt>
                    <dd className="text-right font-medium text-ink">{app.trialDuration}</dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-muted">Distribution</dt>
                  <dd className="text-right font-medium text-ink">
                    {appStoreHref ? "Mac App Store & Direct" : "Direct"}
                  </dd>
                </div>
                {app.notarized && (
                  <div className="flex items-center justify-between gap-3 py-2">
                    <dt className="text-muted">Apple notarized</dt>
                    <dd className="text-right font-medium text-emerald-500">Yes</dd>
                  </div>
                )}
                {appStoreHref && (
                  <div className="flex items-center justify-between gap-3 py-2">
                    <dt className="text-muted">Mac App Store</dt>
                    <dd className="text-right">
                      <a href={appStoreHref} target="_blank" rel="noopener noreferrer" className="font-medium text-accent hover:underline">
                        View app ↗
                      </a>
                    </dd>
                  </div>
                )}
                {trialHref && (
                  <div className="flex items-center justify-between gap-3 py-2">
                    <dt className="text-muted">Trial download</dt>
                    <dd className="text-right">
                      <a href={trialHref} target="_blank" rel="noopener noreferrer" className="font-medium text-accent hover:underline">
                        Get trial ↗
                      </a>
                    </dd>
                  </div>
                )}
                {app.isOpenSource && (
                  <div className="flex items-center justify-between gap-3 py-2">
                    <dt className="text-muted">Open source</dt>
                    <dd className="text-right font-medium text-accent">
                      {app.githubUrl ? (
                        <a
                          href={app.githubUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="hover:underline"
                        >
                          {typeof app.githubStars === "number"
                            ? `${app.githubStars.toLocaleString()} stars`
                            : "GitHub ↗"}
                        </a>
                      ) : typeof app.githubStars === "number" ? (
                        `${app.githubStars.toLocaleString()} stars`
                      ) : (
                        "Yes"
                      )}
                    </dd>
                  </div>
                )}
                {app.isOffline && (
                  <div className="flex items-center justify-between gap-3 py-2">
                    <dt className="text-muted">Works offline</dt>
                    <dd className="text-right font-medium text-emerald-500">Yes</dd>
                  </div>
                )}
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-muted">Developer</dt>
                  <dd className="min-w-0 truncate text-right font-medium text-ink">
                    {ownerProfile?.username ? (
                      <Link
                        href={`/u/${ownerProfile.username}`}
                        className="text-accent hover:underline"
                      >
                        {developerDisplayName}
                      </Link>
                    ) : (
                      developerDisplayName
                    )}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 py-2">
                  <dt className="text-muted">Listed</dt>
                  <dd className="text-right font-medium tabular-nums text-ink">{listedDate}</dd>
                </div>
                <div className="pt-2.5 pb-1">
                  <a
                    href={websiteHref}
                    target="_blank"
                    rel={appWebsiteRel(app)}
                    className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                  >
                    <span>{websiteDomain}</span>
                    <ArrowUpRight className="h-3.5 w-3.5" />
                  </a>
                </div>
              </dl>
              <div className="mt-4 flex items-center gap-2 border-t border-line pt-3.5 text-[12px] text-muted">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-500" />
                <span>Verified macOS &amp; hardware compatibility data.</span>
              </div>
            </div>
          </div>

          {/* Reusable Sponsors Card (active Featured apps + open slots) */}
          <div className="order-7">
            <SponsorsCard
              featuredApps={featuredApps}
              monthlyPrice={monthlyPrice}
            />
          </div>

          {(app.dealBadge || app.dealCode) && showClaimButton && (
            <div className="order-7">
              <ClaimButton appId={app.id} appSlug={app.slug} variant="card" />
            </div>
          )}
          {socialLinks.length > 0 && (
            <section aria-label="Social links" className="order-8 space-y-2.5 px-1">
              <p className="text-[12.5px] font-medium text-muted">Follow {app.name}</p>
              <div className="flex flex-wrap gap-2">
                {socialLinks.map((link) => (
                  <a
                    key={link.platform}
                    href={link.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="rounded-full bg-surface-2 px-3 py-1.5 text-[12.5px] font-medium text-ink transition hover:bg-surface-2/80 dark:bg-[#161618] dark:hover:bg-[#222226]"
                  >
                    {link.label} ↗
                  </a>
                ))}
              </div>
            </section>
          )}

          {/* Ask AI about this app */}
          <div className="order-8">
            <AskAiSection
              variant="card"
              title={`Ask AI about ${app.name}`}
              prompt={`Tell me about ${app.name} for Mac (${app.website}): ${app.tagline}. Summarize its key features, pricing (${pricingText(app)}), and alternatives.`}
              markdownHref={`https://pickmacapps.store/llms-full.txt`}
            />
          </div>

          {/* An alternative to (Sidebar Card) */}
          {relatedAlternatives.length > 0 && (
            <section
              aria-labelledby="alternatives-heading"
              className="order-6 rounded-[22px] border border-line bg-surface p-2"
            >
              <div className="rounded-[16px] border border-line bg-surface-2/70 p-4">
                <h2 id="alternatives-heading" className="text-[13.5px] font-semibold text-ink">
                  An alternative to
                </h2>
                <p className="mt-0.5 text-[11.5px] text-muted">
                  Apps people use {app.name} instead of.
                </p>
                <div className="mt-3 space-y-2">
                  {relatedAlternatives.map((alt) => (
                    <Link
                      key={alt.slug}
                      href={alt.href}
                      className="group flex items-center justify-between gap-2.5 rounded-xl border border-line bg-surface px-3 py-2 transition hover:border-line-2 hover:bg-surface-2"
                    >
                      <div className="flex min-w-0 items-center gap-2.5">
                        {alt.icon ? (
                          <OptimizedImage
                            src={alt.icon}
                            alt={alt.name}
                            width={30}
                            height={30}
                            className="h-7.5 w-7.5 shrink-0 rounded-lg object-cover ring-1 ring-line"
                          />
                        ) : (
                          <span className="flex h-7.5 w-7.5 shrink-0 items-center justify-center rounded-lg bg-surface-2 text-[12.5px] font-bold text-ink ring-1 ring-line">
                            {alt.name.charAt(0)}
                          </span>
                        )}
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold leading-tight text-ink">
                            {alt.name}
                          </p>
                          <p className="truncate text-[11px] text-muted">
                            {alt.tagline || "See alternatives"}
                          </p>
                        </div>
                      </div>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-ink" />
                    </Link>
                  ))}
                </div>
              </div>
            </section>
          )}

          {/* Categories */}
          <div className="order-8 space-y-2.5 px-1">
            <p className="text-[12.5px] font-medium text-muted">Categories</p>
            <div className="flex flex-wrap gap-2">
              {categoryPills.map((cat) => (
                <Link
                  key={cat.slug}
                  href={`/categories/${cat.slug}`}
                  className="inline-flex items-center gap-2 rounded-full bg-surface-2 px-3 py-1.5 text-[12.5px] font-medium text-ink transition hover:bg-surface-2/80 dark:bg-[#161618] dark:hover:bg-[#222226]"
                >
                  <CategoryIcon slug={cat.slug} size="sm" />
                  <span>{cat.name}</span>
                </Link>
              ))}
            </div>
          </div>
        </aside>
      </div>

      {/* 5. More in Category */}
      {moreInCategory.length > 0 && (
        <section aria-labelledby="more-heading" className="mt-16">
          <div className="flex items-center justify-between gap-4">
            <h2 id="more-heading" className="text-[21px] font-semibold tracking-[-0.02em] text-ink">
              More in {app.categoryName}
            </h2>
            <Link
              href={`/categories/${app.category}`}
              className="text-[13px] font-medium text-accent hover:underline"
            >
              See all
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {moreInCategory.map((item) => (
              <DirectoryAppCard key={item.slug} app={item} />
            ))}
          </div>
        </section>
      )}
    </>
  );
}

export default function AppDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-8 pb-16 sm:px-6 sm:pt-10 lg:px-8">
      <Suspense fallback={<div className="h-96 animate-pulse rounded-2xl bg-surface" />}>
        <AppDetailContent params={params} />
      </Suspense>
    </main>
  );
}
