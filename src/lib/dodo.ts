import { createHmac, timingSafeEqual } from "node:crypto";

export type LaunchPlan = "week" | "month";

export const LAUNCH_PLANS: Record<
  LaunchPlan,
  { label: string; days: number; envKey: string }
> = {
  week: { label: "Weekly Featured", days: 7, envKey: "DODO_PRODUCT_ID_WEEK" },
  month: { label: "Monthly Featured", days: 30, envKey: "DODO_PRODUCT_ID_MONTH" },
};

export function getNoBadgeProductId(): string {
  const id =
    process.env.DODO_PRODUCT_ID_NO_BADGE?.trim() ||
    process.env.DODO_PRODUCT_ID_FAST_TRACK?.trim() ||
    process.env.DODO_PRODUCT_ID_THREE_MONTHS?.trim() ||
    "";
  if (!id) {
    throw new Error("Missing Dodo product configuration: DODO_PRODUCT_ID_FAST_TRACK.");
  }
  return id;
}

export function getFastTrackProductId(): string {
  return getNoBadgeProductId();
}

export interface LaunchPlanPrice {
  plan: LaunchPlan;
  label: string;
  days: number;
  priceCents: number;
}

export function dodoBase() {
  return process.env.DODO_PAYMENTS_ENVIRONMENT === "live_mode"
    ? "https://live.dodopayments.com"
    : "https://test.dodopayments.com";
}

function getConfiguredPlanProductIds(): Record<LaunchPlan, string> {
  const ids: Record<LaunchPlan, string> = {
    week: process.env.DODO_PRODUCT_ID_WEEK?.trim() || "",
    month: process.env.DODO_PRODUCT_ID_MONTH?.trim() || "",
  };

  const missing = (Object.keys(LAUNCH_PLANS) as LaunchPlan[]).find((plan) => !ids[plan]);
  if (missing) {
    throw new Error(`Missing Dodo product configuration: ${LAUNCH_PLANS[missing].envKey}.`);
  }
  return ids;
}

export function getDodoProductId(plan: LaunchPlan): string {
  return getConfiguredPlanProductIds()[plan];
}

function getDodoApiKey(): string {
  const apiKey = process.env.DODO_PAYMENTS_API_KEY?.trim();
  if (!apiKey) throw new Error("DODO_PAYMENTS_API_KEY is not configured.");
  return apiKey;
}

async function dodoProductRequest(
  productId: string,
  init?: RequestInit,
): Promise<Record<string, unknown>> {
  const response = await fetch(`${dodoBase()}/products/${encodeURIComponent(productId)}`, {
    ...init,
    cache: "no-store",
    headers: {
      Authorization: `Bearer ${getDodoApiKey()}`,
      "Content-Type": "application/json",
      ...init?.headers,
    },
  });
  const result = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const message = typeof result.message === "string" ? result.message : "";
    throw new Error(message || `Dodo product request failed (${response.status}).`);
  }
  return result;
}

export interface VerifiedDodoPayment {
  paymentId: string;
  status: string;
  amountMinor: number;
  currency: string;
  paidAt: string;
  productIds: string[];
  metadata: Record<string, string>;
}

export async function getDodoPayment(paymentId: string): Promise<VerifiedDodoPayment> {
  const response = await fetch(
    `${dodoBase()}/payments/${encodeURIComponent(paymentId)}`,
    {
      cache: "no-store",
      headers: { Authorization: `Bearer ${getDodoApiKey()}` },
    },
  );
  const result = (await response.json().catch(() => ({}))) as Record<string, unknown>;
  if (!response.ok) {
    const message = typeof result.message === "string" ? result.message : "";
    throw new Error(message || `Dodo payment request failed (${response.status}).`);
  }

  const rawMetadata =
    result.metadata && typeof result.metadata === "object"
      ? (result.metadata as Record<string, unknown>)
      : {};
  const productIds = Array.isArray(result.product_cart)
    ? result.product_cart.flatMap((item) => {
        if (typeof item !== "object" || item === null) return [];
        const productId = (item as Record<string, unknown>).product_id;
        return typeof productId === "string" ? [productId] : [];
      })
    : [];
  const metadata = Object.fromEntries(
    Object.entries(rawMetadata).filter(
      (entry): entry is [string, string] => typeof entry[1] === "string",
    ),
  );
  const paymentIdFromResponse = result.payment_id;
  const amountMinor = result.total_amount;
  const currency = result.currency;
  const paidAt = result.created_at;

  if (
    paymentIdFromResponse !== paymentId ||
    typeof result.status !== "string" ||
    typeof amountMinor !== "number" ||
    !Number.isSafeInteger(amountMinor) ||
    amountMinor <= 0 ||
    typeof currency !== "string" ||
    typeof paidAt !== "string" ||
    !Number.isFinite(Date.parse(paidAt))
  ) {
    throw new Error("Dodo returned incomplete or invalid payment details.");
  }

  return {
    paymentId,
    status: result.status,
    amountMinor,
    currency,
    paidAt: new Date(paidAt).toISOString(),
    productIds,
    metadata,
  };
}

