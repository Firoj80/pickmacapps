"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { BadgeCheck, ExternalLink, Pencil, Search, Star, Trash2 } from "lucide-react";
import { isWithinFeaturedWindow } from "@/lib/featured-window";
import { InlineAlert } from "@/components/inline-alert";
import { useToast } from "@/components/toast";

export interface AdminAppItem {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  website: string;
  icon: string;
  category: string;
  categoryName: string;
  pricing: string;
  priceLabel: string;
  status: string;
  featuredSource: "paid" | "admin" | null;
  featuredAt: string | null;
  featuredUntil: string | null;
  editorChoice?: boolean;
  hasPaidBacklink?: boolean;
  userId?: string | null;
  badgeVerified?: boolean;
  developerName?: string;
  xHandle?: string;
}

export interface AdminCategoryOption {
  slug: string;
  name: string;
}

type AppFilter =
  | "all"
  | "badge"
  | "paid-featured"
  | "golden"
  | "claimed"
  | "unclaimed"
  | "paid-pricing";

function isActiveWindow(app: AdminAppItem, now: number | null): boolean {
  return now !== null && isWithinFeaturedWindow(app.featuredAt, app.featuredUntil, now);
}

function isGoldenApp(app: AdminAppItem, now: number | null): boolean {
  return Boolean((app.featuredSource || app.editorChoice) && isActiveWindow(app, now));
}

function isPaidFeaturedApp(app: AdminAppItem, now: number | null): boolean {
  return app.featuredSource === "paid" && isActiveWindow(app, now);
}

function isPaidPricingApp(app: AdminAppItem): boolean {
  return app.pricing === "paid" || app.pricing === "subscription";
}

function matchesAppFilter(
  app: AdminAppItem,
  filter: AppFilter,
  now: number | null,
): boolean {
  switch (filter) {
    case "badge":
      return Boolean(app.badgeVerified);
    case "paid-featured":
      return isPaidFeaturedApp(app, now);
    case "golden":
      return isGoldenApp(app, now);
    case "claimed":
      return Boolean(app.userId);
    case "unclaimed":
      return !app.userId;
    case "paid-pricing":
      return isPaidPricingApp(app);
    default:
      return true;
  }
}

