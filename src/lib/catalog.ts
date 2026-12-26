import { unstable_cache } from "next/cache";
import rawCatalog from "@/data/catalog.json";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { publishDueScheduledSubmissions } from "@/lib/submission-moderation";
import { ALL_CATEGORIES, CATEGORY_MAP, normalizeToMacBaseSlug } from "@/lib/categories-data";
import { sortAppsByDofollowPriority } from "@/lib/catalog-types";
import { isWithinFeaturedWindow } from "@/lib/featured-window";
import type {
  AlternativeItem,
  AppSearchItem,
  AppItem,
  CategoryItem,
  FeaturedTier,
  HomepageData,
  PostItem,
  Pricing,
} from "@/lib/catalog-types";

export type {
  AlternativeItem,
  AppSearchItem,
  AppItem,
  CategoryItem,
  FeaturedTier,
  HomepageData,
  PostItem,
  Pricing,
};

const DEFAULT_CATEGORIES: Array<{ slug: string; name: string; emoji: string }> = [
  { slug: "productivity", name: "Productivity", emoji: "⚡" },
  { slug: "utilities", name: "Utilities", emoji: "🔧" },
  { slug: "developer-tools", name: "Developer Tools", emoji: "🛠️" },
  { slug: "menu-bar", name: "Menu Bar & Notch", emoji: "🖥️" },
  { slug: "design", name: "Design & Media", emoji: "🎨" },
  { slug: "notes", name: "Notes & Writing", emoji: "📝" },
  { slug: "file-management", name: "File Management", emoji: "📁" },
  { slug: "security", name: "Security & Privacy", emoji: "🔒" },
  { slug: "ai", name: "AI & Assistants", emoji: "✨" },
  { slug: "audio-video", name: "Audio & Video", emoji: "🎧" },
  { slug: "cleanup", name: "Cleanup & Storage", emoji: "🧹" },
  { slug: "open-source", name: "Open Source", emoji: "💻" },
];

export const DEFAULT_ALTERNATIVES: AlternativeItem[] = [
  { name: "CleanMyMac", slug: "cleanmymac" },
  { name: "DaisyDisk", slug: "daisydisk" },
  { name: "Rectangle", slug: "rectangle" },
  { name: "Maccy", slug: "maccy" },
  { name: "Paste", slug: "paste" },
  { name: "Raycast", slug: "raycast" },
  { name: "CleanShot X", slug: "cleanshot-x" },
  { name: "iStat Menus", slug: "istat-menus" },
  { name: "Logseq", slug: "logseq" },
  { name: "NotchNook", slug: "notchnook" },
];

function isFeaturedAppRow(
  row: {
    editor_choice?: unknown;
    featured_source?: unknown;
    featured_at?: unknown;
    featured_until?: unknown;
  },
  now: number,
): boolean {
  const featureSource =
    row.featured_source === "paid" || row.featured_source === "admin"
      ? row.featured_source
      : null;
  return (
    (featureSource !== null || row.editor_choice === true) &&
    isWithinFeaturedWindow(row.featured_at, row.featured_until, now)
  );
}

// Enrich starter catalog apps with open-source, offline, and sample deal metadata
const ENRICHMENTS: Record<
  string,
  Partial<
    Pick<
      AppItem,
      | "isOpenSource"
      | "githubStars"
      | "isOffline"
      | "dealBadge"
      | "priceLabel"
    >
  >
> = {
  localsend: {
    isOpenSource: true,
    githubStars: 58200,
    isOffline: true,
    priceLabel: "Free",
  },
  anytype: {
    isOpenSource: true,
    githubStars: 4900,
    isOffline: true,
    priceLabel: "Free+",
  },
  macwhisper: {
    isOffline: true,
    priceLabel: "$29",
  },
  helumi: {
    priceLabel: "$9/mo",
  },
  shottr: {
    isOffline: true,
    priceLabel: "$12",
  },
  alcove: {
    priceLabel: "$16",
  },
  mole: {
    isOpenSource: true,
    githubStars: 1420,
    isOffline: true,
    priceLabel: "Free",
  },
  "drop-zone": {
    isOffline: true,
    priceLabel: "$14",
  },
};

