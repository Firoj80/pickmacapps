import "server-only";

import { getHomepageData } from "@/lib/catalog";
import { sortAppsByDofollowPriority, type AppItem } from "@/lib/catalog-types";
import { createSupabasePublicClient } from "@/lib/supabase/server";
import { createSupabaseServiceClient } from "@/lib/supabase/service";

export interface PublicMakerProfile {
  id: string;
  username: string;
  name: string;
  headline: string | null;
  xHandle: string | null;
  website: string | null;
  avatarUrl: string | null;
}

export interface PublicMakerData {
  profile: PublicMakerProfile;
  apps: AppItem[];
}

function readClient() {
  return createSupabaseServiceClient() ?? createSupabasePublicClient();
}

export async function getPublicProfileSummaryByUserId(
  userId: string,
): Promise<{ name: string; username: string } | null> {
  const client = readClient();
  if (!client || !userId) return null;

  try {
    const { data, error } = await client
      .from("profiles")
      .select("name, username")
      .eq("id", userId)
      .maybeSingle();

    if (error || !data?.username) return null;
    const username = String(data.username).trim();
    if (!username) return null;
    const name = String(data.name || "").trim() || username;
    return { name, username };
  } catch {
    return null;
  }
}

export async function getPublicMakerByUsername(
  rawUsername: string,
): Promise<PublicMakerData | null> {
  const username = rawUsername.trim().toLowerCase().replace(/^@/, "");
  if (!username) return null;

  const client = readClient();
  if (!client) return null;

  try {
    const { data: profileRow, error } = await client
      .from("profiles")
      .select("id, username, name, headline, x_handle, website, avatar_url")
      .eq("username", username)
      .maybeSingle();

    if (error || !profileRow || !profileRow.username) return null;

    const userId = String(profileRow.id);
    const catalogData = await getHomepageData();
    const makerApps = sortAppsByDofollowPriority(
      catalogData.apps.filter((app) => app.userId === userId),
    );

    if (makerApps.length === 0) {
      return null;
    }

    return {
      profile: {
        id: userId,
        username: String(profileRow.username),
        name: String(profileRow.name || profileRow.username),
        headline: profileRow.headline ? String(profileRow.headline) : null,
        xHandle: profileRow.x_handle ? String(profileRow.x_handle) : null,
        website: profileRow.website ? String(profileRow.website) : null,
        avatarUrl: profileRow.avatar_url ? String(profileRow.avatar_url) : null,
      },
      apps: makerApps,
    };
  } catch {
    return null;
  }
}

export async function listPublicMakerUsernames(): Promise<string[]> {
  const client = readClient();
  if (!client) return [];

  try {
    const { data: appRows } = await client
      .from("apps")
      .select("user_id")
      .eq("status", "published")
      .not("user_id", "is", null);

    const userIds = Array.from(
      new Set(
        (appRows ?? [])
          .map((row) => (row.user_id ? String(row.user_id) : ""))
          .filter(Boolean),
      ),
    );
    if (userIds.length === 0) return [];

    const { data: profiles } = await client
      .from("profiles")
      .select("username")
      .in("id", userIds);

    return (profiles ?? [])
      .map((p) => (p.username ? String(p.username).trim() : ""))
      .filter(Boolean);
  } catch {
    return [];
  }
}