function getUsdPriceCents(product: Record<string, unknown>): number {
  const price =
    product.price && typeof product.price === "object"
      ? (product.price as Record<string, unknown>)
      : null;
  const amount = price?.price;
  const currency = price?.currency ?? product.currency;
  const priceType = price?.type;

  if (
    typeof amount !== "number" ||
    !Number.isSafeInteger(amount) ||
    amount <= 0 ||
    currency !== "USD" ||
    (priceType !== undefined && priceType !== "one_time_price")
  ) {
    throw new Error("Featured Dodo products must have a positive, one-time USD price.");
  }
  return amount;
}

export async function getNoBadgePrice(): Promise<{ priceCents: number }> {
  const product = await dodoProductRequest(getNoBadgeProductId());
  return { priceCents: getUsdPriceCents(product) };
}

export async function updateNoBadgePrice(priceCents: number): Promise<{ priceCents: number }> {
  if (!Number.isSafeInteger(priceCents) || priceCents <= 0) {
    throw new Error("Price must be a positive whole number of cents.");
  }

  const productId = getNoBadgeProductId();
  await dodoProductRequest(productId, {
    method: "PATCH",
    body: JSON.stringify({
      price: {
        type: "one_time_price",
        currency: "USD",
        price: priceCents,
      },
    }),
  });
  const product = await dodoProductRequest(productId);

  const actualPriceCents = getUsdPriceCents(product);
  if (actualPriceCents !== priceCents) {
    throw new Error("Dodo did not confirm the requested No-Badge price.");
  }

  return { priceCents: actualPriceCents };
}

export async function getFastTrackPrice(): Promise<{ priceCents: number }> {
  return getNoBadgePrice();
}

export async function updateFastTrackPrice(priceCents: number): Promise<{ priceCents: number }> {
  return updateNoBadgePrice(priceCents);
}

export async function getLaunchPlanPrices(): Promise<LaunchPlanPrice[]> {
  const ids = getConfiguredPlanProductIds();
  return Promise.all(
    (Object.keys(LAUNCH_PLANS) as LaunchPlan[]).map(async (plan) => {
      const product = await dodoProductRequest(ids[plan]);
      return {
        plan,
        label: LAUNCH_PLANS[plan].label,
        days: LAUNCH_PLANS[plan].days,
        priceCents: getUsdPriceCents(product),
      };
    }),
  );
}

export async function updateLaunchPlanPrice(
  plan: LaunchPlan,
  priceCents: number,
): Promise<LaunchPlanPrice> {
  if (!Number.isSafeInteger(priceCents) || priceCents <= 0) {
    throw new Error("Price must be a positive whole number of cents.");
  }

  const productId = getDodoProductId(plan);
  await dodoProductRequest(productId, {
    method: "PATCH",
    body: JSON.stringify({
      price: {
        type: "one_time_price",
        currency: "USD",
        price: priceCents,
      },
    }),
  });
  const product = await dodoProductRequest(productId);

  const actualPriceCents = getUsdPriceCents(product);
  if (actualPriceCents !== priceCents) {
    throw new Error("Dodo did not confirm the requested product price.");
  }

  return {
    plan,
    label: LAUNCH_PLANS[plan].label,
    days: LAUNCH_PLANS[plan].days,
    priceCents: actualPriceCents,
  };
}

function webhookKey(): Buffer | null {
  const raw = process.env.DODO_PAYMENTS_WEBHOOK_KEY?.trim() || "";
  if (!raw) return null;
  if (raw.startsWith("whsec_")) {
    return Buffer.from(raw.slice("whsec_".length), "base64");
  }
  return Buffer.from(raw);
}

