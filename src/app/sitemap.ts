import type { MetadataRoute } from "next";
import { buildAlternativeTargets, getHomepageData, mapCatalogPosts } from "@/lib/catalog";
import { listPublicMakerUsernames } from "@/lib/maker-profiles";
import { SITE_URL } from "@/lib/seo";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [data, makerUsernames] = await Promise.all([
    getHomepageData(),
    listPublicMakerUsernames(),
  ]);
  const posts = mapCatalogPosts();
  const staticPaths = [
    "/",
    "/apps",
    "/open-source",
    "/offline",
    "/categories",
    "/alternatives",
    "/deals",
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
    ...makerUsernames.map((username) => ({
      url: `${SITE_URL}/u/${encodeURIComponent(username)}`,
    })),
  ];
}