function mapCatalogApps(): AppItem[] {
  const rawApps = Array.isArray(rawCatalog.apps) ? rawCatalog.apps : [];
  return rawApps.map((raw, idx) => {
    const item = raw as Record<string, unknown>;
    const slug = String(item.slug || `app-${idx}`);
    const extra = ENRICHMENTS[slug] ?? {};
    const catSlug = normalizeToMacBaseSlug(String(item.category || "productivity"));

    return {
      id: String(item.id || slug),
      slug,
      name: String(item.name || "Mac App"),
      tagline: String(item.tagline || ""),
      description: String(item.description || ""),
      icon: String(item.icon || "/site-favicon.svg"),
      demo: String(item.demo || ""),
      website: String(item.website || "https://pickmacapps.store"),
      category: catSlug,
      categoryName: String(item.categoryName || "Utilities"),
      categoryIcon: String(item.categoryIcon || "✨"),
      pricing: (item.pricing as Pricing) || "free",
      featured: false,
      editorChoice: false,
      featuredTier: null,
      featuredAt: null,
      featuredUntil: null,
      featuredSource: null,
      appleSilicon: typeof item.appleSilicon === "boolean" ? item.appleSilicon : true,
      developerName: typeof item.developerName === "string" ? item.developerName : undefined,
      macosVersion: typeof item.macosVersion === "string" ? item.macosVersion : undefined,
      macAppStoreUrl: typeof item.macAppStoreUrl === "string" ? item.macAppStoreUrl : undefined,
      trialUrl: typeof item.trialUrl === "string" ? item.trialUrl : undefined,
      trialDuration: typeof item.trialDuration === "string" ? item.trialDuration : undefined,
      languages: Array.isArray(item.languages) ? item.languages.map(String) : undefined,
      notarized: typeof item.notarized === "boolean" ? item.notarized : undefined,
      socialLinks:
        typeof item.socialLinks === "object" && item.socialLinks
          ? (item.socialLinks as Record<string, string>)
          : undefined,
      galleryImages: Array.isArray(item.galleryImages) ? item.galleryImages.map(String) : undefined,
      secondaryCategories: Array.isArray(item.secondaryCategories)
        ? item.secondaryCategories.map(String)
        : undefined,
      alternatives: Array.isArray(item.alternatives) ? item.alternatives.map(String) : undefined,
      listedDate: typeof item.listedDate === "string" ? item.listedDate : undefined,
      related: Array.isArray(item.related) ? item.related.map(String) : undefined,
      isOpenSource:
        typeof item.isOpenSource === "boolean" ? item.isOpenSource : extra.isOpenSource ?? false,
      githubUrl: typeof item.githubUrl === "string" ? item.githubUrl : undefined,
      githubStars: typeof item.githubStars === "number" ? item.githubStars : extra.githubStars,
      isOffline: typeof item.isOffline === "boolean" ? item.isOffline : extra.isOffline ?? idx % 3 === 0,
      // Bundled fallback data is never badge-verified; the blue badge only
      // comes from check_badge/is_verified set by live website checks.
      isVerified: false,
      priceLabel: typeof item.priceLabel === "string" ? item.priceLabel : extra.priceLabel,
      dealBadge: typeof item.dealBadge === "string" ? item.dealBadge : extra.dealBadge,
      dealCode: typeof item.dealCode === "string" ? item.dealCode : undefined,
      dealEndsAt: typeof item.dealEndsAt === "string" ? item.dealEndsAt : undefined,
      views7d: typeof item.views7d === "number" ? item.views7d : 0,
      userId: null,
      createdAt: String(item.createdAt || new Date().toISOString()),
    };
  });
}

function inferPostCategory(slug: string, tags: string[]): string {
  const s = slug.toLowerCase();
  if (s.includes("alternative")) return "Roundups";
  if (s.includes("introducing") || s.includes("update")) return "Updates";
  if (s.includes("sell") || s.includes("market")) return "Marketing";
  if (s.includes("swift") || s.includes("build") || s.includes("dev")) return "Development";
  if (tags.some((t) => /free|utility|productivity/i.test(t))) return "Guides";
  return "Guides";
}

export function stripPickMacAppsSuffix(title: string): string {
  return title.replace(/\s*[|·—–-]\s*PickMacApps\s*$/i, "").trim();
}