export function verifyDodoSignature(input: {
  id: string;
  timestamp: string;
  signature: string;
  body: string;
}) {
  const key = webhookKey();
  if (!key || !input.id || !input.timestamp || !input.signature) return false;
  const ts = Number(input.timestamp);
  if (!Number.isFinite(ts) || Math.abs(Date.now() - ts * 1000) > 5 * 60 * 1000) {
    return false;
  }
  const expected = createHmac("sha256", key)
    .update(`${input.id}.${input.timestamp}.${input.body}`)
    .digest("base64");

  return input.signature
    .split(" ")
    .map((p) => p.trim())
    .some((part) => {
      const value = part.startsWith("v1,") ? part.slice(3) : part;
      const left = Buffer.from(value);
      const right = Buffer.from(expected);
      return left.length === right.length && timingSafeEqual(left, right);
    });
}

export async function createLaunchCheckout(input: {
  appId: string;
  appName: string;
  userId: string;
  plan: LaunchPlan;
  startDate: string;
  email: string;
  name: string;
  returnUrl: string;
  mlVisitorId: string;
  mlSessionId: string;
  discountCode?: string;
}) {
  const apiKey = getDodoApiKey();
  const productId = getDodoProductId(input.plan);
  const cleanDiscountCode = input.discountCode?.trim();

  const res = await fetch(`${dodoBase()}/checkouts`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      product_cart: [{ product_id: productId, quantity: 1 }],
      customer: { email: input.email, name: input.name },
      return_url: input.returnUrl,
      ...(cleanDiscountCode ? { discount_code: cleanDiscountCode } : {}),
      metadata: {
        app_id: input.appId,
        app_name: input.appName,
        user_id: input.userId,
        plan: input.plan,
        product_id: productId,
        start_date: input.startDate,
        days: String(LAUNCH_PLANS[input.plan].days),
        discount_code: cleanDiscountCode ?? "",
        ml_visitor_id: input.mlVisitorId,
        ml_session_id: input.mlSessionId,
      },
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    checkout_url?: string;
    message?: string;
  };
  if (!res.ok || !data.checkout_url) {
    throw new Error(data.message || "Failed to create Dodo checkout session.");
  }
  return data.checkout_url;
}

export async function createNoBadgeCheckout(input: {
  targetType: "submission" | "app";
  targetId: string;
  appName: string;
  userId: string;
  email: string;
  name: string;
  returnUrl: string;
  mlVisitorId: string;
  mlSessionId: string;
}): Promise<string> {
  const apiKey = getDodoApiKey();
  const productId = getNoBadgeProductId();

  const res = await fetch(`${dodoBase()}/checkouts`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      product_cart: [{ product_id: productId, quantity: 1 }],
      customer: { email: input.email, name: input.name },
      return_url: input.returnUrl,
      metadata: {
        flow: "no_badge",
        target_type: input.targetType,
        app_id: input.targetId,
        app_name: input.appName,
        user_id: input.userId,
        product_id: productId,
        ml_visitor_id: input.mlVisitorId,
        ml_session_id: input.mlSessionId,
      },
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    checkout_url?: string;
    message?: string;
  };
  if (!res.ok || !data.checkout_url) {
    throw new Error(data.message || "Failed to create No-Badge checkout session.");
  }
  return data.checkout_url;
}

export async function createFastTrackCheckout(input: {
  submissionId: string;
  appName: string;
  userId: string;
  email: string;
  name: string;
  returnUrl: string;
  mlVisitorId: string;
  mlSessionId: string;
}): Promise<string> {
  const apiKey = getDodoApiKey();
  const productId = getFastTrackProductId();

  const res = await fetch(`${dodoBase()}/checkouts`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      product_cart: [{ product_id: productId, quantity: 1 }],
      customer: { email: input.email, name: input.name },
      return_url: input.returnUrl,
      metadata: {
        flow: "fast_track",
        app_id: input.submissionId,
        app_name: input.appName,
        user_id: input.userId,
        product_id: productId,
        ml_visitor_id: input.mlVisitorId,
        ml_session_id: input.mlSessionId,
      },
    }),
  });

  const data = (await res.json().catch(() => ({}))) as {
    checkout_url?: string;
    message?: string;
  };
  if (!res.ok || !data.checkout_url) {
    throw new Error(data.message || "Failed to create Fast Track checkout session.");
  }
  return data.checkout_url;
}
