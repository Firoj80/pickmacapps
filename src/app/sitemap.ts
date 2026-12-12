import type { MetadataRoute } from "next";
import { buildAlternativeTargets, getHomepageData, mapCatalogPosts } from "@/lib/catalog";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://pickmacapps.store").replace(/\/+$/, "");

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const data = await getHomepageData();
  const posts = mapCatalogPosts();
  const staticPaths = [
    "/",
    "/apps",
    "/categories",
    "/alternatives",
    "/blog",
    "/pricing",
    "/badge",
    "/submit",
    "/about",
    "/how-we-pick",
    "/compare",
    "/prompts",
  ];

  return [
    ...staticPaths.map((path) => ({ url: `${SITE_URL}${path}` })),
    ...data.apps.map((app) => ({ url: `${SITE_URL}/apps/${encodeURIComponent(app.slug)}` })),
    ...data.categories
      .filter((category) => category.count > 0)
      .map((category) => ({
        url: `${SITE_URL}/categories/${encodeURIComponent(category.slug)}`,
      })),
    ...posts.map((post) => ({ url: `${SITE_URL}/blog/${encodeURIComponent(post.slug)}` })),
    ...buildAlternativeTargets(data.apps)
      .filter((target) => target.count > 0)
      .map((target) => ({
        url: `${SITE_URL}/alternatives/${encodeURIComponent(target.slug)}`,
      })),
  ];
}