export function mapCatalogPosts(): PostItem[] {
  const rawPosts = Array.isArray(rawCatalog.posts) ? rawCatalog.posts : [];
  return rawPosts.map((p) => {
    const post = p as Record<string, unknown>;
    const slug = String(post.slug || "");
    const tags = Array.isArray(post.tags) ? post.tags.map(String) : ["Guides"];
    return {
      slug,
      title: stripPickMacAppsSuffix(String(post.title || "")),
      h1: typeof post.h1 === "string" ? post.h1 : undefined,
      excerpt: String(post.excerpt || ""),
      date: typeof post.date === "string" ? post.date : undefined,
      dateLabel: String(post.dateLabel || "Dec 2026"),
      minutes: Number(post.minutes || 4),
      tags,
      category:
        typeof post.category === "string"
          ? post.category
          : inferPostCategory(slug, tags),
      coverImage: typeof post.coverImage === "string" ? post.coverImage : undefined,
      toc: Array.isArray(post.toc)
        ? (post.toc as Array<{ id?: unknown; label?: unknown }>).map((t) => ({
            id: String(t.id || ""),
            label: String(t.label || ""),
          }))
        : undefined,
      html: typeof post.html === "string" ? post.html : undefined,
      more: Array.isArray(post.more) ? post.more.map(String) : undefined,
    };
  });
}

export interface AlternativeTarget {
  name: string;
  slug: string;
  count: number;
  categoryName: string;
  categorySlug: string;
  icon?: string;
  website?: string;
  tagline?: string;
  apps: AppItem[];
}

