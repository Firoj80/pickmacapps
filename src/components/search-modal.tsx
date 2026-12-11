"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Search, X } from "lucide-react";
import type { AlternativeItem, AppSearchItem, CategoryItem } from "@/lib/catalog-types";
import { pricingText } from "@/lib/catalog-types";
import { CategoryIcon } from "@/components/category-icon";
import { OptimizedImage } from "@/components/optimized-image";

export function SearchModal({
  isOpen,
  onClose,
  appCount,
  featuredApps,
  categories,
  alternatives,
}: {
  isOpen: boolean;
  onClose: () => void;
  appCount: number;
  featuredApps: AppSearchItem[];
  categories: CategoryItem[];
  alternatives: AlternativeItem[];
}) {
  const [query, setQuery] = useState("");
  const [activeIndex, setActiveIndex] = useState(0);
  const [results, setResults] = useState<AppSearchItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchError, setSearchError] = useState("");
  const router = useRouter();

  useEffect(() => {
    const searchQuery = query.trim();
    if (!isOpen || searchQuery.length < 2) return;

    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoading(true);
      setSearchError("");
      try {
        const params = new URLSearchParams({ q: searchQuery });
        const response = await fetch(`/api/apps/search?${params}`, {
          signal: controller.signal,
        });
        const result = (await response.json()) as {
          results?: AppSearchItem[];
          error?: string;
        };
        if (!response.ok || !result.results) {
          throw new Error(result.error || "Unable to search apps.");
        }
        setResults(result.results);
      } catch (error) {
        if (controller.signal.aborted) return;
        setResults([]);
        setSearchError(error instanceof Error ? error.message : "Unable to search apps.");
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    }, 150);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [isOpen, query]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowDown" && results.length > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev + 1) % results.length);
      } else if (e.key === "ArrowUp" && results.length > 0) {
        e.preventDefault();
        setActiveIndex((prev) => (prev - 1 + results.length) % results.length);
      } else if (e.key === "Enter" && results[activeIndex]) {
        e.preventDefault();
        router.push(`/apps/${results[activeIndex].slug}`);
        onClose();
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isOpen, results, activeIndex, onClose, router]);

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-[100] flex items-start justify-center bg-black/60 px-4 pt-16 backdrop-blur-sm sm:pt-24">
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Search PickMacApps"
        className="relative z-10 w-full max-w-xl overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
      >
        {/* Search Input */}
        <div className="flex items-center gap-3 border-b border-line px-4 py-3.5">
          <Search className="h-4.5 w-4.5 shrink-0 text-muted" />
          <input
            autoFocus
            type="text"
            value={query}
            onChange={(e) => {
              const nextQuery = e.target.value;
              setQuery(nextQuery);
              setActiveIndex(0);
              setResults([]);
              setSearchError("");
              setLoading(nextQuery.trim().length >= 2);
            }}
            placeholder="Search Mac apps, categories, or tags..."
            className="w-full bg-transparent text-[14.5px] text-ink placeholder:text-muted focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="rounded-md p-1 text-muted hover:bg-surface-2 hover:text-ink cursor-pointer"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        {/* Results or Quick-Jump Empty State */}
        <div className="max-h-[420px] overflow-y-auto p-4">
          {query.trim() ? (
            loading ? (
              <p className="py-8 text-center text-[13px] text-muted">Searching apps…</p>
            ) : searchError ? (
              <p role="alert" className="py-8 text-center text-[13px] text-rose-600 dark:text-rose-400">
                {searchError}
              </p>
            ) : query.trim().length < 2 ? (
              <p className="py-8 text-center text-[13px] text-muted">
                Type at least 2 characters to search {appCount} apps.
              </p>
            ) : results.length > 0 ? (
              <div className="space-y-1">
                {results.map((app, i) => (
                  <Link
                    key={app.slug}
                    href={`/apps/${app.slug}`}
                    onMouseEnter={() => setActiveIndex(i)}
                    onClick={onClose}
                    className={`flex items-center justify-between gap-3 rounded-xl px-3 py-2.5 transition ${
                      i === activeIndex ? "bg-surface-2" : "hover:bg-surface-2/60"
                    }`}
                  >
                    <div className="flex min-w-0 items-center gap-3">
                      <OptimizedImage
                        src={app.icon}
                        alt={app.name}
                        width={36}
                        height={36}
                        className="h-9 w-9 shrink-0 rounded-xl border border-line object-cover"
                      />
                      <div className="min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="truncate text-[13.5px] font-semibold text-ink">
                            {app.name}
                          </span>
                          <span className="text-[11px] text-muted">{app.categoryName}</span>
                        </div>
                        <p className="truncate text-[12px] text-muted">{app.tagline}</p>
                      </div>
                    </div>
                    <div className="flex shrink-0 items-center gap-2">
                      <span className="rounded-full border border-line px-2 py-0.5 text-[11px] font-medium text-muted">
                        {pricingText(app)}
                      </span>
                      <ArrowUpRight className="h-3.5 w-3.5 text-muted" />
                    </div>
                  </Link>
                ))}
              </div>
            ) : (
              <p className="py-8 text-center text-[13px] text-muted">
                No apps found for &ldquo;{query}&rdquo;.
              </p>
            )
          ) : (
            <div className="space-y-5">
              {/* Featured Strip */}
              <div>
                <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Featured
                </p>
                <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
                  {featuredApps.slice(0, 6).map((app) => (
                    <Link
                      key={app.slug}
                      href={`/apps/${app.slug}`}
                      onClick={onClose}
                      className="group flex flex-col items-center gap-1.5 rounded-xl p-2 text-center transition hover:bg-surface-2"
                    >
                      <OptimizedImage
                        src={app.icon}
                        alt={app.name}
                        width={40}
                        height={40}
                        className="h-10 w-10 rounded-xl border border-line object-cover transition group-hover:scale-105"
                      />
                      <span className="w-full truncate text-[11px] font-medium text-body">
                        {app.name}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Popular Categories */}
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Popular categories
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {categories.slice(0, 6).map((cat) => (
                    <Link
                      key={cat.slug}
                      href={`/#latest`}
                      onClick={onClose}
                      className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-3 py-1 text-[12px] font-medium text-body transition hover:border-line-2 hover:text-ink"
                    >
                      <CategoryIcon slug={cat.slug} size="sm" />
                      <span>{cat.name}</span>
                    </Link>
                  ))}
                </div>
              </div>

              {/* Alternatives To */}
              <div>
                <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-muted">
                  Alternatives to
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {alternatives.slice(0, 6).map((alt) => (
                    <a
                      key={alt.slug}
                      href={`https://pickmacapps.store/compare`}
                      onClick={onClose}
                      className="rounded-full border border-line px-3 py-1 text-[12px] font-medium text-muted transition hover:border-line-2 hover:text-ink"
                    >
                      {alt.name}
                    </a>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Footer Keyboard Hints */}
        <div className="flex items-center justify-between border-t border-line bg-surface-2/60 px-4 py-2.5 text-[11px] text-muted">
          <div className="flex items-center gap-3">
            <span>↑ ↓ to move</span>
            <span>↩ to open</span>
          </div>
          <span>esc to close</span>
        </div>
      </div>
    </div>
  );
}
