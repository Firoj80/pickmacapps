import Link from "next/link";
import { ChevronRight, Compass, Plus, Tag } from "lucide-react";
import { getHomepageData } from "@/lib/catalog";
import { HeroIcons } from "@/components/hero-icons";
import { FeaturedAppCard } from "@/components/app-cards";
import { DirectorySection } from "@/components/directory-section";
import { HomeSidebar } from "@/components/home-sidebar";
import { CategoryIcon } from "@/components/category-icon";
import { SubmitMascotIcon } from "@/components/submit-mascot-icon";

function AppleLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.05 12.536c-.03-3.02 2.463-4.47 2.575-4.54-1.404-2.052-3.59-2.333-4.365-2.365-1.858-.188-3.626 1.093-4.57 1.093-.944 0-2.4-1.067-3.945-1.037-2.03.03-3.9 1.18-4.945 3-2.108 3.653-.54 9.058 1.51 12.02 1.005 1.45 2.203 3.08 3.773 3.02 1.515-.06 2.09-.98 3.923-.98 1.83 0 2.352.98 3.955.95 1.635-.03 2.67-1.475 3.67-2.93 1.155-1.68 1.632-3.31 1.66-3.395-.036-.014-3.185-1.223-3.216-4.836zM14.02 3.61c.834-1.012 1.397-2.415 1.243-3.813-1.203.05-2.66.8-3.522 1.808-.775.895-1.454 2.325-1.27 3.696 1.34.104 2.71-.68 3.55-1.692z" />
    </svg>
  );
}

