import type { Metadata } from "next";
import { mapCatalogPosts } from "@/lib/catalog";
import { BlogListClient } from "@/components/blog-list-client";

export const metadata: Metadata = {
  title: "The PickMacApps Blog: Mac Apps, Guides and Reviews",
  description:
    "Getting more from your Mac, the apps worth having, honest reviews, and how to build and market a Mac app.",
  alternates: { canonical: "/blog" },
  openGraph: {
    title: "The PickMacApps Blog: Mac Apps, Guides and Reviews",
    description:
      "Getting more from your Mac, the apps worth having, honest reviews, and how to build and market a Mac app.",
    url: "/blog",
    images: [{ url: "/api/og?type=blog", width: 1200, height: 630, alt: "The PickMacApps Blog" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "The PickMacApps Blog: Mac Apps, Guides and Reviews",
    description:
      "Getting more from your Mac, the apps worth having, honest reviews, and how to build and market a Mac app.",
    images: ["/api/og?type=blog"],
  },
};

export default function BlogPage() {
  const posts = mapCatalogPosts();

  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-5 pt-10 pb-16 sm:px-6 sm:pt-14 lg:px-8">
      <h1 className="text-[34px] font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-[42px]">
        Blog
      </h1>
      <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
        Getting more from your Mac, the apps worth having, honest reviews, and how to build and
        market a Mac app.
      </p>

      <BlogListClient posts={posts} />
    </main>
  );
}
