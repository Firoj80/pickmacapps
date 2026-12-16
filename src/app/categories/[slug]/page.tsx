import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft } from "lucide-react";
import { getAppsInCategory, getHomepageData } from "@/lib/catalog";
import { CATEGORY_MAP } from "@/lib/categories-data";
import { CategoryIcon } from "@/components/category-icon";
import { DirectoryAppCard } from "@/components/app-cards";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo";

export async function generateStaticParams() {
  const data = await getHomepageData();
  return data.categories
    .filter((cat) => cat.count > 0)
    .map((cat) => ({ slug: cat.slug }));
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const catDef = CATEGORY_MAP.get(slug);
  if (!catDef) {
    return { title: "Category", robots: { index: false, follow: false } };
  }
  const appsInCategory = await getAppsInCategory(slug);
  const isEmpty = appsInCategory.length === 0;
  const ogImage = `/api/og?type=categories&slug=${encodeURIComponent(slug)}`;
  return {
    title: catDef.name,
    description: catDef.description,
    alternates: { canonical: `/categories/${slug}` },
    openGraph: {
      title: `${catDef.name} Mac Apps | PickMacApps`,
      description: catDef.description,
      url: `/categories/${slug}`,
      images: [{ url: ogImage, width: 1200, height: 630, alt: `${catDef.name} Mac Apps` }],
    },
    twitter: {
      card: "summary_large_image",
      title: `${catDef.name} Mac Apps | PickMacApps`,
      description: catDef.description,
      images: [ogImage],
    },
    robots: isEmpty
      ? { index: false, follow: true }
      : { index: true, follow: true },
  };
}

async function CategoryContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const catDef = CATEGORY_MAP.get(slug);
  if (!catDef) {
    notFound();
  }

  const appsInCategory = await getAppsInCategory(slug);

  return (
    <>
      <JsonLdScript
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Categories", path: "/categories" },
          { name: catDef.name, path: `/categories/${catDef.slug}` },
        ])}
      />
      <Link
        href="/categories"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>All categories</span>
      </Link>

      <div className="mt-5 flex items-start gap-4">
        <CategoryIcon slug={catDef.slug} />
        <div>
          <h1 className="text-[32px] font-extrabold tracking-[-0.03em] text-ink sm:text-[40px]">
            {catDef.name}
          </h1>
          <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-muted">
            {catDef.description}
          </p>
          <p className="mt-2 text-[12.5px] font-medium text-faint">
            {appsInCategory.length} {appsInCategory.length === 1 ? "app" : "apps"} listed
          </p>
        </div>
      </div>

      {appsInCategory.length > 0 ? (
        <div className="mt-9 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {appsInCategory.map((app) => (
            <DirectoryAppCard key={app.slug} app={app} />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
          <p className="text-[15px] font-semibold text-ink">
            No {catDef.name} apps listed yet
          </p>
          <p className="mt-1 text-[13px] text-muted">
            Be the first to submit a Mac app in {catDef.name}.
          </p>
          <a
            href="https://pickmacapps.store/submit"
            className="mt-4 inline-flex items-center rounded-full bg-accent px-4 py-2 text-[13px] font-semibold text-white hover:brightness-110"
          >
            Submit an app
          </a>
        </div>
      )}
    </>
  );
}

export default function CategoryDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-10 pb-16 sm:px-6 sm:pt-14 lg:px-8">
      <Suspense fallback={<div className="h-40 animate-pulse rounded-2xl bg-surface" />}>
        <CategoryContent params={params} />
      </Suspense>
    </main>
  );
}