export default async function HomePage() {
  const data = await getHomepageData();

  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 sm:px-6 lg:px-8">
        {/* 1. HERO SECTION */}
        <section className="flex flex-col items-center pt-10 pb-10 text-center sm:pt-14 sm:pb-12">
          {/* Status / SEO Pill */}
          <Link
            href="/submit"
            className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[12px] font-medium text-muted shadow-2xs transition hover:border-line-2 hover:text-ink"
          >
            <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10.5px] font-bold text-accent">
              DR 17
            </span>
            <span>Free backlink · {data.apps.length} apps listed</span>
            <ChevronRight className="h-3.5 w-3.5" />
          </Link>

          {/* Display H1 */}
          <h1 className="mt-5 max-w-4xl text-[38px] font-extrabold leading-[1.06] tracking-[-0.035em] text-ink sm:text-[54px] lg:text-[62px]">
            Discover the best
            <br />
            <span className="inline-flex items-center align-middle text-muted">
              <AppleLogo className="mr-2 inline h-[0.82em] w-[0.82em] -translate-y-[0.06em]" />
            </span>
            <span className="text-muted">Mac apps.</span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-[15.5px] leading-relaxed text-muted sm:text-[17px]">
            Find great native apps for your Mac, compare alternatives to the ones you know, and list your own for free.
          </p>

          {/* Overlapping 8-Icon Fan */}
          <div className="mt-6 hidden sm:flex sm:justify-center">
            <HeroIcons apps={data.heroIcons} />
          </div>

          {/* Dual CTAs */}
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <a
              href="#latest"
              className="inline-flex items-center gap-2 rounded-full bg-accent px-5 py-2.5 text-[13.5px] font-semibold text-white shadow-sm transition hover:brightness-110"
            >
              <Compass className="h-4 w-4" />
              <span>Browse apps</span>
            </a>
            <Link
              href="/submit"
              className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-5 py-2.5 text-[13.5px] font-semibold text-ink transition hover:border-line-2 hover:bg-surface-2"
            >
              <SubmitMascotIcon className="h-4 w-4 shrink-0" />
              <span>Submit your app</span>
            </Link>
          </div>
        </section>

        {/* 2. FEATURED 3x3 GRID */}
        <section id="featured" aria-labelledby="featured-heading" className="py-8">
          <div className="flex items-center justify-between gap-4">
            <h2 id="featured-heading" className="text-[22px] font-bold tracking-tight text-ink">
              Featured
            </h2>
            <a
              href="https://pickmacapps.store/sponsor"
              className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3.5 py-1.5 text-[12.5px] font-semibold text-ink transition hover:border-line-2 hover:bg-surface-2"
            >
              <span className="h-2 w-2 rounded-full bg-amber-400" />
              <span>Add yours</span>
            </a>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {data.featuredApps.slice(0, 9).map((app) => (
              <FeaturedAppCard key={app.slug} app={app} />
            ))}
          </div>
        </section>

        {/* 3. SEASONAL DEALS BANNER */}
        <section id="deals" aria-labelledby="deals-heading" className="py-8">
          <div className="overflow-hidden rounded-3xl border border-white/10 bg-[#09090b] text-white shadow-sm">
            {/* Top Header Row */}
            <div className="flex flex-col justify-between gap-6 p-6 sm:p-7 lg:flex-row lg:items-center">
              <div className="flex items-start gap-4">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-white/10 bg-[#161618] text-white">
                  <Tag className="h-5 w-5" />
                </span>
                <div>
                  <h2
                    id="deals-heading"
                    className="text-[22px] font-bold leading-tight tracking-tight text-white sm:text-[26px]"
                  >
                    {data.dealCampaign.title}
                  </h2>
                  <p className="mt-1 text-[13.5px] font-medium text-zinc-400">
                    {data.dealCampaign.windowLabel} · {data.dealsApps.length}{" "}
                    {data.dealsApps.length === 1 ? "deal" : "deals"}
                  </p>
                  <p className="mt-2.5 max-w-xl text-[13px] leading-relaxed text-zinc-400">
                    Make a Mac app? Add your deal for free. It shows on the deals page, on your app&apos;s page and in the newsletter.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a
                  href="https://pickmacapps.store/sponsor"
                  className="inline-flex items-center gap-1.5 rounded-full bg-white px-4 py-2 text-[13px] font-semibold text-zinc-950 transition hover:bg-zinc-200"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add your deal</span>
                </a>
                <Link
                  href="/deals"
                  className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-4 py-2 text-[13px] font-semibold text-white transition hover:bg-white/10"
                >
                  <span>See the deals</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </div>

            {/* Bottom 3-Column Flush Divided Grid */}
            <div className="grid grid-cols-1 border-t border-white/10 sm:grid-cols-3">
              {data.dealsApps.map((app, idx) => (
                <Link
                  key={app.slug}
                  href={`/apps/${app.slug}`}
                  className={`group flex items-center gap-3.5 px-6 py-4 transition hover:bg-white/[0.04] ${
                    idx % 3 !== 2 ? "sm:border-r sm:border-white/10" : ""
                  } ${idx < 3 ? "border-b border-white/10" : "border-b border-white/10 sm:border-b-0"}`}
                >
                  <img
                    src={app.icon}
                    alt={app.name}
                    loading="lazy"
                    className="h-9 w-9 shrink-0 rounded-[9px] border border-white/10 bg-[#161618] object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[13.5px] font-semibold text-white group-hover:text-accent">
                      {app.name}
                    </p>
                    <p className="truncate text-[12px] text-zinc-400">
                      {app.dealBadge}
                      {app.priceLabel ? ` (${app.priceLabel})` : ""}
                    </p>
                  </div>
                </Link>
              ))}
              {data.dealsApps.length === 5 && (
                <div aria-hidden="true" className="hidden sm:block" />
              )}
            </div>
          </div>
        </section>

        {/* 4. TWO-COLUMN DIRECTORY SPLIT + RIGHT COMPLEMENTARY SIDEBAR */}
        <section className="py-8">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
            <DirectorySection apps={data.apps} categories={data.categories} />
            <HomeSidebar
              openSourceApps={data.openSourceApps}
              offlineApps={data.offlineApps}
              alternatives={data.alternatives}
            />
          </div>
        </section>

        {/* 5. BROWSE BY CATEGORY (4-COLUMN GRID) */}
        <section id="categories" aria-labelledby="categories-heading" className="py-10">
          <div className="flex items-center justify-between gap-4">
            <h2 id="categories-heading" className="text-[22px] font-bold tracking-tight text-ink">
              Browse by category
            </h2>
            <a
              href="/categories"
              className="text-[13px] font-medium text-muted hover:text-ink"
            >
              See all
            </a>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {data.categories.map((cat) => (
              <a
                key={cat.slug}
                href={`/categories/${cat.slug}`}
                className="flex items-center justify-between rounded-2xl border border-line bg-surface px-4 py-3.5 transition hover:border-line-2 hover:bg-surface-2/60"
              >
                <span className="flex items-center gap-3 min-w-0">
                  <CategoryIcon slug={cat.slug} />
                  <span className="truncate text-[13.5px] font-semibold text-ink">
                    {cat.name}
                  </span>
                </span>
                <span className="ml-2 shrink-0 text-[12px] font-medium text-muted">
                  {cat.count}
                </span>
              </a>
            ))}
          </div>
        </section>

        {/* 6. FROM THE BLOG (3-COLUMN EDITORIAL GRID) */}
        <section id="blog" aria-labelledby="blog-heading" className="py-10">
          <div className="flex items-end justify-between gap-4">
            <div>
              <h2 id="blog-heading" className="text-[22px] font-bold tracking-tight text-ink">
                From the blog
              </h2>
              <p className="mt-0.5 text-[13.5px] text-muted">
                Roundups, reviews, and guides for Mac apps.
              </p>
            </div>
            <a
              href="https://pickmacapps.store/blog"
              className="text-[13px] font-medium text-muted hover:text-ink"
            >
              See all
            </a>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {data.posts.map((post) => (
              <a
                key={post.slug}
                href={`https://pickmacapps.store/blog/${post.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition hover:-translate-y-0.5 hover:border-line-2 hover:shadow-lg"
              >
                <div className="aspect-16/9 w-full overflow-hidden border-b border-line bg-gradient-to-br from-accent/15 via-surface-2 to-indigo-500/15 p-5 flex items-center justify-center">
                  <span className="text-center text-[15px] font-bold tracking-tight text-ink/75 line-clamp-2 max-w-[22ch]">
                    {post.title}
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-accent">
                      <span className="h-2 w-2 rounded-full bg-accent" />
                      <span>{post.tags[0] || "Guides"}</span>
                    </div>
                    <h3 className="mt-2 text-[15.5px] font-bold leading-snug tracking-tight text-ink group-hover:text-accent">
                      {post.title}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-muted">
                      {post.excerpt}
                    </p>
                  </div>
                  <p className="mt-4 text-[11.5px] font-medium text-faint">
                    {post.dateLabel} · {post.minutes} min read
                  </p>
                </div>
              </a>
            ))}
          </div>
        </section>
      </main>
  );
}
