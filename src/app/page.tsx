import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight, Compass } from "lucide-react";
import { getHomepageData, stripPickMacAppsSuffix } from "@/lib/catalog";
import { getLaunchPlanPrices } from "@/lib/dodo";
import { applyPromoDiscountCents, getDomainRating, getPromoOffer } from "@/lib/site-metrics";
import { HeroIcons } from "@/components/hero-icons";
import { FeaturedAppCard, FeaturedSpotCard } from "@/components/app-cards";
import { FeaturedCarousel } from "@/components/featured-carousel";
import { DirectorySection } from "@/components/directory-section";
import { HomeSidebar } from "@/components/home-sidebar";
import { CategoryIcon } from "@/components/category-icon";
import { SubmitMascotIcon } from "@/components/submit-mascot-icon";
import { LiveVisitorBadge } from "@/components/live-visitor-badge";
import { JsonLdScript, SITE_URL } from "@/lib/seo";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

export const revalidate = 3600;

function AppleLogo({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M17.05 12.536c-.03-3.02 2.463-4.47 2.575-4.54-1.404-2.052-3.59-2.333-4.365-2.365-1.858-.188-3.626 1.093-4.57 1.093-.944 0-2.4-1.067-3.945-1.037-2.03.03-3.9 1.18-4.945 3-2.108 3.653-.54 9.058 1.51 12.02 1.005 1.45 2.203 3.08 3.773 3.02 1.515-.06 2.09-.98 3.923-.98 1.83 0 2.352.98 3.955.95 1.635-.03 2.67-1.475 3.67-2.93 1.155-1.68 1.632-3.31 1.66-3.395-.036-.014-3.185-1.223-3.216-4.836zM14.02 3.61c.834-1.012 1.397-2.415 1.243-3.813-1.203.05-2.66.8-3.522 1.808-.775.895-1.454 2.325-1.27 3.696 1.34.104 2.71-.68 3.55-1.692z" />
    </svg>
  );
}

