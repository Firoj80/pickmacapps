import { NextResponse } from "next/server";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { ALL_CATEGORIES, CATEGORY_MAP } from "@/lib/categories-data";
import { checkBadgeOnWebsite } from "@/lib/badge-check";
import {
  createLaunchCheckout,
  createNoBadgeCheckout,
  getLaunchPlanPrices,
  getNoBadgePrice,
  LAUNCH_PLANS,
} from "@/lib/dodo";
import { getFeaturedSlotAvailability } from "@/lib/featured-slots";
import { FREE_QUEUE_DAILY_LIMIT, getNextFreeSlotInfo, repackFreeQueue } from "@/lib/free-queue";
import { notifySubmissionPending } from "@/lib/telegram";

const PROTOCOL_VERSION = "2024-11-05";

function buildBadgeSnippets(appName: string) {
  const slug =
    appName
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "") || "app";
  const light = `<a href="https://pickmacapps.store/apps/${slug}?ref=badge" target="_blank" rel="noopener">\n  <img src="https://pickmacapps.store/badge/featured-on-pickmacapps.svg" alt="${appName || "App"} is featured on PickMacApps" height="54" style="height:54px;width:auto">\n</a>`;
  const dark = `<a href="https://pickmacapps.store/apps/${slug}?ref=badge" target="_blank" rel="noopener">\n  <img src="https://pickmacapps.store/badge/featured-on-pickmacapps-dark.svg" alt="${appName || "App"} is featured on PickMacApps" height="54" style="height:54px;width:auto">\n</a>`;
  return { light, dark };
}

const TOOLS = [
  {
    name: "list_categories",
    description: "List all valid PickMacApps category slugs and names.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "get_submission_options",
    description:
      "Get all 4 PickMacApps submission plans with live prices, queue dates, and slot availability: Free ($0, requires verified dofollow badge, 3/day queue), Badge Removal ($2 one-time, skip badge forever), Weekly Featured ($7 / 7 days, 3-slot cap, appears everywhere together, permanently badge-exempt), and Monthly Featured (30 days, 3-slot cap, appears everywhere together + social/newsletter/Medium, permanently badge-exempt). ALWAYS call this BEFORE submit_app and ask the user which plan they choose.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "submit_app",
    description:
      "Submit a native macOS app to PickMacApps on behalf of the authenticated developer. ALWAYS call get_submission_options first and ask which submission_tier the user prefers: 'free' (requires verified dofollow badge on their site), 'no_badge' (one-time Badge Removal checkout link), 'week' (Weekly Featured checkout link, 7 days), or 'month' (Monthly Featured checkout link, 30 days).",
    inputSchema: {
      type: "object",
      required: ["app_name", "website", "tagline", "description"],
      properties: {
        app_name: { type: "string", description: "Official name of the Mac app" },
        website: { type: "string", description: "App website, Mac App Store, or GitHub URL" },
        tagline: { type: "string", description: "Short one-line pitch (max 120 chars)" },
        description: { type: "string", description: "Detailed overview of what the app does" },
        category: {
          type: "string",
          description: "Category slug from list_categories (default: productivity)",
        },
        pricing: {
          type: "string",
          enum: ["free", "freemium", "paid", "subscription"],
          description: "Pricing model",
        },
        submission_tier: {
          type: "string",
          enum: ["free", "no_badge", "week", "month"],
          description:
            "Submission plan chosen by the user: 'free' ($0, verified dofollow badge required), 'no_badge' (one-time Badge Removal checkout URL), 'week' (7-day Weekly Featured checkout URL), or 'month' (30-day Monthly Featured checkout URL).",
        },
        icon: { type: "string", description: "Optional HTTPS URL to the app icon" },
        demo: { type: "string", description: "Optional HTTPS URL to a screenshot or preview" },
      },
      additionalProperties: false,
    },
  },
];

const CORS_HEADERS = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, Mcp-Session-Id",
};

function rpcResult(id: unknown, result: unknown) {
  return NextResponse.json({ jsonrpc: "2.0", id: id ?? null, result }, { headers: CORS_HEADERS });
}

