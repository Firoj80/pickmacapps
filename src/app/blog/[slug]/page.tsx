import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Zap } from "lucide-react";
import { getHomepageData, mapCatalogPosts, stripPickMacAppsSuffix } from "@/lib/catalog";
import { getLaunchPlanPrices } from "@/lib/dodo";
import { applyPromoDiscountCents, getPromoOffer } from "@/lib/site-metrics";
import { AskAiSection } from "@/components/ask-ai";
import { SponsorsCard } from "@/components/sponsors-card";
import { BlogCategoryDot, BlogCover } from "@/components/blog-cover";
import { breadcrumbJsonLd, JsonLdScript, SITE_URL } from "@/lib/seo";

export function generateStaticParams() {
  return mapCatalogPosts().map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = mapCatalogPosts().find((p) => p.slug === slug);
  if (!post) {
    return { title: "Blog" };
  }
  const title = stripPickMacAppsSuffix(post.h1 || post.title);
  const ogImage = `/api/og?type=blog&slug=${encodeURIComponent(slug)}`;
  return {
    title,
    description: post.excerpt,
    alternates: { canonical: `/blog/${slug}` },
    openGraph: {
      type: "article",
      title: `${title} | PickMacApps`,
      description: post.excerpt,
      url: `/blog/${slug}`,
      images: [{ url: ogImage, width: 1200, height: 630, alt: title }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${title} | PickMacApps`,
      description: post.excerpt,
      images: [ogImage],
    },
  };
}

export default async function BlogDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const allPosts = mapCatalogPosts();
  const post = allPosts.find((p) => p.slug === slug);

  if (!post) {
    notFound();
  }

  const category = post.category || "Guides";
  const displayTitle = stripPickMacAppsSuffix(post.h1 || post.title);
  const publishedDate =
    post.date && !Number.isNaN(Date.parse(post.date)) ? post.date : "2026-01-01";
  const imageUrl = post.coverImage
    ? post.coverImage.startsWith("http")
      ? post.coverImage
      : `${SITE_URL}${post.coverImage.startsWith("/") ? "" : "/"}${post.coverImage}`
    : `${SITE_URL}/og-v3.jpg`;
  const blogPostingLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: displayTitle,
    description: post.excerpt,
    image: imageUrl,
    datePublished: publishedDate,
    dateModified: publishedDate,
    author: { "@type": "Person", name: "Firoj Alam" },
    publisher: {
      "@type": "Organization",
      name: "PickMacApps",
      logo: { "@type": "ImageObject", url: `${SITE_URL}/icon-512.png` },
    },
    mainEntityOfPage: { "@type": "WebPage", "@id": `${SITE_URL}/blog/${post.slug}` },
  };
  const related = allPosts
    .filter((p) => p.slug !== post.slug && (p.category || "Guides") === category)
    .slice(0, 3);
  const fallbackRelated =
    related.length > 0
      ? related
      : allPosts.filter((p) => p.slug !== post.slug).slice(0, 3);

  const [{ featuredApps }, launchPrices, promoOffer] = await Promise.all([
    getHomepageData().catch(() => ({ featuredApps: [] })),
    getLaunchPlanPrices().catch(() => []),
    getPromoOffer(),
  ]);
  const monthRaw = launchPrices.find((p) => p.plan === "month")?.priceCents;
  const monthlyPrice =
    typeof monthRaw === "number"
      ? `$${Math.round(applyPromoDiscountCents(monthRaw, promoOffer).finalCents / 100)}`
      : undefined;

  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-10 pb-16 sm:px-6 sm:pt-14 lg:px-8">
      <JsonLdScript data={blogPostingLd} />
      <JsonLdScript
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Blog", path: "/blog" },
          { name: displayTitle, path: `/blog/${post.slug}` },
        ])}
      />
      {/* Header Block */}
      <div className="max-w-3xl">
        <Link
          href="/blog"
          className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition hover:text-ink"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Blog</span>
        </Link>

        <div className="mt-5 inline-flex items-center gap-2 text-[13px] font-medium text-muted">
          <BlogCategoryDot category={category} />
          <span>{category}</span>
        </div>

        <h1 className="mt-2.5 text-[32px] font-bold leading-[1.12] tracking-[-0.03em] text-ink sm:text-[40px]">
          {displayTitle}
        </h1>

        <p className="mt-4 text-[17px] leading-relaxed text-muted">{post.excerpt}</p>

        {/* Author + Metadata Row */}
        <div className="mt-5 flex items-center gap-3 text-[13px] text-muted">
          <span className="flex h-7 w-7 items-center justify-center rounded-full border border-line bg-surface text-[12px] font-bold text-ink">
            F
          </span>
          <span className="font-medium text-ink">Firoj</span>
          <span className="text-faint">·</span>
          <span>
            {post.dateLabel} · {post.minutes} min read
          </span>
        </div>

        <div className="mt-5">
          <AskAiSection
            variant="inline"
            prompt={`Summarize and explain this PickMacApps article: "${displayTitle}" (https://pickmacapps.store/blog/${post.slug}).`}
            markdownHref={`https://pickmacapps.store/blog/${post.slug}`}
          />
        </div>

        <div className="mt-7">
          <BlogCover
            title={displayTitle}
            category={category}
            coverImage={post.coverImage}
            tags={post.tags}
            priority
          />
        </div>
      </div>

      {/* Body + Sticky Sidebar (TOC + Sponsors) */}
      <div className="mt-10 grid grid-cols-1 gap-10 lg:grid-cols-[minmax(0,1fr)_300px]">
        <article className="min-w-0 max-w-3xl">
          {/* Quick Answer Callout */}
          <div className="rounded-2xl border border-line bg-surface p-6">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-accent/15 px-3 py-1 text-[12px] font-semibold text-accent">
              <Zap className="h-3.5 w-3.5" />
              Quick answer
            </span>
            <p className="mt-3 text-[15px] leading-relaxed text-body">{post.excerpt}</p>
          </div>

          {post.html ? (
            <div
              className="prose-blog"
              dangerouslySetInnerHTML={{ __html: post.html }}
            />
          ) : (
            <p className="mt-6 text-[16px] leading-relaxed text-body">{post.excerpt}</p>
          )}

          {/* Tags */}
          {post.tags.length > 0 && (
            <div className="mt-10 flex flex-wrap items-center gap-2 border-t border-line pt-6">
              {post.tags.map((tag) => (
                <span
                  key={tag}
                  className="rounded-full border border-line bg-surface px-3 py-1 text-[12px] font-medium text-muted"
                >
                  {tag}
                </span>
              ))}
            </div>
          )}

          {/* Author Bio Card */}
          <div className="mt-8 flex flex-col justify-between gap-4 rounded-2xl border border-line bg-surface p-5 sm:flex-row sm:items-center">
            <div className="flex items-center gap-3.5">
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-line bg-surface-2 text-[15px] font-bold text-ink">
                F
              </span>
              <div>
                <p className="text-[12px] text-muted">Written by</p>
                <p className="text-[15px] font-semibold text-ink">Firoj</p>
                <p className="mt-0.5 text-[13px] text-muted">
                  Curating indie, native, and privacy-first Mac apps at PickMacApps.
                </p>
              </div>
            </div>
            <a
              href="https://x.com/hiii_firoj"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex shrink-0 items-center rounded-full border border-line bg-canvas px-4 py-1.5 text-[12.5px] font-medium text-ink transition hover:border-line-2"
            >
              @hiii_firoj
            </a>
          </div>
        </article>

        {/* Sticky Right Sidebar (TOC + Sponsors) */}
        <aside className="lg:block">
          <div className="space-y-8 lg:sticky lg:top-24">
            {post.toc && post.toc.length > 0 && (
              <div className="hidden lg:block">
                <p className="text-[11px] font-semibold tracking-wider text-faint uppercase">
                  In this post
                </p>
                <nav aria-label="Table of contents" className="mt-3 space-y-2 border-l border-line pl-3.5">
                  {post.toc.map((item) => (
                    <a
                      key={item.id}
                      href={`#${item.id}`}
                      className="block text-[13px] leading-snug text-muted transition hover:text-ink"
                    >
                      {item.label}
                    </a>
                  ))}
                </nav>
              </div>
            )}

            <SponsorsCard featuredApps={featuredApps} monthlyPrice={monthlyPrice} />
          </div>
        </aside>
      </div>

      {/* More in Category */}
      {fallbackRelated.length > 0 && (
        <section className="mt-16 border-t border-line pt-10">
          <h2 className="text-[20px] font-bold tracking-tight text-ink">
            More in {category}
          </h2>
          <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
            {fallbackRelated.map((rel) => (
              <Link key={rel.slug} href={`/blog/${rel.slug}`} className="group block">
                <BlogCover
                  title={rel.h1 || rel.title}
                  category={rel.category}
                  coverImage={rel.coverImage}
                  tags={rel.tags}
                />
                <div className="mt-3.5 inline-flex items-center gap-2 text-[12.5px] font-medium text-muted">
                  <BlogCategoryDot category={rel.category} />
                  <span>{rel.category || "Guides"}</span>
                </div>
                <h3 className="mt-1.5 text-[17px] font-semibold leading-snug text-ink transition group-hover:text-accent">
                  {rel.h1 || rel.title}
                </h3>
                <p className="mt-1.5 line-clamp-2 text-[13.5px] leading-relaxed text-muted">
                  {rel.excerpt}
                </p>
                <p className="mt-2.5 text-[12px] text-faint">
                  {rel.dateLabel} · {rel.minutes} min read
                </p>
              </Link>
            ))}
          </div>
        </section>
      )}
    </main>
  );
}
