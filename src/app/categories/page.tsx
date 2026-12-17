import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { getHomepageData } from "@/lib/catalog";
import { CategoryIcon } from "@/components/category-icon";
import { AskAiSection } from "@/components/ask-ai";

export const metadata: Metadata = {
  title: "Categories",
  description: "Browse Mac app categories on PickMacApps, from productivity and developer tools to menu-bar utilities.",
  alternates: { canonical: "/categories" },
  openGraph: {
    title: "Categories | PickMacApps",
    description: "Browse Mac app categories on PickMacApps, from productivity and developer tools to menu-bar utilities.",
    url: "/categories",
    images: [{ url: "/api/og?type=categories", width: 1200, height: 630, alt: "PickMacApps Categories" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Categories | PickMacApps",
    description: "Browse Mac app categories on PickMacApps, from productivity and developer tools to menu-bar utilities.",
    images: ["/api/og?type=categories"],
  },
};

export const revalidate = 3600;

async function CategoriesContent() {
  const data = await getHomepageData();
  const populatedCategories = data.categories.filter((cat) => cat.count > 0);

  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-10 pb-16 sm:px-6 sm:pt-14 lg:px-8">
      {/* Header */}
      <div className="max-w-2xl">
        <h1 className="text-[34px] font-bold tracking-[-0.03em] text-ink sm:text-[40px]">
          Categories
        </h1>
        <p className="mt-2.5 text-[15.5px] leading-relaxed text-muted">
          {data.apps.length} Mac apps in {populatedCategories.length} categories. Only populated categories are shown — new ones appear here as soon as their first app is listed.
        </p>

        {/* Reusable Inline ASK AI / Markdown Strip */}
        <div className="mt-5">
          <AskAiSection
            variant="inline"
            prompt="Summarize the Mac app categories available on https://pickmacapps.store/categories and suggest the best categories for productivity, developer tools, and utilities."
            markdownHref="https://pickmacapps.store/llms.txt"
          />
        </div>
      </div>

      {/* 3-Column Flat Grid of Populated Categories */}
      <div className="mt-9 grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-3">
        {populatedCategories.map((cat) => (
          <Link
            key={cat.slug}
            href={`/categories/${cat.slug}`}
            className="group flex items-start gap-3.5 rounded-2xl bg-surface-2/75 p-5 transition-all duration-150 hover:bg-surface-2 dark:bg-[#161616] dark:hover:bg-[#1d1d21]"
          >
            <CategoryIcon slug={cat.slug} />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-1">
                <h2 className="truncate text-[15px] font-semibold tracking-tight text-ink group-hover:text-accent">
                  {cat.name}
                </h2>
                <ChevronRight className="h-4 w-4 shrink-0 text-muted transition-transform group-hover:translate-x-0.5 group-hover:text-accent" />
              </div>
              <p className="mt-1.5 line-clamp-2 text-[13px] leading-relaxed text-muted">
                {cat.description}
              </p>
              <p className="mt-3 text-[12px] font-medium text-faint">
                {cat.count} {cat.count === 1 ? "app" : "apps"}
              </p>
            </div>
          </Link>
        ))}
      </div>
    </main>
  );
}

export default function CategoriesPage() {
  return <CategoriesContent />;
}