function rpcError(id: unknown, code: number, message: string, status = 200) {
  return NextResponse.json(
    { jsonrpc: "2.0", id: id ?? null, error: { code, message } },
    { status, headers: CORS_HEADERS },
  );
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function DELETE() {
  return new NextResponse(null, { status: 204, headers: CORS_HEADERS });
}

export async function GET(
  _req: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const supabase = createSupabasePublicClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const { data } = await supabase.rpc("verify_mcp_token", { p_token: token });
  const rows = Array.isArray(data) ? data : [];
  if (rows.length === 0) {
    return NextResponse.json({ error: "Invalid or revoked MCP link." }, { status: 401 });
  }

  return NextResponse.json(
    {
      server: "pickmacapps-mcp",
      version: "2.0.0",
      protocolVersion: PROTOCOL_VERSION,
      username: rows[0].username ?? null,
      tools: TOOLS.map((t) => t.name),
    },
    { headers: CORS_HEADERS },
  );
}

export async function POST(
  request: Request,
  context: { params: Promise<{ token: string }> },
) {
  const { token } = await context.params;
  const supabase = createSupabasePublicClient();
  if (!supabase) {
    return rpcError(null, -32603, "Supabase not configured", 500);
  }

  const { data: verified } = await supabase.rpc("verify_mcp_token", { p_token: token });
  const userRows = Array.isArray(verified) ? verified : [];
  if (userRows.length === 0) {
    return rpcError(null, -32001, "Invalid or revoked MCP link.", 401);
  }

  let body: { id?: unknown; method?: string; params?: Record<string, unknown> };
  try {
    body = await request.json();
  } catch {
    return rpcError(null, -32700, "Parse error", 400);
  }

  const { id, method, params } = body;

  if (method === "initialize") {
    return rpcResult(id, {
      protocolVersion: PROTOCOL_VERSION,
      capabilities: { tools: {} },
      serverInfo: { name: "pickmacapps-mcp", version: "2.0.0" },
    });
  }

  if (method === "notifications/initialized" || method === "notifications/cancelled") {
    return new NextResponse(null, { status: 202, headers: CORS_HEADERS });
  }

  if (method === "ping") {
    return rpcResult(id, {});
  }

  if (method === "tools/list") {
    return rpcResult(id, { tools: TOOLS });
  }

  if (method === "tools/call") {
    const toolName = String(params?.name || "");
    const args = (params?.arguments ?? {}) as Record<string, unknown>;

    if (toolName === "list_categories") {
      return rpcResult(id, {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              ALL_CATEGORIES.map((c) => ({ slug: c.slug, name: c.name })),
              null,
              2,
            ),
          },
        ],
      });
    }

    if (toolName === "get_submission_options") {
      const db = createSupabaseServiceClient() ?? supabase;
      const [slotInfo, noBadgePrice, launchPrices, weekSlots, monthSlots] = await Promise.all([
        getNextFreeSlotInfo(db).catch(() => null),
        getNoBadgePrice().catch(() => null),
        getLaunchPlanPrices().catch(() => []),
        getFeaturedSlotAvailability(db, undefined, "week").catch(() => null),
        getFeaturedSlotAvailability(db, undefined, "month").catch(() => null),
      ]);

      const noBadgeUsd = noBadgePrice ? Math.round(noBadgePrice.priceCents / 100) : 2;
      const weekPrice = launchPrices.find((p) => p.plan === "week");
      const monthPrice = launchPrices.find((p) => p.plan === "month");
      const weekUsd = weekPrice ? Math.round(weekPrice.priceCents / 100) : 7;
      const monthUsd = monthPrice ? Math.round(monthPrice.priceCents / 100) : null;

      const payload = {
        plans: {
          free: {
            submission_tier: "free",
            priceLabel: "$0 (dofollow badge required)",
            badgeRequired: true,
            dailyLimit: FREE_QUEUE_DAILY_LIMIT,
            nextDate: slotInfo?.nextDate ?? null,
            nextDateLabel: slotInfo?.nextDateLabel ?? null,
            note: `Free listing requires a verified dofollow PickMacApps badge on the app's website (no rel="nofollow"). Published in our ${FREE_QUEUE_DAILY_LIMIT}/day UTC queue.${slotInfo ? ` Next available publish date: ${slotInfo.nextDateLabel}.` : ""}`,
          },
          no_badge: {
            submission_tier: "no_badge",
            priceUsd: noBadgeUsd,
            priceLabel: `$${noBadgeUsd} one-time`,
            badgeRequired: false,
            dailyLimit: FREE_QUEUE_DAILY_LIMIT,
            note: `Skip the badge requirement permanently and join the ${FREE_QUEUE_DAILY_LIMIT}/day UTC queue. One-time payment.`,
          },
          week: {
            submission_tier: "week",
            priceUsd: weekUsd,
            priceLabel: `$${weekUsd} / 7 days`,
            badgeRequired: false,
            durationDays: 7,
            openNowCount: weekSlots?.openNowCount ?? null,
            nextAvailableLabel: weekSlots?.nextAvailableLabel ?? null,
            benefits: [
              "Featured everywhere together (Homepage Hero, /apps top row, App pages & Blog sidebars)",
              "Dedicated 3-slot Weekly cap",
              "Golden badge + dofollow backlink + full dashboard analytics",
              "Auto-approved on payment & permanently badge-exempt even after expiry",
            ],
          },
          month: {
            submission_tier: "month",
            priceUsd: monthUsd,
            priceLabel: monthUsd !== null ? `$${monthUsd} / 30 days` : "Monthly one-time",
            badgeRequired: false,
            durationDays: 30,
            openNowCount: monthSlots?.openNowCount ?? null,
            nextAvailableLabel: monthSlots?.nextAvailableLabel ?? null,
            benefits: [
              "Featured everywhere together (Homepage Hero, /apps top row, App pages & Blog sidebars)",
              "Dedicated 3-slot Monthly cap",
              "Golden badge + dofollow backlink + full dashboard analytics",
              "X & Threads shoutout, newsletter feature & Medium mention",
              "Auto-approved on payment & permanently badge-exempt even after expiry",
            ],
          },
        },
        badgeSnippetTemplate: buildBadgeSnippets("YourApp"),
        instruction:
          "Before calling submit_app, show the user all 4 options: Free ($0, requires verified dofollow badge, 3/day queue), Badge Removal ($" +
          noBadgeUsd +
          " one-time, skip badge forever), Weekly Featured ($" +
          weekUsd +
          " / 7 days, everywhere together, 3 slots), and Monthly Featured (" +
          (monthUsd !== null ? `$${monthUsd} / 30 days` : "monthly") +
          ", everywhere together + social/newsletter/Medium, 3 slots). Ask which submission_tier they choose.",
      };

      return rpcResult(id, {
        content: [{ type: "text", text: JSON.stringify(payload, null, 2) }],
      });
    }

    if (toolName === "submit_app") {
      const appName = String(args.app_name || "").trim();
      const website = String(args.website || "").trim();
      const tagline = String(args.tagline || "").trim();
      const description = String(args.description || "").trim();
      const categorySlug = String(args.category || "productivity").trim();
      const categoryName = CATEGORY_MAP.get(categorySlug)?.name ?? "Productivity";
      const pricing = String(args.pricing || "free").trim();
      const rawTier = String(args.submission_tier || "free").trim();
      const submissionTier =
        rawTier === "no_badge" || rawTier === "week" || rawTier === "month"
          ? rawTier
          : "free";
      const icon = String(args.icon || "").trim();
      const demo = String(args.demo || "").trim();

      if (!appName || !website || !tagline || !description) {
        return rpcResult(id, {
          isError: true,
          content: [
            {
              type: "text",
              text: "Missing required fields: app_name, website, tagline, and description are all required.",
            },
          ],
        });
      }

      // Free tier requires a verified dofollow PickMacApps badge before accepting submission.
      if (submissionTier === "free") {
        const badgeCheck = await checkBadgeOnWebsite(website);
        if (!badgeCheck.found) {
          const snippets = buildBadgeSnippets(appName);
          return rpcResult(id, {
            isError: true,
            content: [
              {
                type: "text",
                text: JSON.stringify(
                  {
                    error: badgeCheck.reachable
                      ? `No verified dofollow PickMacApps badge link found on ${website}. Free submissions require the badge without rel="nofollow".`
                      : `Could not reach ${website} to verify the PickMacApps badge.`,
                    options: [
                      "Add one of the HTML badge snippets below to your website, then call submit_app again with submission_tier: 'free'.",
                      "Or call submit_app with submission_tier: 'no_badge' to get a one-time Badge Removal checkout link.",
                      "Or call submit_app with submission_tier: 'week' or 'month' for Featured (no badge required ever).",
                    ],
                    badgeSnippets: snippets,
                  },
                  null,
                  2,
                ),
              },
            ],
          });
        }
      }

      const { data: subData, error: subErr } = await supabase.rpc(
        "create_submission_via_mcp",
        {
          p_token: token,
          p_app_name: appName,
          p_website: website,
          p_tagline: tagline,
          p_description: description,
          p_category: CATEGORY_MAP.has(categorySlug) ? categorySlug : "productivity",
          p_category_name: categoryName,
          p_pricing: pricing,
          p_icon: icon,
          p_demo: demo,
        },
      );

      if (subErr) {
        return rpcResult(id, {
          isError: true,
          content: [{ type: "text", text: `Submission failed: ${subErr.message}` }],
        });
      }

      const row = Array.isArray(subData) ? subData[0] : subData;
      const submissionId = row?.submission_id ? String(row.submission_id) : "";
      const db = createSupabaseServiceClient() ?? supabase;
      const origin = new URL(request.url).origin;
      const owner = userRows[0] as { user_id?: string; email?: string; username?: string };

      if (submissionTier === "no_badge" && submissionId) {
        // Keep submission as draft until Dodo payment succeeds.
        await db
          .from("submissions")
          .update({ status: "draft", updated_at: new Date().toISOString() })
          .eq("id", submissionId);

        try {
          const checkoutUrl = await createNoBadgeCheckout({
            targetType: "submission",
            targetId: submissionId,
            appName,
            userId: String(owner.user_id || ""),
            email: String(owner.email || ""),
            name: String(owner.username || owner.email?.split("@")[0] || "Developer"),
            returnUrl: `${origin}/submit/${submissionId}?payment=return&plan=no_badge`,
            mlVisitorId: "",
            mlSessionId: "",
          });
          return rpcResult(id, {
            content: [
              {
                type: "text",
                text: `Saved "${appName}" as a draft (id: ${submissionId}). Share this one-time Badge Removal checkout link with the user. Once paid, the app will automatically enter the ${FREE_QUEUE_DAILY_LIMIT}/day queue with no badge required:\n${checkoutUrl}`,
              },
            ],
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Unable to create Badge Removal checkout.";
          return rpcResult(id, {
            isError: true,
            content: [
              {
                type: "text",
                text: `Submission "${appName}" saved as draft (id: ${submissionId}), but checkout failed: ${msg}`,
              },
            ],
          });
        }
      }

      if ((submissionTier === "week" || submissionTier === "month") && submissionId) {
        // Keep submission as draft until Dodo payment succeeds.
        await db
          .from("submissions")
          .update({ status: "draft", updated_at: new Date().toISOString() })
          .eq("id", submissionId);

        try {
          const slotAvailability = await getFeaturedSlotAvailability(db, submissionId, submissionTier);
          const startDate = slotAvailability.nextAvailableDate || new Date().toISOString().slice(0, 10);
          const checkoutUrl = await createLaunchCheckout({
            appId: submissionId,
            appName,
            userId: String(owner.user_id || ""),
            plan: submissionTier,
            startDate,
            email: String(owner.email || ""),
            name: String(owner.username || owner.email?.split("@")[0] || "Developer"),
            returnUrl: `${origin}/submit/${submissionId}?payment=return&plan=${submissionTier}`,
            mlVisitorId: "",
            mlSessionId: "",
          });
          return rpcResult(id, {
            content: [
              {
                type: "text",
                text: `Saved "${appName}" as a draft (id: ${submissionId}). Share this ${LAUNCH_PLANS[submissionTier].label} (${LAUNCH_PLANS[submissionTier].days} days, starts ${startDate}) checkout link with the user. Once paid, the app auto-approves, appears everywhere together with a Golden badge, and is permanently badge-exempt:\n${checkoutUrl}`,
              },
            ],
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Unable to create Featured checkout.";
          return rpcResult(id, {
            isError: true,
            content: [
              {
                type: "text",
                text: `Submission "${appName}" saved as draft (id: ${submissionId}), but Featured checkout failed: ${msg}`,
              },
            ],
          });
        }
      }

      // Free tier: badge was already verified above.
      let scheduledFor: string | null = null;
      if (submissionId) {
        await db
          .from("submissions")
          .update({ badge_ok: true, submission_tier: "free", updated_at: new Date().toISOString() })
          .eq("id", submissionId);
        await repackFreeQueue(db);
        const { data: refreshed } = await db
          .from("submissions")
          .select("scheduled_for")
          .eq("id", submissionId)
          .maybeSingle();
        scheduledFor = refreshed?.scheduled_for ? String(refreshed.scheduled_for) : null;
      }

      const scheduledLabel = scheduledFor
        ? new Intl.DateTimeFormat("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            timeZone: "UTC",
          }).format(new Date(scheduledFor))
        : "";

      if (submissionId && (row?.status ?? "pending") === "pending") {
        await notifySubmissionPending({
          id: submissionId,
          appName,
          tagline,
          website,
          categoryName,
          pricing,
          source: "mcp",
          submissionTier: "free",
          scheduledFor,
        });
      }

      return rpcResult(id, {
        content: [
          {
            type: "text",
            text: `Verified dofollow PickMacApps badge and submitted "${appName}" to the Free Queue (id: ${submissionId || "created"}, status: ${row?.status ?? "pending"}${scheduledLabel ? `, scheduled for ${scheduledLabel} UTC` : ""}).`,
          },
        ],
      });
    }

    return rpcError(id, -32601, `Unknown tool: ${toolName}`);
  }

  return rpcError(id, -32601, `Method not found: ${method}`);
}
