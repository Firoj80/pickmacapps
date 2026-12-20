import { NextResponse } from "next/server";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { ALL_CATEGORIES, CATEGORY_MAP } from "@/lib/categories-data";
import { createFastTrackCheckout, getFastTrackPrice } from "@/lib/dodo";
import { FREE_QUEUE_DAILY_LIMIT, getNextFreeSlotInfo, repackFreeQueue } from "@/lib/free-queue";
import { notifySubmissionPending } from "@/lib/telegram";

const PROTOCOL_VERSION = "2024-11-05";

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
      "Get the live next available Free submission scheduled date (max 5 free apps/day) and the paid Fast Track option (price & benefits). Call this BEFORE submit_app and ask the user which option they prefer.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
  {
    name: "submit_app",
    description:
      "Submit a native macOS app to PickMacApps on behalf of the authenticated developer. ALWAYS call get_submission_options first, tell the user the next Free scheduled date and the paid Fast Track option (price, 2–5h review, priority ranking above Blue Badge & Free apps), and ask which submission_tier they choose before submitting.",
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
          enum: ["free", "freemium", "paid"],
          description: "Pricing model",
        },
        submission_tier: {
          type: "string",
          enum: ["free", "fast_track"],
          description:
            "Submission speed chosen by the user: 'free' (scheduled in 5/day queue) or 'fast_track' (paid, returns Dodo checkout URL).",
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
      version: "1.0.0",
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
      serverInfo: { name: "pickmacapps-mcp", version: "1.0.0" },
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
      const [slotInfo, fastTrackPrice] = await Promise.all([
        getNextFreeSlotInfo(db).catch(() => null),
        getFastTrackPrice().catch(() => null),
      ]);
      const priceUsd = fastTrackPrice ? Math.round(fastTrackPrice.priceCents / 100) : null;
      const payload = {
        freeQueue: slotInfo
          ? {
              submission_tier: "free",
              nextDate: slotInfo.nextDate,
              nextDateLabel: slotInfo.nextDateLabel,
              dailyLimit: FREE_QUEUE_DAILY_LIMIT,
              remainingOnDate: slotInfo.remainingOnDate,
              note: `Free submission (5 apps/day queue). Next available publish date: ${slotInfo.nextDateLabel}.`,
            }
          : {
              submission_tier: "free",
              dailyLimit: FREE_QUEUE_DAILY_LIMIT,
              note: "Free submission scheduled in our 5 apps/day queue.",
            },
        fastTrack: {
          submission_tier: "fast_track",
          priceUsd,
          priceLabel: priceUsd !== null ? `$${priceUsd} one-time` : "Paid one-time",
          reviewWindow: "2-5 hours",
          benefits: [
            "Skip the 5/day free waiting queue",
            "Priority review within 2-5 hours",
            "Ranked above Blue Badge and Free apps",
          ],
        },
        instruction: slotInfo
          ? `Before calling submit_app, tell the user that Free submission is currently scheduled for ${slotInfo.nextDateLabel} (max 5/day) and offer Fast Track (${priceUsd !== null ? `$${priceUsd} one-time` : "paid"}) for 2-5 hour priority review & higher ranking. Ask which option they want.`
          : "Before calling submit_app, ask the user whether they want Free submission (scheduled queue) or Fast Track (paid, 2-5 hour priority review).",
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
      const submissionTier = args.submission_tier === "fast_track" ? "fast_track" : "free";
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

      if (submissionTier === "fast_track" && submissionId) {
        const origin = new URL(request.url).origin;
        const owner = userRows[0] as { user_id?: string; email?: string; username?: string };
        try {
          const checkoutUrl = await createFastTrackCheckout({
            submissionId,
            appName,
            userId: String(owner.user_id || ""),
            email: String(owner.email || ""),
            name: String(owner.username || owner.email?.split("@")[0] || "Developer"),
            returnUrl: `${origin}/dashboard?fast_track=success`,
            mlVisitorId: "",
            mlSessionId: "",
          });
          return rpcResult(id, {
            content: [
              {
                type: "text",
                text: `Created submission "${appName}" (id: ${submissionId}). Share this Fast Track checkout URL with the user to complete payment for priority 2-5 hour publishing:\n${checkoutUrl}`,
              },
            ],
          });
        } catch (err) {
          const msg = err instanceof Error ? err.message : "Unable to create Fast Track checkout.";
          return rpcResult(id, {
            isError: true,
            content: [
              {
                type: "text",
                text: `Submission "${appName}" was saved (id: ${submissionId}), but Fast Track checkout failed: ${msg}`,
              },
            ],
          });
        }
      }

      let scheduledFor: string | null = null;
      if (submissionId) {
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

      const fastTrackPrice = await getFastTrackPrice().catch(() => null);
      const upgradeNote = fastTrackPrice
        ? ` Want to skip the queue? The user can upgrade to Fast Track ($${Math.round(fastTrackPrice.priceCents / 100)} one-time) anytime from their PickMacApps dashboard.`
        : "";

      return rpcResult(id, {
        content: [
          {
            type: "text",
            text: `Submitted "${appName}" to PickMacApps Free Queue (id: ${submissionId || "created"}, status: ${row?.status ?? "pending"}${scheduledLabel ? `, scheduled for ${scheduledLabel}` : ""}).${upgradeNote}`,
          },
        ],
      });
    }

    return rpcError(id, -32601, `Unknown tool: ${toolName}`);
  }

  return rpcError(id, -32601, `Method not found: ${method}`);
}
