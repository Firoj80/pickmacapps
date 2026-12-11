import "server-only";

import { createSupabasePublicClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export interface AppClaimState {
  /** A pending or approved claim already exists for this app. */
  hasOpenClaim: boolean;
  hasPendingClaim: boolean;
  hasApprovedClaim: boolean;
}

const UUID_RE =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export function isUuid(value: string): boolean {
  return UUID_RE.test(value);
}

/**
 * Prefer the service client for claim lookups: under RLS an anon/authenticated
 * reader can only see their own claims, which would hide other users' pending
 * claims. Only the resulting boolean ever reaches the UI.
 */
function claimReadClient() {
  return createSupabaseServiceClient() ?? createSupabasePublicClient();
}

export async function getClaimStateForApp(appId: string): Promise<AppClaimState> {
  const empty: AppClaimState = {
    hasOpenClaim: false,
    hasPendingClaim: false,
    hasApprovedClaim: false,
  };
  const client = claimReadClient();
  if (!client || !appId) return empty;

  try {
    const { data, error } = await client
      .from("app_claims")
      .select("status")
      .eq("app_id", appId)
      .in("status", ["pending", "approved"]);
    if (error || !data) return empty;
    return {
      hasPendingClaim: data.some((row) => row.status === "pending"),
      hasApprovedClaim: data.some((row) => row.status === "approved"),
      hasOpenClaim: data.length > 0,
    };
  } catch {
    return empty;
  }
}

export interface UnclaimedAppSummary {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  icon: string;
  website: string;
  categoryName: string;
}

/**
 * Published apps with no owner yet. Degrades to all published apps before the
 * migration runs. When `query` is given, matches name/tagline/slug (ilike) so
 * owners can find their app without scrolling the recent list.
 */
export async function listUnclaimedApps(
  limit = 100,
  query = "",
): Promise<UnclaimedAppSummary[]> {
  const client = createSupabasePublicClient();
  if (!client) return [];

  const columns = "id, slug, name, tagline, icon, website, category_name";
  const term = query.replace(/[%_,()]/g, " ").trim().slice(0, 80);
  const mapRow = (row: Record<string, unknown>): UnclaimedAppSummary => ({
    id: String(row.id),
    slug: String(row.slug || ""),
    name: String(row.name || "Untitled"),
    tagline: String(row.tagline || ""),
    icon: String(row.icon || ""),
    website: String(row.website || ""),
    categoryName: String(row.category_name || ""),
  });

  const runQuery = (onlyUnclaimed: boolean) => {
    let builder = client.from("apps").select(columns).eq("status", "published");
    if (onlyUnclaimed) builder = builder.is("user_id", null);
    if (term) {
      builder = builder.or(
        `name.ilike.%${term}%,tagline.ilike.%${term}%,slug.ilike.%${term}%`,
      );
    }
    return builder
      .order(term ? "name" : "created_at", { ascending: Boolean(term) })
      .limit(limit);
  };

  try {
    const unclaimed = await runQuery(true);
    if (!unclaimed.error && unclaimed.data) {
      return unclaimed.data.map((row) => mapRow(row as Record<string, unknown>));
    }
  } catch {
    // Fall through: user_id column may not exist yet.
  }

  try {
    const { data, error } = await runQuery(false);
    if (error || !data) return [];
    return data.map((row) => mapRow(row as Record<string, unknown>));
  } catch {
    return [];
  }
}

/**
 * Display name of an app's owner account (for claimed apps). Prefer the
 * service client — profiles are only readable by their owner under RLS,
 * so an anon reader would miss other users' profiles.
 */
export async function getProfileDisplayName(userId: string): Promise<string | null> {
  const client = claimReadClient();
  if (!client || !userId) return null;
  try {
    const { data, error } = await client
      .from("profiles")
      .select("name, username")
      .eq("id", userId)
      .maybeSingle();
    if (error || !data) return null;
    return String(data.name || "").trim() || String(data.username || "").trim() || null;
  } catch {
    return null;
  }
}
