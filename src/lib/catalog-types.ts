export type Pricing = "free" | "freemium" | "paid" | "subscription";
export type FeaturedTier = "article" | "featured" | null;

export interface AppItem {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  icon: string;
  demo: string;
  youtubeUrl?: string;
  website: string;
  macAppStoreUrl?: string;
  category: string;
  categoryName: string;
  categoryIcon?: string;
  pricing: Pricing;
  priceLabel?: string;
  featured: boolean;
  editorChoice?: boolean;
  featuredTier?: FeaturedTier;
  featuredSlotTier?: "week" | "month" | null;
  featuredAt?: string | null;
  featuredUntil?: string | null;
  featuredSource?: "paid" | "admin" | null;
  isFastTrack?: boolean;
  isVerified?: boolean;
  hasPaidBacklink?: boolean;
  isOpenSource?: boolean;
  githubUrl?: string;
  githubStars?: number;
  isOffline?: boolean;
  appleSilicon?: boolean;
  developerName?: string;
  macosVersion?: string;
  trialDuration?: string;
  languages?: string[];
  galleryImages?: string[];
  secondaryCategories?: string[];
  alternatives?: string[];
  listedDate?: string;
  related?: string[];
  dealBadge?: string;
  dealCode?: string;
  dealEndsAt?: string;
  dealUrl?: string;
  socialLinks?: Record<string, string>;
  notarized?: boolean;
  trialUrl?: string;
  views7d?: number;
  /** Owning account id (apps.user_id). Null/undefined = unclaimed legacy listing. */
  userId?: string | null;
  createdAt: string;
}

export interface CategoryItem {
  slug: string;
  name: string;
  description: string;
  emoji?: string;
  count: number;
}

export type AppSearchItem = Pick<
  AppItem,
  "slug" | "name" | "tagline" | "categoryName" | "icon" | "pricing" | "priceLabel"
>;

export interface PostTocItem {
  id: string;
  label: string;
}

export interface PostItem {
  slug: string;
  title: string;
  h1?: string;
  excerpt: string;
  date?: string;
  dateLabel: string;
  minutes: number;
  tags: string[];
  category?: string;
  coverImage?: string;
  toc?: PostTocItem[];
  html?: string;
  more?: string[];
}

export interface AlternativeItem {
  name: string;
  slug: string;
}

export interface DealCampaign {
  title: string;
  windowLabel: string;
}

export interface HomepageData {
  source: "supabase" | "catalog-fallback";
  apps: AppItem[];
  featuredApps: AppItem[];
  dealsApps: AppItem[];
  totalDealsCount: number;
  dealCampaign: DealCampaign;
  openSourceApps: AppItem[];
  offlineApps: AppItem[];
  categories: CategoryItem[];
  navCategories: CategoryItem[];
  posts: PostItem[];
  alternatives: AlternativeItem[];
  heroIcons: AppItem[];
}

function appListingTier(app: AppItem): number {
  if (app.editorChoice || app.featured || app.hasPaidBacklink) return 2;
  if (app.isFastTrack) return 1;
  return 0;
}

export function sortAppsByDofollowPriority(apps: AppItem[]): AppItem[] {
  return [...apps].sort((a, b) => {
    const tierDiff = appListingTier(b) - appListingTier(a);
    if (tierDiff !== 0) return tierDiff;

    const aCreatedAt = Date.parse(a.createdAt);
    const bCreatedAt = Date.parse(b.createdAt);
    const aTimestamp = Number.isFinite(aCreatedAt) ? aCreatedAt : 0;
    const bTimestamp = Number.isFinite(bCreatedAt) ? bCreatedAt : 0;
    return bTimestamp - aTimestamp;
  });
}

export function appWebsiteRel(
  app: Pick<AppItem, "featured" | "editorChoice" | "isFastTrack" | "hasPaidBacklink">,
): string {
  if (app.editorChoice || app.featured || app.hasPaidBacklink || app.isFastTrack) {
    return "noopener noreferrer";
  }
  return "noopener noreferrer nofollow";
}

const CURRENCY_STRIP_RE = /(?:€|£|₹|¥|\$|\b(?:usd|eur|gbp|inr|cad|aud|chf)\b)\s*/gi;

export function stripCurrencyPrefix(raw?: string | null): string {
  if (!raw) return "";
  return raw.replace(CURRENCY_STRIP_RE, "").replace(/\s{2,}/g, " ");
}

export function formatUsdPriceLabel(raw?: string | null): string {
  const trimmed = (raw ?? "").trim();
  if (!trimmed) return "";
  if (/^free\b/i.test(trimmed)) return trimmed;
  const cleaned = stripCurrencyPrefix(trimmed).trim();
  if (!cleaned) return "";
  if (/^free\b/i.test(cleaned)) return cleaned;
  return `$${cleaned}`;
}

export function pricingText(app: Pick<AppItem, "pricing" | "priceLabel">): string {
  const formatted = formatUsdPriceLabel(app.priceLabel);
  if (formatted) return formatted;
  if (app.pricing === "free") return "Free";
  if (app.pricing === "freemium") return "Freemium";
  if (app.pricing === "subscription") return "Subscription";
  return "Paid";
}

export function formatGithubStars(
  stars: number | undefined,
): string | null {
  if (typeof stars !== "number" || !Number.isFinite(stars) || stars <= 0) {
    return null;
  }
  if (stars < 1000) return `★ ${stars.toLocaleString()}`;
  return `★ ${(stars / 1000).toFixed(1).replace(/\.0$/, "")}k`;
}

export function dealCodeFor(slug: string, badge?: string): string {
  if (badge && /100% off/i.test(badge)) return "FREE100";
  const prefix = slug.replace(/[^a-z0-9]/gi, "").slice(0, 6).toUpperCase();
  return `${prefix || "MAC"}DEAL`;
}
