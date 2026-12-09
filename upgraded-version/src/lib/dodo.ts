import { createHmac, timingSafeEqual } from "node:crypto";

export type LaunchPlan = "week" | "month" | "three-months";

export const LAUNCH_PLANS: Record<
  LaunchPlan,
  { label: string; price: string; days: number; envKey: string }
> = {
  week: { label: "Week launch", price: "$7", days: 7, envKey: "DODO_PRODUCT_ID_WEEK" },
  month: { label: "Month launch", price: "$25", days: 30, envKey: "DODO_PRODUCT_ID_MONTH" },
  "three-months": {
    label: "Three-month launch",
    price: "$70",
    days: 90,
    envKey: "DODO_PRODUCT_ID_THREE_MONTHS",
  },
};

export function dodoBase() {
  return process.env.DODO_PAYMENTS_ENVIRONMENT === "live_mode"
    ? "https://live.dodopayments.com"
    : "https://test.dodopayments.com";
}

export function getDodoProductId(plan: LaunchPlan): string | null {
  const specific = process.env[LAUNCH_PLANS[plan].envKey]?.trim();
  return (
    specific ||
    process.env.DODO_PRODUCT_ID_FEATURED?.trim() ||
    process.env.DODO_PRODUCT_ID?.trim() ||
    null
  );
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
  plan: LaunchPlan;
  startDate: string;
  email: string;
  name: string;
  returnUrl: string;
  mlVisitorId: string;
  mlSessionId: string;
}) {
  const apiKey = process.env.DODO_PAYMENTS_API_KEY?.trim();
  const productId = getDodoProductId(input.plan);
  if (!apiKey || !productId) {
    throw new Error(
      "Dodo Payments is not configured yet. Add DODO_PAYMENTS_API_KEY and DODO_PRODUCT_ID_FEATURED (or plan-specific IDs) to .env.local.",
    );
  }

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
        app_id: input.appId,
        app_name: input.appName,
        plan: input.plan,
        start_date: input.startDate,
        days: String(LAUNCH_PLANS[input.plan].days),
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
