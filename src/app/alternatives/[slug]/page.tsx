import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ArrowUpRight } from "lucide-react";
import { buildAlternativeTargets, getHomepageData } from "@/lib/catalog";
import { AskAiSection } from "@/components/ask-ai";
import { AlternativesFilterGrid } from "@/components/alternatives-filter-grid";
import { OptimizedImage } from "@/components/optimized-image";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const data = await getHomepageData();
  const target = buildAlternativeTargets(data.apps).find((t) => t.slug === slug);
  if (!target) {
    return { title: "Alternatives" };
  }
  const ogImage = `/api/og?type=alternatives&slug=${encodeURIComponent(slug)}`;
  return {
    title: `${target.name} alternatives for Mac`,
    description: `${target.count} hand-picked Mac apps listed as alternatives to ${target.name} in ${target.categoryName}.`,
    alternates: { canonical: `/alternatives/${slug}` },
    openGraph: {
      title: `${target.name} alternatives for Mac | PickMacApps`,
      description: `${target.count} hand-picked Mac apps listed as alternatives to ${target.name} in ${target.categoryName}.`,
      url: `/alternatives/${slug}`,
      images: [{ url: ogImage, width: 1200, height: 630, alt: `${target.name} alternatives for Mac` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${target.name} alternatives for Mac | PickMacApps`,
      description: `${target.count} hand-picked Mac apps listed as alternatives to ${target.name} in ${target.categoryName}.`,
      images: [ogImage],
    },
    robots:
      target.count > 0
        ? { index: true, follow: true }
        : { index: false, follow: true },
  };
}

async function AlternativeDetailContent({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const data = await getHomepageData();
  const target = buildAlternativeTargets(data.apps).find((t) => t.slug === slug);

  if (!target) {
    notFound();
  }

  return (
    <>
      <JsonLdScript
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Alternatives", path: "/alternatives" },
          {
            name: `${target.name} alternatives`,
            path: `/alternatives/${target.slug}`,
          },
        ])}
      />
      <Link
        href="/alternatives"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>Alternatives</span>
      </Link>

      <div className="mt-5 flex flex-col justify-between gap-5 sm:flex-row sm:items-start">
        <div className="flex items-start gap-4">
          {target.icon ? (
            <OptimizedImage
              src={target.icon}
              alt={target.name}
              width={56}
              height={56}
              className="h-14 w-14 shrink-0 rounded-2xl border border-line bg-surface object-cover"
            />
          ) : (
            <span className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface text-[20px] font-bold text-ink">
              {target.name.slice(0, 1).toUpperCase()}
            </span>
          )}

          <div>
            <h1 className="text-[28px] font-bold tracking-[-0.03em] text-ink sm:text-[34px]">
              {target.name} alternatives
            </h1>
            <p className="mt-1 text-[13px] font-medium text-muted">
              {target.categoryName} · {target.count}{" "}
              {target.count === 1 ? "alternative" : "alternatives"} for Mac
            </p>

            <p className="mt-4 max-w-2xl text-[15px] font-medium leading-relaxed text-ink">
              {target.tagline ||
                `${target.name} is a widely used ${target.categoryName.toLowerCase()} app for macOS.`}
            </p>
            <p className="mt-2 max-w-2xl text-[14.5px] leading-relaxed text-muted">
              People look for {target.name} alternatives when they want a different pricing model,
              lighter native performance, open-source code, or offline-first privacy. Below are{" "}
              {target.count} Mac apps listed as alternatives.
            </p>

            <div className="mt-4">
              <AskAiSection
                variant="inline"
                prompt={`Compare the best ${target.name} alternatives for Mac listed on PickMacApps (https://pickmacapps.store/alternatives/${target.slug}).`}
                markdownHref={`https://pickmacapps.store/alternatives/${target.slug}`}
              />
            </div>
          </div>
        </div>

        {target.website && (
          <a
            href={target.website}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full border border-line bg-surface px-4 py-2 text-[13px] font-medium text-ink transition hover:border-line-2 hover:bg-surface-2"
          >
            <span>Website</span>
            <ArrowUpRight className="h-3.5 w-3.5 text-muted" />
          </a>
        )}
      </div>

      <AlternativesFilterGrid apps={target.apps} />
    </>
  );
}

export default function AlternativeDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-10 pb-16 sm:px-6 sm:pt-14 lg:px-8">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-surface" />}>
        <AlternativeDetailContent params={params} />
      </Suspense>
    </main>
  );
}
