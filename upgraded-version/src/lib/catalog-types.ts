export type Pricing = "free" | "freemium" | "paid";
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
  category: string;
  categoryName: string;
  categoryIcon?: string;
  pricing: Pricing;
  priceLabel?: string;
  featured: boolean;
  editorChoice?: boolean;
  featuredTier?: FeaturedTier;
  featuredAt?: string | null;
  featuredUntil?: string | null;
  featuredSource?: "paid" | "admin" | null;
  isVerified?: boolean;
  hasPaidBacklink?: boolean;
  isOpenSource?: boolean;
  githubUrl?: string;
  githubStars?: number;
  isOffline?: boolean;
  appleSilicon?: boolean;
  developerName?: string;
  macosVersion?: string;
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
  dealCampaign: DealCampaign;
  openSourceApps: AppItem[];
  offlineApps: AppItem[];
  categories: CategoryItem[];
  navCategories: CategoryItem[];
  posts: PostItem[];
  alternatives: AlternativeItem[];
  heroIcons: AppItem[];
}

export function sortAppsByBadgeAndNewest(apps: AppItem[]): AppItem[] {
  return [...apps].sort((a, b) => {
    const badgeOrder = Number(Boolean(b.isVerified)) - Number(Boolean(a.isVerified));
    if (badgeOrder !== 0) return badgeOrder;

    const aCreatedAt = Date.parse(a.createdAt);
    const bCreatedAt = Date.parse(b.createdAt);
    const aTimestamp = Number.isFinite(aCreatedAt) ? aCreatedAt : 0;
    const bTimestamp = Number.isFinite(bCreatedAt) ? bCreatedAt : 0;
    return bTimestamp - aTimestamp;
  });
}

export function sortAppsByDofollowAndNewest(apps: AppItem[]): AppItem[] {
  return [...apps].sort((a, b) => {
    const aHasDofollow = Boolean(a.isVerified || a.hasPaidBacklink);
    const bHasDofollow = Boolean(b.isVerified || b.hasPaidBacklink);
    if (aHasDofollow !== bHasDofollow) return Number(bHasDofollow) - Number(aHasDofollow);

    const aCreatedAt = Date.parse(a.createdAt);
    const bCreatedAt = Date.parse(b.createdAt);
    const aTimestamp = Number.isFinite(aCreatedAt) ? aCreatedAt : 0;
    const bTimestamp = Number.isFinite(bCreatedAt) ? bCreatedAt : 0;
    return bTimestamp - aTimestamp;
  });
}

export function appWebsiteRel(
  app: Pick<AppItem, "isVerified" | "hasPaidBacklink">,
): string {
  if (app.isVerified) return "noopener noreferrer";
  if (app.hasPaidBacklink) return "noopener noreferrer sponsored";
  return "noopener noreferrer nofollow";
}

export function pricingText(app: Pick<AppItem, "pricing" | "priceLabel">): string {
  if (app.priceLabel) return app.priceLabel;
  if (app.pricing === "free") return "Free";
  if (app.pricing === "freemium") return "Freemium";
  return "Paid";
}

export function dealCodeFor(slug: string, badge?: string): string {
  if (badge && /100% off/i.test(badge)) return "FREE100";
  const prefix = slug.replace(/[^a-z0-9]/gi, "").slice(0, 6).toUpperCase();
  return `${prefix || "MAC"}DEAL`;
}
