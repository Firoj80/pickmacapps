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
const DEFAULT_DR = 17;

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