async function HomeContent() {
  const [data, domainRating, launchPrices, promoOffer] = await Promise.all([
    getHomepageData(),
    getDomainRating(),
    getLaunchPlanPrices().catch(() => []),
    getPromoOffer(),
  ]);

  const priceByPlan = new Map(launchPrices.map((p) => [p.plan, p.priceCents]));
  const formatPlanPrice = (plan: "week" | "month") => {
    const raw = priceByPlan.get(plan);
    if (typeof raw !== "number") return undefined;
    const discounted = applyPromoDiscountCents(raw, promoOffer);
    return `$${Math.round(discounted.finalCents / 100)}`;
  };
  const weeklyPrice = formatPlanPrice("week");
  const monthlyPrice = formatPlanPrice("month");

  return (
    <>
      <JsonLdScript
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebSite",
              name: "PickMacApps",
              url: SITE_URL,
              description:
                "Discover the best hand-picked Mac apps for macOS. Curated free, indie, and pay-once utilities tested for Apple Silicon—no bloat, no paid placements.",
            },
            {
              "@type": "Organization",
              name: "PickMacApps",
              url: SITE_URL,
              logo: `${SITE_URL}/icon-512.png`,
              founder: { "@type": "Person", name: "Firoj Alam" },
            },
          ],
        }}
      />
      <main className="mx-auto w-full max-w-[1140px] flex-1 px-5 sm:px-6 lg:px-8">
        {/* 1. HERO SECTION */}
        <section className="flex flex-col items-center pt-10 pb-10 text-center sm:pt-14 sm:pb-12">
          {/* Status / SEO Pill */}
          <div className="flex flex-wrap items-center justify-center gap-2">
            <Link
              href="/submit"
              data-ml-goal="signup_click"
              className="inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[12px] font-medium text-muted shadow-2xs transition hover:border-line-2 hover:text-ink"
            >
              <span className="rounded-full bg-accent/15 px-2 py-0.5 text-[10.5px] font-bold text-accent">
                DR {domainRating}
              </span>
              <span>Free backlink · {data.apps.length} apps listed</span>
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
            <LiveVisitorBadge className="hidden sm:inline-flex" />
          </div>

          {/* Display H1 */}
          <h1 className="mt-5 max-w-4xl text-[44px] font-bold leading-[1.02] tracking-[-0.045em] text-ink sm:text-[58px] lg:text-[66px]">
            Best Hand-Picked Mac Apps
            <br />
            <span className="inline-flex items-center align-middle text-muted">
              <AppleLogo className="mr-2 inline h-[0.82em] w-[0.82em] -translate-y-[0.06em]" />
            </span>
            <span className="text-muted">(Free &amp; Indie)</span>
          </h1>

          <p className="mx-auto mt-4 max-w-2xl text-[15.5px] leading-relaxed text-muted sm:text-[17px]">
            Find great native apps for your Mac, compare alternatives to the ones you know, and list your own for free.
          </p>

          {/* Overlapping 8-Icon Fan */}
          <div className="mt-6 flex max-w-full justify-center overflow-x-auto [scrollbar-width:none]">
            <HeroIcons apps={data.heroIcons} />
          </div>

          {/* Dual CTAs */}
          <div className="mt-7 flex w-full max-w-[260px] flex-col gap-2.5 sm:w-auto sm:max-w-none sm:flex-row sm:items-center sm:justify-center sm:gap-3">
            <a
              href="#latest"
              className="inline-flex items-center justify-center gap-2 rounded-full bg-accent px-5 py-2.5 text-[14px] font-semibold text-white shadow-sm transition hover:brightness-110"
            >
              <Compass className="h-4 w-4" />
              <span>Browse apps</span>
            </a>
            <Link
              href="/submit"
              data-ml-goal="signup_click"
              className="inline-flex items-center justify-center gap-2 rounded-full border border-line bg-surface px-5 py-2.5 text-[14px] font-semibold text-ink transition hover:border-line-2 hover:bg-surface-2"
            >
              <SubmitMascotIcon className="h-4 w-4 shrink-0" />
              <span>Submit your app</span>
            </Link>
          </div>
        </section>

        {/* 2. FEATURED GRID (Horizontal snap carousel on mobile, grid on sm+) */}
        <FeaturedCarousel>
          {data.featuredApps.map((app) => (
            <div key={app.slug} className="w-[86vw] max-w-[360px] shrink-0 snap-start sm:w-auto sm:max-w-none">
              <FeaturedAppCard app={app} />
            </div>
          ))}
          {data.featuredApps.length <= 1 && (
            <>
              <div className="w-[86vw] max-w-[360px] shrink-0 snap-start sm:w-auto sm:max-w-none">
                <FeaturedSpotCard
                  href="/launch?plan=week"
                  badgeLabel="Weekly Featured"
                  title="Feature for 7 days"
                  subtitle="Homepage top row, #1 in every list & gold badge."
                  priceText={weeklyPrice ? `${weeklyPrice}/wk` : undefined}
                />
              </div>
              <div className="w-[86vw] max-w-[360px] shrink-0 snap-start sm:w-auto sm:max-w-none">
                <FeaturedSpotCard
                  href="/launch?plan=month"
                  badgeLabel="Monthly Featured"
                  title="Feature for 30 days"
                  subtitle="Full-month homepage spotlight, #1 ranking & newsletter."
                  priceText={monthlyPrice ? `${monthlyPrice}/mo` : undefined}
                />
              </div>
            </>
          )}
          {data.featuredApps.length === 2 && (
            <div className="w-[86vw] max-w-[360px] shrink-0 snap-start sm:w-auto sm:max-w-none">
              <FeaturedSpotCard
                href="/pricing"
                badgeLabel="Your app here"
                title="Feature your app"
                subtitle={
                  weeklyPrice && monthlyPrice
                    ? `Weekly ${weeklyPrice} or Monthly ${monthlyPrice} — #1 in every list & gold badge.`
                    : "First here, in every list and in the weekly newsletter."
                }
                priceText={weeklyPrice ? `From ${weeklyPrice}` : undefined}
              />
            </div>
          )}
        </FeaturedCarousel>

        {/* 3. TWO-COLUMN DIRECTORY SPLIT + RIGHT COMPLEMENTARY SIDEBAR */}
        <section className="py-8">
          <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
            <DirectorySection
              apps={data.apps.filter((app) => !app.featured && !app.editorChoice).slice(0, 50)}
              categories={data.categories}
              totalAppCount={data.apps.length}
            />
            <HomeSidebar
              dealsApps={data.dealsApps}
              totalDealsCount={data.totalDealsCount}
              openSourceApps={data.openSourceApps}
              offlineApps={data.offlineApps}
            />
          </div>
        </section>

        {/* 4. BROWSE BY CATEGORY (4-COLUMN GRID) */}
        <section id="categories" aria-labelledby="categories-heading" className="py-10">
          <div className="flex items-center justify-between gap-4">
            <h2 id="categories-heading" className="text-[22px] font-bold tracking-tight text-ink">
              Browse by category
            </h2>
            <Link
              href="/categories"
              className="text-[13px] font-medium text-muted hover:text-ink"
            >
              See all
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {data.categories
              .filter((cat) => cat.count > 0)
              .map((cat) => (
              <Link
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
              </Link>
            ))}
          </div>
        </section>

        {/* 5. FROM THE BLOG (3-COLUMN EDITORIAL GRID) */}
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
            <Link
              href="/blog"
              className="text-[13px] font-medium text-muted hover:text-ink"
            >
              See all
            </Link>
          </div>

          <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-3">
            {data.posts.map((post) => (
              <Link
                key={post.slug}
                href={`/blog/${post.slug}`}
                className="group flex flex-col overflow-hidden rounded-2xl border border-line bg-surface transition hover:-translate-y-0.5 hover:border-line-2 hover:shadow-lg"
              >
                <div className="aspect-16/9 w-full overflow-hidden border-b border-line bg-gradient-to-br from-accent/15 via-surface-2 to-indigo-500/15 p-5 flex items-center justify-center">
                  <span className="text-center text-[15px] font-bold tracking-tight text-ink/75 line-clamp-2 max-w-[22ch]">
                    {stripPickMacAppsSuffix(post.title)}
                  </span>
                </div>
                <div className="flex flex-1 flex-col justify-between p-5">
                  <div>
                    <div className="inline-flex items-center gap-1.5 text-[11.5px] font-semibold text-accent">
                      <span className="h-2 w-2 rounded-full bg-accent" />
                      <span>{post.tags[0] || "Guides"}</span>
                    </div>
                    <h3 className="mt-2 text-[15.5px] font-bold leading-snug tracking-tight text-ink group-hover:text-accent">
                      {stripPickMacAppsSuffix(post.title)}
                    </h3>
                    <p className="mt-2 line-clamp-3 text-[13px] leading-relaxed text-muted">
                      {post.excerpt}
                    </p>
                  </div>
                  <p className="mt-4 text-[11.5px] font-medium text-faint">
                    {post.dateLabel} · {post.minutes} min read
                  </p>
                </div>
              </Link>
            ))}
          </div>
        </section>
      </main>
    </>
  );
}

export default function HomePage() {
  return <HomeContent />;
}
