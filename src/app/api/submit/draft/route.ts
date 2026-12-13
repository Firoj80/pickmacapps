import { NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import {
  findDuplicateAppIdentity,
  loadExistingAppIdentities,
} from "@/lib/app-identity";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";
import { isAdminUser } from "@/lib/admin-auth";

function normalizeUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

function decodeHtml(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&#x27;|&apos;/gi, "'")
    .replace(/\s+/g, " ")
    .trim();
}

function extractMeta(html: string, nameOrProp: string): string {
  const re1 = new RegExp(
    `<meta[^>]+(?:name|property)=["']${nameOrProp}["'][^>]+content=["']([^"']+)["']`,
    "i",
  );
  const re2 = new RegExp(
    `<meta[^>]+content=["']([^"']+)["'][^>]+(?:name|property)=["']${nameOrProp}["']`,
    "i",
  );
  const m = html.match(re1) || html.match(re2);
  return m?.[1] ? decodeHtml(m[1]) : "";
}

function resolveUrl(base: string, maybeRel: string): string {
  if (!maybeRel) return "";
  try {
    return new URL(maybeRel, base).toString();
  } catch {
    return "";
  }
}

async function scrapeMetadata(targetUrl: string) {
  const parsed = new URL(targetUrl);
  const hostName = parsed.hostname.replace(/^www\./, "");
  const fallbackName = hostName.split(".")[0] || "Mac App";
  const capName = fallbackName.charAt(0).toUpperCase() + fallbackName.slice(1);

  const isGitHub = parsed.hostname.includes("github.com");
  const isAppStore = parsed.hostname.includes("apps.apple.com");

  let appName = capName;
  let tagline = "";
  let description = "";
  let icon = `${parsed.origin}/favicon.ico`;
  let trialUrl = "";
  let xHandle = "";
  let githubUrl = isGitHub ? targetUrl : "";

  try {
    const res = await fetch(targetUrl, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 14_0) AppleWebKit/537.36",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(6500),
    });

    if (res.ok) {
      const html = await res.text();

      const ogSite = extractMeta(html, "og:site_name");
      const ogTitle = extractMeta(html, "og:title");
      const titleMatch = html.match(/<title[^>]*>([^<]+)<\/title>/i);
      const rawTitle = ogSite || ogTitle || (titleMatch?.[1] ? decodeHtml(titleMatch[1]) : "");
      if (rawTitle) {
        const clean = rawTitle.split(/[\-–—|:·]/)[0]?.trim() || rawTitle.trim();
        if (clean.length >= 2 && clean.length <= 40) {
          appName = clean;
        }
      }

      const metaDesc = extractMeta(html, "description") || extractMeta(html, "og:description");
      if (metaDesc) {
        description = metaDesc;
        tagline = metaDesc.split(/[.!?]/)[0]?.trim().slice(0, 60) || metaDesc.slice(0, 60);
      }

      const appleIcon =
        html.match(/<link[^>]+rel=["'][^"']*apple-touch-icon[^"']*["'][^>]+href=["']([^"']+)["']/i)?.[1] ||
        html.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["'][^"']*apple-touch-icon[^"']*["']/i)?.[1];
      const stdIcon =
        html.match(/<link[^>]+rel=["'][^"']*icon[^"']*["'][^>]+href=["']([^"']+)["']/i)?.[1] ||
        html.match(/<link[^>]+href=["']([^"']+)["'][^>]+rel=["'][^"']*icon[^"']*["']/i)?.[1];

      if (appleIcon) icon = resolveUrl(targetUrl, appleIcon) || icon;
      else if (stdIcon) icon = resolveUrl(targetUrl, stdIcon) || icon;

      const dmgMatch = html.match(/href=["']([^"']+\.(?:dmg|pkg|zip))["']/i)?.[1];
      if (dmgMatch) trialUrl = resolveUrl(targetUrl, dmgMatch);

      const xMatch = html.match(/https?:\/\/(?:x\.com|twitter\.com)\/([A-Za-z0-9_]{1,30})/i)?.[1];
      if (xMatch && !["share", "intent", "home"].includes(xMatch.toLowerCase())) {
        xHandle = `@${xMatch}`;
      }

      if (!githubUrl) {
        const ghMatch = html.match(/https?:\/\/github\.com\/([A-Za-z0-9_-]+\/[A-Za-z0-9_.-]+)/i)?.[0];
        if (ghMatch) githubUrl = ghMatch;
      }
    }
  } catch {
    // Fallback to parsed hostname values
  }

  return {
    appName,
    tagline: tagline.slice(0, 60),
    description,
    icon,
    trialUrl,
    isOpenSource: isGitHub,
    macAppStoreUrl: isAppStore ? targetUrl : "",
    website: isAppStore ? "" : targetUrl,
    socialLinks: {
      ...(xHandle ? { x: xHandle } : {}),
      ...(githubUrl ? { github: githubUrl } : {}),
    },
  };
}

export async function POST(request: Request) {
  const supabase = await createSupabaseServerClient();
  if (!supabase) {
    return NextResponse.json({ error: "Supabase not configured" }, { status: 500 });
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Please sign in first." }, { status: 401 });
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, name")
    .eq("id", user.id)
    .maybeSingle();

  const isAdmin = isAdminUser(user);

  if (!profile && !isAdmin) {
    return NextResponse.json(
      { error: "Please finish onboarding first." },
      { status: 403 },
    );
  }

  const serviceClient = createSupabaseServiceClient();
  if (!serviceClient) {
    return NextResponse.json(
      { error: "Server-side submission writes are not configured." },
      { status: 500 },
    );
  }

  const body = (await request.json().catch(() => ({}))) as {
    url?: string;
    unclaimed?: boolean;
  };
  const isUnclaimed = Boolean(body.unclaimed) && isAdmin;
  const targetUrl = normalizeUrl(String(body.url || ""));
  if (!targetUrl) {
    return NextResponse.json(
      { error: "Please enter your Mac App Store, website, or GitHub link." },
      { status: 400 },
    );
  }

  try {
    new URL(targetUrl);
  } catch {
    return NextResponse.json({ error: "Please enter a valid URL." }, { status: 400 });
  }

  const { records, error: identityError } = await loadExistingAppIdentities(serviceClient);
  if (identityError) {
    console.error("Unable to check for duplicate app submissions:", identityError);
    return NextResponse.json(
      { error: "Unable to check for an existing app submission. Please try again." },
      { status: 500 },
    );
  }

  const candidate = isUnclaimed
    ? { urls: [targetUrl] }
    : {
        urls: [targetUrl],
        userId: user.id,
        email: user.email,
      };
  const dupByUrl = findDuplicateAppIdentity(records, candidate);
  if (dupByUrl) {
    if (isUnclaimed && dupByUrl.kind === "submission" && !dupByUrl.userId) {
      const { data: draftRow } = await serviceClient
        .from("submissions")
        .select("id, status")
        .eq("id", dupByUrl.id)
        .maybeSingle();
      if (draftRow?.status === "draft") {
        return NextResponse.json({ ok: true, id: draftRow.id });
      }
    }
    return NextResponse.json(
      { error: "This app already has a listing or an active submission." },
      { status: 409 },
    );
  }

  const scraped = await scrapeMetadata(targetUrl);
  const dupByName = findDuplicateAppIdentity(records, { ...candidate, name: scraped.appName });
  if (dupByName) {
    if (isUnclaimed && dupByName.kind === "submission" && !dupByName.userId) {
      const { data: draftRow } = await serviceClient
        .from("submissions")
        .select("id, status")
        .eq("id", dupByName.id)
        .maybeSingle();
      if (draftRow?.status === "draft") {
        return NextResponse.json({ ok: true, id: draftRow.id });
      }
    }
    return NextResponse.json(
      { error: "This app already has a listing or an active submission." },
      { status: 409 },
    );
  }

  const id = randomUUID();

  const { error } = await serviceClient.from("submissions").insert({
    id,
    user_id: isUnclaimed ? null : user.id,
    app_name: scraped.appName,
    website: scraped.website || targetUrl,
    tagline: scraped.tagline,
    description: scraped.description,
    developer_name: isUnclaimed ? "" : profile?.name || user.email?.split("@")[0] || "",
    category: "productivity",
    category_name: "Productivity",
    pricing: "free",
    price_label: "",
    email: isUnclaimed ? "" : user.email ?? "",
    icon: scraped.icon,
    demo: "",
    screenshots: [],
    mac_app_store_url: scraped.macAppStoreUrl || null,
    trial_url: scraped.trialUrl || null,
    is_open_source: scraped.isOpenSource,
    social_links: scraped.socialLinks,
    plan: "free",
    tier: "free",
    status: "draft",
    badge_ok: false,
    dashboard_token: randomUUID().replace(/-/g, ""),
  });

  if (error) {
    return NextResponse.json(
      { error: error.message || "Could not create draft." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true, id });
}