function slugifyAlt(name: string): string {
  return name
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export function countAlternativeTargets(
  apps: Array<Pick<AppItem, "alternatives">>,
): number {
  const slugs = new Set<string>();
  for (const app of apps) {
    for (const name of app.alternatives ?? []) {
      const slug = slugifyAlt(String(name || "").trim());
      if (slug) slugs.add(slug);
    }
  }
  return slugs.size;
}

export function buildAlternativeTargets(apps: AppItem[]): AlternativeTarget[] {
  const bySlug = new Map<string, { name: string; apps: AppItem[] }>();

  for (const app of apps) {
    if (!Array.isArray(app.alternatives)) continue;
    for (const rawName of app.alternatives) {
      const name = String(rawName || "").trim();
      if (!name) continue;
      const slug = slugifyAlt(name);
      if (!slug) continue;
      const existing = bySlug.get(slug);
      if (existing) {
        if (!existing.apps.some((a) => a.slug === app.slug)) {
          existing.apps.push(app);
        }
      } else {
        bySlug.set(slug, { name, apps: [app] });
      }
    }
  }

  for (const def of DEFAULT_ALTERNATIVES) {
    if (!bySlug.has(def.slug)) {
      bySlug.set(def.slug, { name: def.name, apps: [] });
    }
  }

  const appBySlug = new Map<string, AppItem>();
  for (const app of apps) {
    appBySlug.set(app.slug.toLowerCase(), app);
    appBySlug.set(slugifyAlt(app.name), app);
  }

  const results: AlternativeTarget[] = [];
  for (const [slug, entry] of bySlug.entries()) {
    if (entry.apps.length === 0) continue;
    const matchedTargetApp = appBySlug.get(slug);
    if (!matchedTargetApp) continue;
    const sampleApp = matchedTargetApp;
    const catSlug = normalizeToMacBaseSlug(sampleApp.category);
    const catDef = CATEGORY_MAP.get(catSlug);
    results.push({
      name: matchedTargetApp?.name ?? entry.name,
      slug,
      count: entry.apps.length,
      categoryName: catDef?.name ?? sampleApp.categoryName ?? "Mac Apps",
      categorySlug: catSlug,
      icon: matchedTargetApp?.icon || sampleApp.icon,
      website: matchedTargetApp?.website,
      tagline: matchedTargetApp?.tagline,
      apps: entry.apps,
    });
  }

  return results.sort((a, b) => b.count - a.count || a.name.localeCompare(b.name));
}

function buildCategories(apps: AppItem[]): {
  categories: CategoryItem[];
  navCategories: CategoryItem[];
} {
  const counts = new Map<string, number>();
  for (const app of apps) {
    const slug = normalizeToMacBaseSlug(app.category);
    counts.set(slug, (counts.get(slug) ?? 0) + 1);
  }

  const categories: CategoryItem[] = ALL_CATEGORIES.map((cat) => ({
    slug: cat.slug,
    name: cat.name,
    description: cat.description,
    count: counts.get(cat.slug) ?? 0,
  }));

  const navCategories: CategoryItem[] = ALL_CATEGORIES
    .filter((cat) => cat.inNavDropdown)
    .sort((a, b) => (a.navOrder ?? 99) - (b.navOrder ?? 99))
    .map((cat) => ({
      slug: cat.slug,
      name: cat.name,
      description: cat.description,
      count: counts.get(cat.slug) ?? 0,
    }));

  return { categories, navCategories };
}

function buildCategoriesFromCounts(counts: Map<string, number>): {
  categories: CategoryItem[];
  navCategories: CategoryItem[];
} {
  const categories: CategoryItem[] = ALL_CATEGORIES.map((cat) => ({
    slug: cat.slug,
    name: cat.name,
    description: cat.description,
    count: counts.get(cat.slug) ?? 0,
  }));
  const navCategories = categories
    .filter((category) => ALL_CATEGORIES.find((item) => item.slug === category.slug)?.inNavDropdown)
    .sort((a, b) => {
      const aOrder = ALL_CATEGORIES.find((item) => item.slug === a.slug)?.navOrder ?? 99;
      const bOrder = ALL_CATEGORIES.find((item) => item.slug === b.slug)?.navOrder ?? 99;
      return aOrder - bOrder;
    });

  return { categories, navCategories };
}

export interface GlobalHeaderData {
  appCount: number;
  /** Published apps with no owner yet. Drives the header "Claim your app" button. */
  unclaimedAppCount: number;
  featuredApps: AppSearchItem[];
  categories: CategoryItem[];
  navCategories: CategoryItem[];
  alternatives: AlternativeItem[];
}

async function loadGlobalHeaderData(): Promise<GlobalHeaderData> {
  const supabase = createSupabasePublicClient();
  if (supabase) {
    try {
      const now = new Date().toISOString();
      const [countResult, categoriesResult, featuredResult] = await Promise.all([
        supabase
          .from("apps")
          .select("id", { count: "exact", head: true })
          .eq("status", "published"),
        supabase
          .from("apps")
          .select("category")
          .eq("status", "published")
          .limit(1000),
        supabase
          .from("apps")
          .select(
            "slug, name, tagline, category_name, icon, pricing, price_label, editor_choice, featured_source, featured_at, featured_until",
          )
          .eq("status", "published")
          .or("editor_choice.eq.true,featured_source.in.(paid,admin)")
          .order("featured_at", { ascending: false })
          .limit(1000),
      ]);

      if (countResult.error) throw new Error(countResult.error.message);
      if (categoriesResult.error) throw new Error(categoriesResult.error.message);
      if (featuredResult.error) throw new Error(featuredResult.error.message);
      if (countResult.count !== null && categoriesResult.data) {
        const categoryCounts = new Map<string, number>();
        for (const row of categoriesResult.data) {
          const category = normalizeToMacBaseSlug(String(row.category || "productivity"));
          categoryCounts.set(category, (categoryCounts.get(category) ?? 0) + 1);
        }

        const { categories, navCategories } = buildCategoriesFromCounts(categoryCounts);
        const nowMs = Date.parse(now);
        const featuredApps: AppSearchItem[] = (featuredResult.data ?? [])
          .filter((row) => isFeaturedAppRow(row, nowMs))
          .slice(0, 6)
          .map((row) => ({
            slug: String(row.slug),
            name: String(row.name),
            tagline: String(row.tagline || ""),
            categoryName: String(row.category_name || "Utilities"),
            icon: String(row.icon || "/site-favicon.svg"),
            pricing: (row.pricing as Pricing) || "free",
            priceLabel: row.price_label ? String(row.price_label) : undefined,
          }));

        // Unclaimed = published with no owner (apps.user_id is null). Before the
        // claim-system migration runs this column may not exist; degrade to
        // treating every published app as unclaimed.
        let unclaimedAppCount = countResult.count;
        try {
          const unclaimedResult = await supabase
            .from("apps")
            .select("id", { count: "exact", head: true })
            .eq("status", "published")
            .is("user_id", null);
          if (!unclaimedResult.error && unclaimedResult.count !== null) {
            unclaimedAppCount = unclaimedResult.count;
          }
        } catch {
          // Keep the fallback count.
        }

        return {
          appCount: countResult.count,
          unclaimedAppCount,
          featuredApps,
          categories,
          navCategories,
          alternatives: DEFAULT_ALTERNATIVES,
        };
      }
    } catch (error) {
      console.error("Unable to load compact global header data; using bundled catalog.", error);
    }
  }

  const apps = mapCatalogApps();
  const { categories, navCategories } = buildCategories(apps);
  return {
    appCount: apps.length,
    unclaimedAppCount: apps.length,
    featuredApps: apps.filter((app) => app.featured).slice(0, 6),
    categories,
    navCategories,
    alternatives: DEFAULT_ALTERNATIVES,
  };
}

export const getGlobalHeaderData = unstable_cache(
  loadGlobalHeaderData,
  ["global-header-data"],
  { revalidate: 3600, tags: ["catalog-apps"] },
);

export async function searchCatalogApps(query: string): Promise<AppSearchItem[]> {
  const searchTerm = query.replace(/[\\%_,()]/g, "").trim();
  if (!searchTerm) return [];

  const supabase = createSupabasePublicClient();
  if (!supabase) {
    return mapCatalogApps()
      .filter(
        (app) =>
          app.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
          app.tagline.toLowerCase().includes(searchTerm.toLowerCase()) ||
          app.categoryName.toLowerCase().includes(searchTerm.toLowerCase()),
      )
      .slice(0, 8)
      .map(({ slug, name, tagline, categoryName, icon, pricing, priceLabel }) => ({
        slug,
        name,
        tagline,
        categoryName,
        icon,
        pricing,
        priceLabel,
      }));
  }

  const selection =
    "slug, name, tagline, category_name, icon, pricing, price_label, is_verified, check_badge, created_at";
  const pattern = `%${searchTerm}%`;
  const [nameResult, taglineResult, categoryResult] = await Promise.all([
    supabase
      .from("apps")
      .select(selection)
      .eq("status", "published")
      .ilike("name", pattern)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("apps")
      .select(selection)
      .eq("status", "published")
      .ilike("tagline", pattern)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("apps")
      .select(selection)
      .eq("status", "published")
      .ilike("category_name", pattern)
      .order("created_at", { ascending: false })
      .limit(8),
  ]);
  for (const result of [nameResult, taglineResult, categoryResult]) {
    if (result.error) {
      throw new Error(`Unable to search the app directory: ${result.error.message}`);
    }
  }

  const uniqueRows = new Map<string, NonNullable<typeof nameResult.data>[number]>();
  for (const row of [
    ...(nameResult.data ?? []),
    ...(taglineResult.data ?? []),
    ...(categoryResult.data ?? []),
  ]) {
    uniqueRows.set(String(row.slug), row);
  }

  return [...uniqueRows.values()]
    .sort((a, b) => {
      const verifiedDifference =
        Number(Boolean(b.is_verified || b.check_badge)) -
        Number(Boolean(a.is_verified || a.check_badge));
      if (verifiedDifference !== 0) return verifiedDifference;
      return Date.parse(String(b.created_at)) - Date.parse(String(a.created_at));
    })
    .slice(0, 8)
    .map((row) => ({
      slug: String(row.slug),
      name: String(row.name),
      tagline: String(row.tagline || ""),
      categoryName: String(row.category_name || "Utilities"),
      icon: String(row.icon || "/site-favicon.svg"),
      pricing: (row.pricing as Pricing) || "free",
      priceLabel: row.price_label ? String(row.price_label) : undefined,
    }));
}

function buildResult(
  apps: AppItem[],
  posts: PostItem[],
  source: "supabase" | "catalog-fallback",
): HomepageData {
  const sortedNewest = sortAppsByDofollowPriority(apps);

  const featuredApps = sortedNewest
    .filter((app) => app.featured)
    .sort((a, b) => {
      const aTime = Date.parse(a.featuredAt || a.createdAt) || 0;
      const bTime = Date.parse(b.featuredAt || b.createdAt) || 0;
      return bTime - aTime;
    });

  const allDealApps = sortedNewest.filter((a) => Boolean(a.dealBadge || a.dealCode));
  const dealsApps = allDealApps.slice(0, 6);

  const openSourceApps = apps.filter((a) => a.isOpenSource).slice(0, 5);
  const offlineApps = apps.filter((a) => a.isOffline).slice(0, 4);
  const heroIcons = featuredApps.slice(0, 8);

  const { categories, navCategories } = buildCategories(apps);

  return {
    source,
    apps: sortedNewest,
    featuredApps,
    dealsApps,
    totalDealsCount: allDealApps.length,
    dealCampaign: {
      title: "New Year Mac app deals 2027",
      windowLabel: "On now, until January 8",
    },
    openSourceApps,
    offlineApps,
    categories,
    navCategories,
    posts: posts.slice(0, 3),
    alternatives:
      apps
        .flatMap((a) => a.alternatives ?? [])
        .length > 0
        ? DEFAULT_ALTERNATIVES
        : DEFAULT_ALTERNATIVES,
    heroIcons,
  };
}

async function loadHomepageData(): Promise<HomepageData> {
  const serviceClient = createSupabaseServiceClient();
  if (serviceClient) {
    await publishDueScheduledSubmissions(serviceClient, { skipRevalidate: true }).catch(() => undefined);
  }
  const supabase = createSupabasePublicClient();

  if (supabase) {
    try {
      const [{ data: dbApps, error: appsErr }, { data: dbPosts }] = await Promise.all([
        supabase
          .from("apps")
          .select("*")
          .eq("status", "published")
          .order("created_at", { ascending: false })
          .limit(1000),
        supabase
          .from("posts")
          .select("*")
          .order("published_at", { ascending: false })
          .limit(6),
      ]);

      if (!appsErr && dbApps && dbApps.length > 0) {
        const now = Date.now();
        const mappedApps: AppItem[] = dbApps.map((row) => {
          const featureSource =
            row.featured_source === "paid" || row.featured_source === "admin"
              ? row.featured_source
              : null;
          const featuredAt = row.featured_at ? String(row.featured_at) : null;
          const featuredUntil = row.featured_until ? String(row.featured_until) : null;
          const hasGolden = isFeaturedAppRow(row, now);
          return {
            id: String(row.id),
            slug: String(row.slug),
            name: String(row.name),
            tagline: String(row.tagline || ""),
            description: String(row.description || ""),
            icon: String(row.icon || "/site-favicon.svg"),
            demo: String(row.demo || ""),
            youtubeUrl: row.youtube_url ? String(row.youtube_url) : undefined,
            website: String(row.website || "https://pickmacapps.store"),
            category: normalizeToMacBaseSlug(String(row.category || "productivity")),
            categoryName: String(row.category_name || "Utilities"),
            pricing: (row.pricing as Pricing) || "free",
            priceLabel: row.price_label ? String(row.price_label) : undefined,
            featured: hasGolden,
            editorChoice: hasGolden,
            featuredTier: hasGolden ? "featured" : null,
            featuredSlotTier:
              row.featured_slot_tier === "week"
                ? "week"
                : row.featured_slot_tier === "month"
                  ? "month"
                  : null,
            featuredAt,
            featuredUntil,
            featuredSource: featureSource,
          isFastTrack: Boolean(row.is_fast_track),
          isVerified: Boolean(row.is_verified || row.check_badge),
          hasPaidBacklink: Boolean(row.has_paid_backlink),
          isOpenSource: Boolean(row.is_open_source),
          githubUrl: row.github_url ? String(row.github_url) : undefined,
          githubStars: typeof row.github_stars === "number" ? row.github_stars : undefined,
          isOffline: Boolean(row.is_offline),
          appleSilicon: row.apple_silicon !== false,
          developerName: row.developer_name ? String(row.developer_name) : undefined,
          macosVersion: row.macos_version ? String(row.macos_version) : undefined,
          macAppStoreUrl: row.mac_app_store_url ? String(row.mac_app_store_url) : undefined,
          trialDuration: row.trial_duration ? String(row.trial_duration) : undefined,
          languages: Array.isArray(row.languages) ? row.languages.map(String) : undefined,
          galleryImages: Array.isArray(row.gallery_images) ? row.gallery_images.map(String) : undefined,
          secondaryCategories: Array.isArray(row.secondary_categories)
            ? row.secondary_categories.map(String)
            : undefined,
          alternatives: Array.isArray(row.alternatives) ? row.alternatives.map(String) : undefined,
          listedDate: row.listed_date ? String(row.listed_date) : undefined,
          dealBadge: row.deal_badge ? String(row.deal_badge) : undefined,
          dealCode: row.deal_code ? String(row.deal_code) : undefined,
          dealEndsAt: row.deal_ends_at ? String(row.deal_ends_at) : undefined,
          dealUrl: row.deal_url ? String(row.deal_url) : undefined,
          socialLinks:
            typeof row.social_links === "object" && row.social_links
              ? (row.social_links as Record<string, string>)
              : undefined,
          notarized: Boolean(row.notarized),
          trialUrl: row.trial_url ? String(row.trial_url) : undefined,
          views7d: typeof row.views_7d === "number" ? row.views_7d : 0,
          userId: row.user_id ? String(row.user_id) : null,
          createdAt: String(row.created_at || new Date().toISOString()),
          };
        });

        const mappedPosts: PostItem[] =
          dbPosts && dbPosts.length > 0
            ? dbPosts.map((p) => ({
                slug: String(p.slug),
                title: String(p.title),
                excerpt: String(p.excerpt || ""),
                dateLabel: new Date(String(p.published_at || p.created_at)).toLocaleDateString(
                  "en-US",
                  { month: "short", day: "numeric", year: "numeric" },
                ),
                minutes: Number(p.read_minutes ?? 4),
                tags: [String(p.category_label || "Guides")],
                coverImage: p.cover_image ? String(p.cover_image) : undefined,
              }))
            : mapCatalogPosts();

        return buildResult(mappedApps, mappedPosts, "supabase");
      }
    } catch {
      // Fall back cleanly to bundled catalog.json if Supabase tables are not initialized yet
    }
  }

  return buildResult(mapCatalogApps(), mapCatalogPosts(), "catalog-fallback");
}

export const getHomepageData = unstable_cache(
  loadHomepageData,
  ["homepage-data"],
  { revalidate: 3600, tags: ["catalog-apps"] },
);

// Map a single Supabase row to AppItem
function mapDbRowToApp(row: Record<string, unknown>): AppItem {
  const featureSource =
    row.featured_source === "paid" || row.featured_source === "admin"
      ? row.featured_source
      : null;
  const featuredAt = row.featured_at ? String(row.featured_at) : null;
  const featuredUntil = row.featured_until ? String(row.featured_until) : null;
  const now = Date.now();
  const startsAtMs = featuredAt ? Date.parse(featuredAt) : Number.NEGATIVE_INFINITY;
  const endsAtMs = featuredUntil ? Date.parse(featuredUntil) : Number.POSITIVE_INFINITY;
  const hasGolden =
    (featureSource !== null || row.editor_choice === true) &&
    startsAtMs <= now &&
    endsAtMs > now;

  return {
    id: String(row.id),
    slug: String(row.slug),
    name: String(row.name),
    tagline: String(row.tagline || ""),
    description: String(row.description || ""),
    icon: String(row.icon || "/site-favicon.svg"),
    demo: String(row.demo || ""),
    youtubeUrl: row.youtube_url ? String(row.youtube_url) : undefined,
    website: String(row.website || "https://pickmacapps.store"),
    category: normalizeToMacBaseSlug(String(row.category || "productivity")),
    categoryName: String(row.category_name || "Utilities"),
    pricing: (row.pricing as Pricing) || "free",
    priceLabel: row.price_label ? String(row.price_label) : undefined,
    featured: hasGolden,
    editorChoice: hasGolden,
    featuredTier: hasGolden ? "featured" : null,
    featuredSlotTier:
      row.featured_slot_tier === "week"
        ? "week"
        : row.featured_slot_tier === "month"
          ? "month"
          : null,
    featuredAt,
    featuredUntil,
    featuredSource: featureSource,
    isFastTrack: Boolean(row.is_fast_track),
    isVerified: Boolean(row.is_verified || row.check_badge),
    hasPaidBacklink: Boolean(row.has_paid_backlink),
    isOpenSource: Boolean(row.is_open_source),
    githubUrl: row.github_url ? String(row.github_url) : undefined,
    githubStars: typeof row.github_stars === "number" ? row.github_stars : undefined,
    isOffline: Boolean(row.is_offline),
    appleSilicon: row.apple_silicon !== false,
    developerName: row.developer_name ? String(row.developer_name) : undefined,
    macosVersion: row.macos_version ? String(row.macos_version) : undefined,
    macAppStoreUrl: row.mac_app_store_url ? String(row.mac_app_store_url) : undefined,
    trialDuration: row.trial_duration ? String(row.trial_duration) : undefined,
    languages: Array.isArray(row.languages) ? row.languages.map(String) : undefined,
    galleryImages: Array.isArray(row.gallery_images) ? row.gallery_images.map(String) : undefined,
    secondaryCategories: Array.isArray(row.secondary_categories)
      ? row.secondary_categories.map(String)
      : undefined,
    alternatives: Array.isArray(row.alternatives) ? row.alternatives.map(String) : undefined,
    listedDate: row.listed_date ? String(row.listed_date) : undefined,
    dealBadge: row.deal_badge ? String(row.deal_badge) : undefined,
    dealCode: row.deal_code ? String(row.deal_code) : undefined,
    dealEndsAt: row.deal_ends_at ? String(row.deal_ends_at) : undefined,
    dealUrl: row.deal_url ? String(row.deal_url) : undefined,
    socialLinks:
      typeof row.social_links === "object" && row.social_links
        ? (row.social_links as Record<string, string>)
        : undefined,
    notarized: Boolean(row.notarized),
    trialUrl: row.trial_url ? String(row.trial_url) : undefined,
    views7d: typeof row.views_7d === "number" ? row.views_7d : 0,
          userId: row.user_id ? String(row.user_id) : null,
    createdAt: String(row.created_at || new Date().toISOString()),
  };
}

async function loadAppBySlug(slug: string): Promise<AppItem | null> {
  const supabase = createSupabasePublicClient();

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from("apps")
        .select("*")
        .eq("slug", slug)
        .eq("status", "published")
        .maybeSingle();

      if (!error && data) {
        return mapDbRowToApp(data as Record<string, unknown>);
      }
    } catch {
      // Fall through to catalog fallback
    }
  }

  // Fallback: search catalog.json
  const apps = mapCatalogApps();
  const app = apps.find((a) => a.slug === slug);
  return app ?? null;
}

