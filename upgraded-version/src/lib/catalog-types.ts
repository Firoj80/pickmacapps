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

export function pricingText(app: AppItem): string {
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
