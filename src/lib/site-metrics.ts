import { createSupabasePublicClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import {
  DEFAULT_PROMO_OFFER,
  normalizePromoOffer,
  type PromoOfferConfig,
} from "@/lib/promo-offer";

export { DEFAULT_PROMO_OFFER, applyPromoDiscountCents, getPromoDiscountPercent } from "@/lib/promo-offer";
export type { PromoOfferConfig } from "@/lib/promo-offer";

const DR_KEY = "domain_rating";
const PROMO_KEY = "promo_offer";
const WINDOWS_APPS_KEY = "windows_apps";
const DEFAULT_DR = 17;

export interface WindowsAppItem {
  id: string;
  name: string;
  url: string;
  tagline: string;
}

function normalizeWindowsApps(raw: unknown): WindowsAppItem[] {
  if (!Array.isArray(raw)) return [];
  const items: WindowsAppItem[] = [];
  for (const entry of raw) {
    if (!entry || typeof entry !== "object") continue;
    const obj = entry as Record<string, unknown>;
    const name = typeof obj.name === "string" ? obj.name.trim() : "";
    const url = typeof obj.url === "string" ? obj.url.trim() : "";
    const tagline = typeof obj.tagline === "string" ? obj.tagline.trim() : "";
    if (!name || !url) continue;
    if (!/^https?:\/\//i.test(url)) continue;
    items.push({
      id: typeof obj.id === "string" && obj.id.trim() ? obj.id.trim() : `${name}-${items.length}`,
      name: name.slice(0, 60),
      url: url.slice(0, 300),
      tagline: tagline.slice(0, 100),
    });
  }
  return items.slice(0, 4);
}

export async function getDomainRating(): Promise<number> {
  try {
    const supabase = createSupabasePublicClient();
    if (!supabase) return DEFAULT_DR;

    const { data } = await supabase
      .from("site_metrics")
      .select("value_int")
      .eq("key", DR_KEY)
      .maybeSingle();

    return typeof data?.value_int === "number" ? data.value_int : DEFAULT_DR;
  } catch {
    return DEFAULT_DR;
  }
}

export async function setDomainRating(dr: number): Promise<number> {
  const clamped = Math.max(0, Math.min(100, Math.round(dr)));
  const client = createSupabaseServiceClient() ?? createSupabasePublicClient();
  if (!client) {
    throw new Error("Supabase is not configured.");
  }

  const { error } = await client.from("site_metrics").upsert(
    {
      key: DR_KEY,
      value_int: clamped,
      source: "admin",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" },
  );

  if (error) {
    throw new Error(error.message);
  }

  return clamped;
}

export async function getPromoOffer(): Promise<PromoOfferConfig> {
  try {
    const supabase = createSupabasePublicClient();
    if (!supabase) return DEFAULT_PROMO_OFFER;

    const { data } = await supabase
      .from("site_metrics")
      .select("value_json")
      .eq("key", PROMO_KEY)
      .maybeSingle();

    return normalizePromoOffer(data?.value_json);
  } catch {
    return DEFAULT_PROMO_OFFER;
  }
}

export async function setPromoOffer(input: Partial<PromoOfferConfig>): Promise<PromoOfferConfig> {
  const client = createSupabaseServiceClient() ?? createSupabasePublicClient();
  if (!client) {
    throw new Error("Supabase is not configured.");
  }

  const normalized = normalizePromoOffer(input);
  const { error } = await client.from("site_metrics").upsert(
    {
      key: PROMO_KEY,
      value_int: normalized.enabled ? 1 : 0,
      value_json: normalized,
      source: "admin",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" },
  );

  if (error) {
    throw new Error(error.message);
  }

  return normalized;
}

export async function getWindowsApps(): Promise<WindowsAppItem[]> {
  try {
    const supabase = createSupabasePublicClient();
    if (!supabase) return [];

    const { data } = await supabase
      .from("site_metrics")
      .select("value_json")
      .eq("key", WINDOWS_APPS_KEY)
      .maybeSingle();

    return normalizeWindowsApps(data?.value_json);
  } catch {
    return [];
  }
}

export async function setWindowsApps(input: unknown): Promise<WindowsAppItem[]> {
  const client = createSupabaseServiceClient() ?? createSupabasePublicClient();
  if (!client) {
    throw new Error("Supabase is not configured.");
  }

  const normalized = normalizeWindowsApps(input);
  const { error } = await client.from("site_metrics").upsert(
    {
      key: WINDOWS_APPS_KEY,
      value_int: normalized.length,
      value_json: normalized,
      source: "admin",
      updated_at: new Date().toISOString(),
    },
    { onConflict: "key" },
  );

  if (error) {
    throw new Error(error.message);
  }

  return normalized;
}
