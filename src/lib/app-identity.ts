import type { SupabaseClient } from "@supabase/supabase-js";

export interface AppIdentityRecord {
  id: string;
  kind: "submission" | "published";
  userId: string | null;
  email: string;
  name: string;
  website: string;
  macAppStoreUrl: string;
}

export interface AppIdentityCandidate {
  urls: string[];
  userId?: string | null;
  email?: string | null;
  name?: string | null;
}

export async function loadExistingAppIdentities(
  supabase: SupabaseClient,
): Promise<{ records: AppIdentityRecord[]; error: string | null }> {
  const [submissionsResult, appsResult] = await Promise.all([
    supabase
      .from("submissions")
      .select("id, user_id, email, app_name, website, mac_app_store_url, status")
      .neq("status", "rejected")
      .limit(5000),
    supabase
      .from("apps")
      .select("id, user_id, name, website, mac_app_store_url")
      .eq("status", "published")
      .limit(5000),
  ]);

  if (submissionsResult.error) {
    return { records: [], error: submissionsResult.error.message };
  }
  if (appsResult.error) {
    return { records: [], error: appsResult.error.message };
  }

  return {
    records: [
      ...(submissionsResult.data ?? []).map((row) => ({
        id: String(row.id),
        kind: "submission" as const,
        userId: row.user_id ? String(row.user_id) : null,
        email: String(row.email || ""),
        name: String(row.app_name || ""),
        website: String(row.website || ""),
        macAppStoreUrl: String(row.mac_app_store_url || ""),
      })),
      ...(appsResult.data ?? []).map((row) => ({
        id: String(row.id),
        kind: "published" as const,
        userId: row.user_id ? String(row.user_id) : null,
        email: "",
        name: String(row.name || ""),
        website: String(row.website || ""),
        macAppStoreUrl: String(row.mac_app_store_url || ""),
      })),
    ],
    error: null,
  };
}

export function normalizeAppUrl(value: string | null | undefined): string {
  const raw = value?.trim();
  if (!raw) return "";

  try {
    const url = new URL(/^https?:\/\//i.test(raw) ? raw : `https://${raw}`);
    const host = url.hostname.toLowerCase().replace(/^www\./, "");

    if (host === "apps.apple.com" || host === "itunes.apple.com") {
      const appId = url.pathname.match(/\/id(\d+)/i)?.[1];
      if (appId) return `app-store:${appId}`;
    }

    if (host === "github.com") {
      const [owner, repository] = url.pathname
        .split("/")
        .filter(Boolean)
        .slice(0, 2);
      if (owner && repository) {
        return `github.com/${owner.toLowerCase()}/${repository
          .replace(/\.git$/i, "")
          .toLowerCase()}`;
      }
    }

    return `${host}${url.pathname.replace(/\/+$/, "")}`;
  } catch {
    return "";
  }
}

function normalizeAppName(value: string | null | undefined): string {
  return (value || "")
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

function appHost(value: string): string {
  const normalized = normalizeAppUrl(value);
  if (!normalized) return "";
  if (normalized.startsWith("app-store:")) return "app-store";
  return normalized.split("/")[0];
}

export function findDuplicateAppIdentity(
  records: AppIdentityRecord[],
  candidate: AppIdentityCandidate,
  options: { publishedOnly?: boolean; excludeId?: string } = {},
): AppIdentityRecord | null {
  const candidateUrls = candidate.urls.map(normalizeAppUrl).filter(Boolean);
  const candidateName = normalizeAppName(candidate.name);
  const candidateHosts = new Set(candidate.urls.map(appHost).filter(Boolean));
  const candidateEmail = candidate.email?.trim().toLowerCase();

  return (
    records.find((record) => {
      if (record.id === options.excludeId) return false;
      if (options.publishedOnly && record.kind !== "published") return false;

      const existingUrls = [record.website, record.macAppStoreUrl]
        .map(normalizeAppUrl)
        .filter(Boolean);
      if (candidateUrls.some((url) => existingUrls.includes(url))) return true;

      if (!candidateName || candidateName !== normalizeAppName(record.name)) return false;

      const sameOwner =
        Boolean(candidate.userId && record.userId === candidate.userId) ||
        Boolean(candidateEmail && record.email.toLowerCase() === candidateEmail);
      const sameHost = [record.website, record.macAppStoreUrl]
        .map(appHost)
        .some((host) => host && candidateHosts.has(host));

      return sameOwner || sameHost;
    }) ?? null
  );
}