export function AdminAppManager({
  apps,
}: {
  apps: AdminAppItem[];
  categories: AdminCategoryOption[];
}) {
  const router = useRouter();
  const { confirm, toast } = useToast();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<AppFilter>("all");
  const [nowTs, setNowTs] = useState<number | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [verifying, setVerifying] = useState(false);
  const [verifyMsg, setVerifyMsg] = useState("");

  useEffect(() => {
    const timer = window.setTimeout(() => setNowTs(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  const filterCounts = useMemo(() => {
    const count = (predicate: (app: AdminAppItem) => boolean) =>
      apps.filter(predicate).length;
    return {
      all: apps.length,
      badge: count((app) => Boolean(app.badgeVerified)),
      "paid-featured": count((app) => isPaidFeaturedApp(app, nowTs)),
      golden: count((app) => isGoldenApp(app, nowTs)),
      claimed: count((app) => Boolean(app.userId)),
      unclaimed: count((app) => !app.userId),
      "paid-pricing": count(isPaidPricingApp),
    } satisfies Record<AppFilter, number>;
  }, [apps, nowTs]);

  const filterOptions: { id: AppFilter; label: string }[] = [
    { id: "all", label: "All" },
    { id: "badge", label: "Badge verified" },
    { id: "paid-featured", label: "Paid featured" },
    { id: "golden", label: "Golden featured" },
    { id: "claimed", label: "Claimed" },
    { id: "unclaimed", label: "Unclaimed" },
    { id: "paid-pricing", label: "Paid pricing" },
  ];

  const visibleApps = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return apps.filter((app) => {
      if (!matchesAppFilter(app, filter, nowTs)) return false;
      if (!needle) return true;
      return [app.name, app.slug, app.tagline, app.website, app.developerName ?? "", app.xHandle ?? ""].some((value) =>
        value.toLowerCase().includes(needle),
      );
    });
  }, [apps, query, filter, nowTs]);

  const deleteApp = async (app: AdminAppItem) => {
    const confirmed = await confirm({
      title: `Delete ${app.name}?`,
      message: "This permanently deletes the app listing. This cannot be undone.",
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!confirmed) return;

    setBusyId(app.id);
    setError("");
    try {
      const response = await fetch(`/api/submit/${app.id}`, { method: "DELETE" });
      const result = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(result.error || "Unable to delete app.");
        return;
      }
      toast.success(`${app.name} deleted.`);
      router.refresh();
    } catch {
      setError("Network error while deleting the app.");
    } finally {
      setBusyId(null);
    }
  };

  // Syncs every published app's blue badge with its live website: granted
  // only when a dofollow pickmacapps.store badge link is present there.
  const verifyBadges = async () => {
    setVerifying(true);
    setVerifyMsg("");
    setError("");
    try {
      const totals = { granted: 0, revoked: 0, unchanged: 0, unreachable: 0 };
      let offset = 0;
      let total = 0;
      let done = false;
      let guard = 0;
      while (!done && guard < 100) {
        guard += 1;
        const response = await fetch("/api/admin/badges/verify", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ offset, limit: 200 }),
        });
        const json = (await response.json().catch(() => ({}))) as {
          error?: string;
          total?: number;
          granted?: number;
          revoked?: number;
          unchanged?: number;
          unreachable?: number;
          nextOffset?: number;
          done?: boolean;
        };
        if (!response.ok) {
          throw new Error(json.error || "Badge verification failed.");
        }
        total = json.total ?? total;
        totals.granted += json.granted ?? 0;
        totals.revoked += json.revoked ?? 0;
        totals.unchanged += json.unchanged ?? 0;
        totals.unreachable += json.unreachable ?? 0;
        offset = json.nextOffset ?? offset + 200;
        done = Boolean(json.done);
        setVerifyMsg(
          `Verifying badges… ${Math.min(offset, total)} of ${total} apps checked`,
        );
      }
      setVerifyMsg(
        `Badge check complete: ${totals.granted} granted, ${totals.revoked} revoked, ${totals.unchanged} unchanged, ${totals.unreachable} unreachable.`,
      );
      toast.success("Badge verification complete.");
      router.refresh();
    } catch (caught) {
      setError(
        caught instanceof Error
          ? caught.message
          : "Network error while verifying badges.",
      );
    } finally {
      setVerifying(false);
    }
  };

  return (
    <div className="space-y-4">
      {error && <InlineAlert variant="error">{error}</InlineAlert>}

      <div className="flex flex-wrap items-start gap-3">
        <label className="flex min-w-0 flex-1 max-w-xl items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5">
          <Search className="h-4 w-4 shrink-0 text-muted" />
          <span className="sr-only">Search apps</span>
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Search by app name, slug, tagline, or website"
            className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
          />
          <span className="shrink-0 text-xs text-muted">
            {visibleApps.length} of {apps.length} apps
          </span>
        </label>
        <button
          type="button"
          onClick={() => void verifyBadges()}
          disabled={verifying}
          className="inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-4 py-2 text-[13px] font-semibold text-accent transition hover:bg-accent/20 disabled:opacity-50 cursor-pointer"
        >
          <BadgeCheck className="h-4 w-4" />
          {verifying ? "Verifying badges…" : "Verify badges"}
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Filter apps">
        {filterOptions.map((option) => (
          <button
            key={option.id}
            type="button"
            aria-pressed={filter === option.id}
            onClick={() => setFilter(option.id)}
            className={`inline-flex cursor-pointer items-center gap-1.5 rounded-full border px-3 py-1.5 text-[12.5px] font-semibold transition ${
              filter === option.id
                ? "border-accent/50 bg-accent/15 text-accent"
                : "border-line bg-surface text-muted hover:bg-surface-2 hover:text-ink"
            }`}
          >
            {option.label}
            <span className="rounded-full bg-surface-2 px-1.5 py-0.5 text-[10px] text-muted">
              {filterCounts[option.id]}
            </span>
          </button>
        ))}
      </div>

      {verifyMsg && <InlineAlert variant="success">{verifyMsg}</InlineAlert>}

      {visibleApps.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-8 text-center text-sm text-muted">
          {apps.length === 0
            ? "No apps found."
            : filter !== "all"
              ? "No apps match this filter."
              : "No apps match your search."}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleApps.map((app) => (
            <article
              key={app.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                {app.icon ? (
                  <Image
                    src={app.icon}
                    alt=""
                    width={44}
                    height={44}
                    unoptimized
                    className="h-11 w-11 shrink-0 rounded-xl border border-line object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-2 font-bold text-ink">
                    {(app.name[0] || "A").toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] font-semibold text-ink">{app.name}</span>
                    <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium capitalize text-muted">
                      {app.status}
                    </span>
                    {app.userId ? (
                      <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-500">
                        Claimed
                      </span>
                    ) : (
                      <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                        Unclaimed
                      </span>
                    )}
                    {app.badgeVerified && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-accent/15 px-2 py-0.5 text-[11px] font-semibold text-accent">
                        <BadgeCheck className="h-3 w-3" />
                        Badge verified
                      </span>
                    )}
                    {app.featuredSource === "paid" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                        Paid featured
                      </span>
                    )}
                    {isGoldenApp(app, nowTs) && app.featuredSource !== "paid" && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-400">
                        <Star className="h-3 w-3" />
                        Golden featured
                      </span>
                    )}
                    {app.hasPaidBacklink && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-600 dark:text-sky-400">
                        Paid backlink
                      </span>
                    )}
                  </div>
                  <p className="truncate text-[13px] text-muted">{app.tagline}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-[11.5px] text-muted">
                    <span>{app.categoryName}</span>
                    {app.developerName && <span>by {app.developerName}</span>}
                    {app.slug && (
                      <Link
                        href={`/apps/${app.slug}`}
                        target="_blank"
                        className="inline-flex items-center gap-1 font-medium text-ink hover:text-accent hover:underline"
                      >
                        /{app.slug} <ExternalLink className="h-3 w-3" />
                      </Link>
                    )}
                    {app.website && (
                      <a
                        href={app.website}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-accent hover:underline"
                      >
                        Website <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                    {app.xHandle && (
                      <a
                        href={`https://x.com/${encodeURIComponent(app.xHandle)}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 rounded-full bg-surface-2 px-2 py-0.5 font-medium text-ink hover:text-accent"
                      >
                        @{app.xHandle} <ExternalLink className="h-3 w-3" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <Link
                  href={`/meadmin/apps/${app.slug || app.id}/edit`}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-canvas px-3.5 py-1.5 text-[12.5px] font-semibold text-ink transition hover:bg-surface-2"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </Link>
                <button
                  type="button"
                  disabled={busyId === app.id}
                  onClick={() => void deleteApp(app)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-rose-500/30 bg-canvas px-3.5 py-1.5 text-[12.5px] font-semibold text-rose-500 transition hover:bg-rose-500/10 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

    </div>
  );
}
