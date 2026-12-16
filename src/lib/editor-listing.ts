import type { SupabaseClient, User } from "@supabase/supabase-js";
import { isUuid } from "@/lib/claims";
import { normalizeToMacBaseSlug } from "@/lib/categories-data";
import { getListingAccess, isLiveListing, type ListingAccess } from "@/lib/listing-access";
import type { DraftListingData } from "@/components/draft-editor";

function stringList(value: unknown): string[] {
  return Array.isArray(value) ? value.map(String).filter(Boolean) : [];
}

function normalizePricing(value: unknown): DraftListingData["pricing"] {
  return ["free", "freemium", "paid", "subscription"].includes(String(value))
    ? (String(value) as DraftListingData["pricing"])
    : "free";
}

function dateOnly(value: unknown): string {
  const raw = String(value || "");
  return /^\d{4}-\d{2}-\d{2}/.test(raw) ? raw.slice(0, 10) : "";
}

export interface EditorListing {
  initial: DraftListingData;
  access: ListingAccess;
}

/**
 * Loads any listing (draft/pending submission, approved, claimed, or
 * admin-managed app) as DraftEditor data. Live apps are read from the
 * `apps` row, drafts from `submissions`; approved differs only in status.
 * Returns null when neither row exists for the id.
 */
export async function loadEditorListing(
  db: SupabaseClient,
  user: User,
  idOrSlug: string,
  profileName?: string,
): Promise<EditorListing | null> {
  let row: Record<string, unknown> | null = null;
  let app: Record<string, unknown> | null = null;

  if (isUuid(idOrSlug)) {
    const [{ data: subRow }, { data: appRow }] = await Promise.all([
      db.from("submissions").select("*").eq("id", idOrSlug).maybeSingle(),
      db.from("apps").select("*").eq("id", idOrSlug).maybeSingle(),
    ]);
    row = subRow;
    app = appRow;
  } else {
    const { data: appRow } = await db
      .from("apps")
      .select("*")
      .eq("slug", idOrSlug)
      .maybeSingle();
    app = appRow;
    if (appRow?.id) {
      const { data: subRow } = await db
        .from("submissions")
        .select("*")
        .eq("id", String(appRow.id))
        .maybeSingle();
      row = subRow;
    }
  }

  if (!row && !app) {
    return null;
  }

  const access = getListingAccess(user, row, app);
  const live = isLiveListing(row, app);
  const fromApp = Boolean(app) && (!row || live || access.ownsApp);

  let initial: DraftListingData;

  if (fromApp && app) {
    const gallery = stringList(app.gallery_images);
    initial = {
      id: String(app.id),
      appName: String(app.name || ""),
      tagline: String(app.tagline || ""),
      description: String(app.description || ""),
      developerName: String(app.developer_name || profileName || ""),
      icon: String(app.icon || ""),
      screenshots: gallery.length > 0 ? gallery : stringList(app.screenshots),
      videoUrl: String(app.youtube_url || ""),
      website: String(app.website || ""),
      macAppStoreUrl: String(app.mac_app_store_url || ""),
      trialUrl: String(app.trial_url || ""),
      notarized: Boolean(app.notarized),
      pricing: normalizePricing(app.pricing),
      priceLabel: String(app.price_label || ""),
      trialDuration: String(app.trial_duration || ""),
      macosVersion: String(app.macos_version || "macOS 14 Sonoma or later"),
      appleSilicon: app.apple_silicon !== false,
      languages: stringList(app.languages),
      isOpenSource: Boolean(app.is_open_source),
      isOffline: Boolean(app.is_offline),
      category: normalizeToMacBaseSlug(String(app.category || "productivity")),
      secondaryCategories: stringList(app.secondary_categories),
      alternatives: stringList(app.alternatives),
      socialLinks:
        typeof app.social_links === "object" && app.social_links
          ? (app.social_links as Record<string, string>)
          : {},
      dealOffer: String(app.deal_badge || ""),
      dealCode: String(app.deal_code || ""),
      dealEndsAt: dateOnly(app.deal_ends_at),
      status: "approved",
      badgeOk: Boolean(row?.badge_ok || app.check_badge || app.is_verified),
    };
  } else if (row) {
    initial = {
      id: String(row.id),
      appName: String(row.app_name || ""),
      tagline: String(row.tagline || ""),
      description: String(row.description || ""),
      developerName: String(row.developer_name || profileName || ""),
      icon: String(row.icon || ""),
      screenshots: stringList(row.screenshots),
      videoUrl: String(row.video_url || ""),
      website: String(row.website || ""),
      macAppStoreUrl: String(row.mac_app_store_url || ""),
      trialUrl: String(row.trial_url || ""),
      notarized: Boolean(row.notarized),
      pricing: normalizePricing(row.pricing),
      priceLabel: String(row.price_label || ""),
      trialDuration: String(row.trial_duration || ""),
      macosVersion: String(row.macos_version || "macOS 14 Sonoma or later"),
      appleSilicon: row.apple_silicon !== false,
      languages: stringList(row.languages),
      isOpenSource: Boolean(row.is_open_source),
      isOffline: Boolean(row.is_offline),
      category: String(row.category || "productivity"),
      secondaryCategories: stringList(row.secondary_categories),
      alternatives: stringList(row.alternatives),
      socialLinks:
        typeof row.social_links === "object" && row.social_links
          ? (row.social_links as Record<string, string>)
          : {},
      dealOffer: String(row.deal_offer || ""),
      dealCode: String(row.deal_code || ""),
      dealEndsAt: dateOnly(row.deal_ends_at),
      status: String(row.status || "draft"),
      badgeOk: Boolean(row.badge_ok),
    };
  } else {
    return null;
  }

  return { initial, access };
}
