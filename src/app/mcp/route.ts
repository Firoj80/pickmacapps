import { NextResponse } from "next/server";
import { getHomepageData } from "@/lib/catalog";
import { pricingText } from "@/lib/catalog-types";

const PROTOCOL_VERSION = "2024-11-05";

const PUBLIC_TOOLS = [
  {
    name: "search_apps",
    description: "Search published Mac apps on PickMacApps by keyword or category.",
    inputSchema: {
      type: "object",
      properties: {
        query: { type: "string", description: "Search keyword" },
        category: { type: "string", description: "Optional category slug" },
      },
      additionalProperties: false,
    },
  },
  {
    name: "list_deals",
    description: "List current Mac app deals on PickMacApps.",
    inputSchema: {
      type: "object",
      properties: {},
      additionalProperties: false,
    },
  },
];

export async function GET() {
  return NextResponse.json({
    server: "pickmacapps-public-mcp",
    version: "1.0.0",
    protocolVersion: PROTOCOL_VERSION,
    readOnly: true,
    tools: PUBLIC_TOOLS.map((t) => t.name),
  });
}

export async function POST(request: Request) {
  let body: { id?: unknown; method?: string; params?: Record<string, unknown> };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { jsonrpc: "2.0", id: null, error: { code: -32700, message: "Parse error" } },
      { status: 400 },
    );
  }

  const { id, method, params } = body;

  if (method === "initialize") {
    return NextResponse.json({
      jsonrpc: "2.0",
      id: id ?? null,
      result: {
        protocolVersion: PROTOCOL_VERSION,
        capabilities: { tools: {} },
        serverInfo: { name: "pickmacapps-public-mcp", version: "1.0.0" },
      },
    });
  }

  if (method === "notifications/initialized") {
    return new NextResponse(null, { status: 202 });
  }

  if (method === "tools/list") {
    return NextResponse.json({ jsonrpc: "2.0", id: id ?? null, result: { tools: PUBLIC_TOOLS } });
  }

  if (method === "tools/call") {
    const data = await getHomepageData();
    const toolName = String(params?.name || "");
    const args = (params?.arguments ?? {}) as Record<string, unknown>;

    if (toolName === "search_apps") {
      const q = String(args.query || "").trim().toLowerCase();
      const cat = String(args.category || "").trim().toLowerCase();
      const matches = data.apps
        .filter((a) => (!cat || a.category === cat))
        .filter(
          (a) =>
            !q ||
            a.name.toLowerCase().includes(q) ||
            a.tagline.toLowerCase().includes(q) ||
            a.categoryName.toLowerCase().includes(q),
        )
        .slice(0, 15)
        .map((a) => ({
          name: a.name,
          slug: a.slug,
          tagline: a.tagline,
          category: a.categoryName,
          pricing: pricingText(a),
          url: `https://pickmacapps.store/apps/${a.slug}`,
        }));

      return NextResponse.json({
        jsonrpc: "2.0",
        id: id ?? null,
        result: { content: [{ type: "text", text: JSON.stringify(matches, null, 2) }] },
      });
    }

    if (toolName === "list_deals") {
      const deals = data.apps
        .filter((a) => Boolean(a.dealBadge))
        .slice(0, 20)
        .map((a) => ({
          name: a.name,
          deal: a.dealBadge,
          url: `https://pickmacapps.store/apps/${a.slug}`,
        }));

      return NextResponse.json({
        jsonrpc: "2.0",
        id: id ?? null,
        result: { content: [{ type: "text", text: JSON.stringify(deals, null, 2) }] },
      });
    }
  }

  return NextResponse.json({
    jsonrpc: "2.0",
    id: id ?? null,
    error: { code: -32601, message: `Method not found: ${method}` },
  });
}