export const getAppBySlug = unstable_cache(
  loadAppBySlug,
  ["app-by-slug"],
  { revalidate: 3600, tags: ["catalog-apps"] },
);

async function loadAppsInCategory(categorySlug: string): Promise<AppItem[]> {
  const data = await loadHomepageData();
  return sortAppsByDofollowPriority(
    data.apps.filter(
      (a) =>
        normalizeToMacBaseSlug(a.category) === categorySlug ||
        (a.secondaryCategories ?? []).some(
          (sec) => normalizeToMacBaseSlug(sec) === categorySlug,
        ),
    ),
  );
}

export const getAppsInCategory = unstable_cache(
  loadAppsInCategory,
  ["apps-in-category"],
  { revalidate: 3600, tags: ["catalog-apps"] },
);

function isActiveBackendDeal(
  app: Pick<AppItem, "dealBadge" | "dealCode" | "dealEndsAt">,
  todayIso: string,
): boolean {
  const hasDeal = Boolean(app.dealBadge?.trim() || app.dealCode?.trim());
  if (!hasDeal) return false;
  if (app.dealEndsAt && /^\d{4}-\d{2}-\d{2}/.test(app.dealEndsAt)) {
    return app.dealEndsAt.slice(0, 10) >= todayIso;
  }
  return true;
}

async function loadBackendDealApps(): Promise<AppItem[]> {
  const supabase = createSupabasePublicClient();
  if (!supabase) return [];

  try {
    const { data, error } = await supabase
      .from("apps")
      .select("*")
      .eq("status", "published")
      .or("deal_badge.not.is.null,deal_code.not.is.null")
      .order("created_at", { ascending: false });

    if (error || !data) return [];

    const todayIso = new Date().toISOString().slice(0, 10);
    return sortAppsByDofollowPriority(
      data
        .map((row) => mapDbRowToApp(row as Record<string, unknown>))
        .filter((app) => isActiveBackendDeal(app, todayIso)),
    );
  } catch {
    return [];
  }
}

export const getBackendDealApps = unstable_cache(
  loadBackendDealApps,
  ["backend-deal-apps"],
  { revalidate: 3600, tags: ["catalog-apps"] },
);
