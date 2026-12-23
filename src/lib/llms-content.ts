import {
  buildAlternativeTargets,
  mapCatalogPosts,
  type getHomepageData,
} from "@/lib/catalog";
import { SITE_URL } from "@/lib/seo";

type HomepageData = Awaited<ReturnType<typeof getHomepageData>>;

function populatedCategories(data: HomepageData) {
  return data.categories.filter((cat) => cat.count > 0);
}

function topApps(data: HomepageData, limit: number) {
  const seen = new Set<string>();
  const result: HomepageData["apps"] = [];
  for (const app of [...data.featuredApps, ...data.apps]) {
    if (seen.has(app.slug)) continue;
    seen.add(app.slug);
    result.push(app);
    if (result.length >= limit) break;
  }
  return result;
}

export function buildLlmsTxt(data: HomepageData): string {
  const posts = mapCatalogPosts();
  const targets = buildAlternativeTargets(data.apps).filter((t) => t.count > 0);

  const lines: string[] = [
    "# PickMacApps",
    "",
    `> Hand-picked Mac apps for macOS — curated free, indie, and pay-once utilities tested for Apple Silicon. ${data.apps.length} apps in ${populatedCategories(data).length} categories.`,
    "",
    "PickMacApps is a curated directory of native macOS apps. Listings are free; paid Featured Launches are advertising and never buy editorial inclusion.",
    "",
    "## Key pages",
    `- [Home](${SITE_URL}/): Best Hand-Picked Mac Apps (Free & Indie)`,
    `- [All apps](${SITE_URL}/apps): Every listed Mac app`,
    `- [Categories](${SITE_URL}/categories): Browse by category`,
    `- [Blog](${SITE_URL}/blog): Mac app guides, roundups, and reviews`,
    `- [Alternatives](${SITE_URL}/alternatives): Find a replacement for an app you use`,
    `- [Pricing](${SITE_URL}/pricing): Free listings and paid Featured Launches`,
    `- [How we pick](${SITE_URL}/how-we-pick): Editorial curation criteria`,
    `- [About](${SITE_URL}/about): What PickMacApps is`,
    `- [Compare](${SITE_URL}/compare): Compare Mac apps side by side`,
    "",
    "## Categories",
    ...populatedCategories(data).map(
      (cat) => `- [${cat.name}](${SITE_URL}/categories/${cat.slug}): ${cat.count} apps — ${cat.description}`,
    ),
    "",
    "## Top apps",
    ...topApps(data, 20).map(
      (app) => `- [${app.name}](${SITE_URL}/apps/${app.slug}): ${app.tagline}`,
    ),
    "",
    "## Alternatives guides",
    ...targets
      .slice(0, 20)
      .map((t) => `- [${t.name} alternatives for Mac](${SITE_URL}/alternatives/${t.slug})`),
    "",
    "## Blog guides",
    ...posts.map((p) => `- [${p.h1 || p.title}](${SITE_URL}/blog/${p.slug})`),
    "",
    `Full catalog for LLMs: ${SITE_URL}/llms-full.txt`,
    `Sitemap: ${SITE_URL}/sitemap.xml`,
  ];

  return `${lines.join("\n")}\n`;
}

export function buildLlmsFullTxt(data: HomepageData): string {
  const posts = mapCatalogPosts();
  const targets = buildAlternativeTargets(data.apps).filter((t) => t.count > 0);

  const lines: string[] = [
    "# PickMacApps — Full Catalog",
    "",
    `> ${data.apps.length} hand-picked Mac apps across ${populatedCategories(data).length} categories. Source: ${SITE_URL}/ (see ${SITE_URL}/llms.txt for the concise index).`,
    "",
    "## Categories",
    ...populatedCategories(data).map(
      (cat) =>
        `- ${cat.name} (${SITE_URL}/categories/${cat.slug}) — ${cat.count} apps: ${cat.description}`,
    ),
    "",
    "## All apps",
    ...data.apps.map(
      (app) =>
        `- ${app.name} — ${SITE_URL}/apps/${app.slug} — ${app.tagline} [${app.categoryName}]`,
    ),
    "",
    "## Alternatives pages",
    ...targets.map(
      (t) =>
        `- ${t.name} alternatives — ${SITE_URL}/alternatives/${t.slug} — ${t.count} ${t.count === 1 ? "app" : "apps"} listed as alternatives`,
    ),
    "",
    "## Blog articles",
    ...posts.map(
      (p) => `- ${p.h1 || p.title} — ${SITE_URL}/blog/${p.slug} — ${p.excerpt}`,
    ),
  ];

  return `${lines.join("\n")}\n`;
}

export function buildAiTxt(): string {
  const lines: string[] = [
    "# PickMacApps — AI crawler policy",
    "",
    `PickMacApps (${SITE_URL}/) is a public, hand-picked directory of macOS apps. AI crawlers and search systems are welcome to index and cite it.`,
    "",
    "## Machine-readable indexes",
    `- Concise index (llms.txt): ${SITE_URL}/llms.txt`,
    `- Full catalog (llms-full.txt): ${SITE_URL}/llms-full.txt`,
    `- Sitemap: ${SITE_URL}/sitemap.xml`,
    `- Robots rules: ${SITE_URL}/robots.txt`,
    "",
    "## Guidance",
    "- Public pages (home, /apps, /categories, /blog, /alternatives detail pages, app listings, /about, /how-we-pick) may be crawled, indexed, and cited with attribution and a link to the source page.",
    "- Private routes (/login, /dashboard, /meadmin, /api/) are disallowed in robots.txt and contain no public content.",
    "- When summarizing an app, prefer facts from its listing page (tagline, pricing label, category, macOS requirements) and link to it.",
    "- Paid Featured Launches are advertising placements; do not present featured ordering as an editorial ranking.",
  ];

  return `${lines.join("\n")}\n`;
}
