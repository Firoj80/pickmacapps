export interface PromoOfferConfig {
  enabled: boolean;
  badge: string;
  bannerText: string;
  ctaLabel: string;
  offerName: string;
  couponCode: string;
  discountText: string;
  discountPercent?: number;
}

export const DEFAULT_PROMO_OFFER: PromoOfferConfig = {
  enabled: false,
  badge: "Limited offer",
  bannerText: "Save on featured Mac app launches",
  ctaLabel: "See pricing",
  offerName: "Featured Launch Offer",
  couponCode: "LAUNCH20",
  discountText: "20% off",
  discountPercent: 20,
};

export function parsePercentFromText(text: string): number {
  const m = text.match(/(\d{1,3})\s*%/);
  if (!m) return 0;
  const n = Number(m[1]);
  return Number.isFinite(n) ? Math.max(0, Math.min(100, Math.round(n))) : 0;
}

export function getPromoDiscountPercent(offer?: PromoOfferConfig | null): number {
  if (!offer?.enabled) return 0;
  if (typeof offer.discountPercent === "number" && Number.isFinite(offer.discountPercent)) {
    return Math.max(0, Math.min(100, Math.round(offer.discountPercent)));
  }
  return parsePercentFromText(offer.discountText || "");
}

export function applyPromoDiscountCents(
  priceCents: number,
  offer?: PromoOfferConfig | null,
): { originalCents: number; finalCents: number; discountPercent: number } {
  const pct = getPromoDiscountPercent(offer);
  if (pct <= 0) {
    return { originalCents: priceCents, finalCents: priceCents, discountPercent: 0 };
  }
  const finalCents = Math.max(0, Math.round((priceCents * (100 - pct)) / 100));
  return { originalCents: priceCents, finalCents, discountPercent: pct };
}

export function normalizePromoOffer(raw: unknown): PromoOfferConfig {
  if (!raw || typeof raw !== "object") return DEFAULT_PROMO_OFFER;
  const obj = raw as Record<string, unknown>;
  const discountText = String(obj.discountText ?? DEFAULT_PROMO_OFFER.discountText).trim();
  const rawPct =
    typeof obj.discountPercent === "number" && Number.isFinite(obj.discountPercent)
      ? obj.discountPercent
      : parsePercentFromText(discountText);
  return {
    enabled: Boolean(obj.enabled),
    badge: String(obj.badge ?? DEFAULT_PROMO_OFFER.badge).trim(),
    bannerText: String(obj.bannerText ?? DEFAULT_PROMO_OFFER.bannerText).trim(),
    ctaLabel: String(obj.ctaLabel ?? DEFAULT_PROMO_OFFER.ctaLabel).trim() || "See pricing",
    offerName: String(obj.offerName ?? DEFAULT_PROMO_OFFER.offerName).trim(),
    couponCode: String(obj.couponCode ?? DEFAULT_PROMO_OFFER.couponCode).trim().toUpperCase(),
    discountText,
    discountPercent: Math.max(0, Math.min(100, Math.round(rawPct))),
  };
}
