"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BadgeCheck, Bot, ChevronDown, Code2, DollarSign, LayoutGrid, LogOut, Menu, Pencil, Search, Sparkles, Terminal, WifiOff, X } from "lucide-react";
import type { AlternativeItem, AppSearchItem, CategoryItem } from "@/lib/catalog-types";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { SearchModal } from "@/components/search-modal";
import { CategoryIcon } from "@/components/category-icon";
import { SubmitMascotIcon } from "@/components/submit-mascot-icon";
import { PickMacAppsIcon } from "@/components/brand-logo";
import { OptimizedImage } from "@/components/optimized-image";

export function SiteHeader({
  appCount,
  featuredApps,
  categories,
  navCategories,
  alternatives,
  user = null,
}: {
  appCount: number;
  featuredApps: AppSearchItem[];
  categories: CategoryItem[];
  navCategories: CategoryItem[];
  alternatives: AlternativeItem[];
  user?: { email?: string; avatarUrl?: string; name?: string; username?: string; onboarded?: boolean } | null;
}) {
  const router = useRouter();
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<"categories" | "developers" | "account" | null>(null);
  const pathname = usePathname();
  const isAppsActive = pathname === "/apps" || pathname?.startsWith("/apps/");
  const isCategoriesActive = pathname?.startsWith("/categories") || openDropdown === "categories";
  const isAlternativesActive = pathname === "/alternatives" || pathname?.startsWith("/alternatives/");
  const isBlogActive = pathname === "/blog" || pathname?.startsWith("/blog/");
  const isPricingActive = pathname === "/pricing";
  const isDevelopersActive = openDropdown === "developers";

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setSearchOpen((prev) => !prev);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <>
      <SearchModal
        isOpen={searchOpen}
        onClose={() => setSearchOpen(false)}
        appCount={appCount}
        featuredApps={featuredApps}
        categories={categories}
        alternatives={alternatives}
      />

      <header
        className="sticky top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur-xl"
        onMouseLeave={() => setOpenDropdown(null)}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand + Search Pill */}
          <div className="flex items-center gap-3.5">
            <Link
              href="/"
              className="flex items-center gap-2.5 text-[16px] font-bold tracking-tight text-ink transition hover:opacity-85"
            >
              <PickMacAppsIcon className="h-6.5 w-6.5 shrink-0" />
              <span>PickMacApps</span>
            </Link>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search apps"
              className="hidden sm:inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1.5 text-[13px] text-muted transition hover:border-line-2 hover:text-ink cursor-pointer"
            >
              <Search className="h-3.5 w-3.5" />
              <span>Search apps</span>
              <kbd className="rounded border border-line bg-surface-2 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-muted">
                ⌘K
              </kbd>
            </button>
          </div>

          {/* Center: Navigation Links + Mega Menus */}
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-1 text-[13.5px] font-medium">
            <Link
              href="/apps"
              className={`rounded-lg px-2.5 py-1.5 transition ${
                isAppsActive
                  ? "text-accent font-semibold"
                  : "text-body hover:bg-surface-2 hover:text-ink"
              }`}
            >
              Apps
            </Link>

            {/* Categories Mega-Menu */}
            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown("categories")}
            >
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((prev) => (prev === "categories" ? null : "categories"))
                }
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition cursor-pointer ${
                  isCategoriesActive
                    ? "text-accent font-semibold"
                    : "text-body hover:bg-surface-2 hover:text-ink"
                }`}
              >
                <span>Categories</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    openDropdown === "categories" ? "rotate-180 text-accent" : isCategoriesActive ? "text-accent" : "text-muted"
                  }`}
                />
              </button>

              {openDropdown === "categories" && (
                <div className="absolute -left-24 top-full pt-2.5 z-50 w-[680px]">
                  <div className="rounded-2xl border border-line bg-surface p-5 shadow-2xl">
                    <div className="grid grid-cols-3 gap-x-4 gap-y-2">
                      {navCategories.slice(0, 15).map((cat) => (
                        <Link
                          key={cat.slug}
                          href={`/categories/${cat.slug}`}
                          onClick={() => setOpenDropdown(null)}
                          className="group flex items-center gap-3 rounded-xl px-2.5 py-2 transition hover:bg-surface-2"
                        >
                          <CategoryIcon slug={cat.slug} />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] font-semibold text-ink group-hover:text-accent">
                              {cat.name}
                            </p>
                            <p className="text-[11.5px] text-muted">
                              {cat.count} {cat.count === 1 ? "app" : "apps"}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3.5 text-[12px]">
                      <div className="flex items-center gap-2">
                        <Link
                          href="/categories"
                          onClick={() => setOpenDropdown(null)}
                          className="font-semibold text-ink hover:text-accent pr-1"
                        >
                          All {categories.length} categories →
                        </Link>
                        <Link
                          href="/#open-source"
                          onClick={() => setOpenDropdown(null)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-1 font-medium text-ink transition hover:border-line-2"
                        >
                          <span className="inline-flex h-4 w-4 items-center justify-center rounded-[5px] bg-emerald-500 text-white">
                            <Code2 className="h-2.5 w-2.5" />
                          </span>
                          <span>Open source</span>
                        </Link>
                        <Link
                          href="/#offline"
                          onClick={() => setOpenDropdown(null)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-1 font-medium text-ink transition hover:border-line-2"
                        >
                          <span className="inline-flex h-4 w-4 items-center justify-center rounded-[5px] bg-violet-500 text-white">
                            <WifiOff className="h-2.5 w-2.5" />
                          </span>
                          <span>Offline</span>
                        </Link>
                      </div>
                      <Link
                        href="/submit"
                        data-ml-goal="signup_click"
                        onClick={() => setOpenDropdown(null)}
                        className="inline-flex items-center gap-1.5 text-muted hover:text-ink"
                      >
                        <SubmitMascotIcon className="h-3.5 w-3.5 shrink-0" />
                        <span>{appCount} apps listed. <strong className="font-semibold text-ink">Add yours</strong></span>
                      </Link>
                    </div>
                  </div>
                </div>
              )}
            </div>

            <Link
              href="/alternatives"
              className={`rounded-lg px-2.5 py-1.5 transition ${
                isAlternativesActive
                  ? "text-accent font-semibold"
                  : "text-body hover:bg-surface-2 hover:text-ink"
              }`}
            >
              Alternatives
            </Link>
            <Link
              href="/blog"
              className={`rounded-lg px-2.5 py-1.5 transition ${
                isBlogActive
                  ? "text-accent font-semibold"
                  : "text-body hover:bg-surface-2 hover:text-ink"
              }`}
            >
              Blog
            </Link>
            <Link
              href="/pricing"
              className={`rounded-lg px-2.5 py-1.5 transition ${
                isPricingActive
                  ? "text-accent font-semibold"
                  : "text-body hover:bg-surface-2 hover:text-ink"
              }`}
            >
              Pricing
            </Link>

            {/* Developers Dropdown */}
            <div
              className="relative"
              onMouseEnter={() => setOpenDropdown("developers")}
            >
              <button
                type="button"
                onClick={() =>
                  setOpenDropdown((prev) => (prev === "developers" ? null : "developers"))
                }
                className={`inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 transition cursor-pointer ${
                  isDevelopersActive
                    ? "text-accent font-semibold"
                    : "text-body hover:bg-surface-2 hover:text-ink"
                }`}
              >
                <span>Developers</span>
                <ChevronDown
                  className={`h-3.5 w-3.5 transition-transform duration-150 ${
                    isDevelopersActive ? "rotate-180 text-accent" : "text-muted"
                  }`}
                />
              </button>

              {openDropdown === "developers" && (
                <div className="absolute right-0 top-full pt-2.5 z-50 w-72">
                  <div className="rounded-2xl border border-line bg-surface p-2 shadow-2xl">
                    {[
                      {
                        label: "Submit an app",
                        desc: "Free listing, reviewed within a day",
                        href: "/submit",
                        icon: <Sparkles className="h-4 w-4 text-white" />,
                        bg: "bg-amber-500",
                      },
                      {
                        label: "Submit with your AI agent",
                        desc: "Paste your MCP link into Claude or Cursor",
                        href: "/submit#mcp",
                        icon: <Bot className="h-4 w-4 text-white" />,
                        bg: "bg-blue-500",
                      },
                      {
                        label: "Get the badge",
                        desc: "A check mark and a followed link to your site",
                        href: "/badge",
                        icon: <BadgeCheck className="h-4 w-4 text-white" />,
                        bg: "bg-emerald-500",
                      },
                      {
                        label: "Prompts for your agent",
                        desc: "Tasks to paste into Claude Code or Cursor",
                        href: "/prompts",
                        icon: <Terminal className="h-4 w-4 text-white" />,
                        bg: "bg-violet-500",
                      },
                      {
                        label: "Pricing",
                        desc: "Free launch, or feature your app",
                        href: "/pricing",
                        icon: <DollarSign className="h-4 w-4 text-white" />,
                        bg: "bg-rose-500",
                      },
                    ].map((item) => (
                      <Link
                        key={item.label}
                        href={item.href}
                        onClick={() => setOpenDropdown(null)}
                        className="group flex items-center gap-3 rounded-xl px-2.5 py-2 transition hover:bg-surface-2"
                      >
                        <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-[9px] ${item.bg}`}>
                          {item.icon}
                        </span>
                        <div className="min-w-0">
                          <p className="text-[13px] font-semibold text-ink group-hover:text-accent">
                            {item.label}
                          </p>
                          <p className="text-[11.5px] text-muted">{item.desc}</p>
                        </div>
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </nav>

          {/* Right: Sign in + Submit CTA */}
          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="inline-flex sm:hidden h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>

            {user ? (
              <div
                className="relative hidden sm:inline-flex items-center gap-2"
                onMouseEnter={() => {
                  if (user.onboarded) setOpenDropdown("account");
                }}
              >
                {!user.onboarded ? (
                  <Link
                    href={`/onboarding?next=${encodeURIComponent(pathname || "/")}`}
                    title="Finish setting up your account"
                    aria-label="Finish setting up your account"
                    className="inline-flex rounded-full transition hover:opacity-85"
                  >
                    <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-surface-2 text-[11px] font-bold text-ink ring-1 ring-line">
                      {(user.email?.[0] || "U").toUpperCase()}
                    </span>
                  </Link>
                ) : (
                  <>
                    <button
                      type="button"
                      aria-label="Your account"
                      aria-haspopup="menu"
                      aria-expanded={openDropdown === "account"}
                      onClick={() =>
                        setOpenDropdown((prev) => (prev === "account" ? null : "account"))
                      }
                      className="inline-flex rounded-full transition hover:opacity-85 cursor-pointer"
                    >
                      {user.avatarUrl ? (
                        <OptimizedImage
                          src={user.avatarUrl}
                          alt={user.name || user.email || "Account"}
                          width={28}
                          height={28}
                          className="h-7 w-7 rounded-full border border-line object-cover"
                        />
                      ) : (
                        <span className="inline-flex h-7 w-7 items-center justify-center rounded-full bg-surface-2 text-[11px] font-bold text-ink ring-1 ring-line">
                          {((user.name?.[0] || user.email?.[0]) || "U").toUpperCase()}
                        </span>
                      )}
                    </button>

                    {openDropdown === "account" && (
                      <div className="absolute right-0 top-full z-50 pt-2.5 w-60">
                        <div className="rounded-2xl border border-line bg-surface p-2 shadow-2xl">
                          <div className="flex items-center gap-2.5 border-b border-line px-3 py-2.5">
                            {user.avatarUrl ? (
                              <OptimizedImage
                                src={user.avatarUrl}
                                alt={user.name || "Account"}
                                width={32}
                                height={32}
                                className="h-8 w-8 shrink-0 rounded-full border border-line object-cover"
                              />
                            ) : (
                              <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-surface-2 text-[12px] font-bold text-ink ring-1 ring-line">
                                {((user.name?.[0] || user.email?.[0]) || "U").toUpperCase()}
                              </span>
                            )}
                            <div className="min-w-0">
                              <p className="truncate text-[13px] font-semibold text-ink">
                                {user.name || "Developer"}
                              </p>
                              {user.username && (
                                <p className="truncate text-[11.5px] text-muted">
                                  @{user.username}
                                </p>
                              )}
                            </div>
                          </div>
                          <div className="py-1">
                            <Link
                              href="/settings"
                              onClick={() => setOpenDropdown(null)}
                              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-body transition hover:bg-surface-2 hover:text-ink"
                            >
                              <Pencil className="h-3.5 w-3.5 text-muted" />
                              Edit profile
                            </Link>
                            <Link
                              href="/dashboard"
                              onClick={() => setOpenDropdown(null)}
                              className="flex items-center gap-2.5 rounded-xl px-3 py-2 text-[13px] font-medium text-body transition hover:bg-surface-2 hover:text-ink"
                            >
                              <LayoutGrid className="h-3.5 w-3.5 text-muted" />
                              Dashboard
                            </Link>
                          </div>
                          <div className="border-t border-line pt-1">
                            <button
                              type="button"
                              onClick={async () => {
                                setOpenDropdown(null);
                                const sb = createSupabaseBrowserClient();
                                if (sb) await sb.auth.signOut();
                                router.refresh();
                              }}
                              className="flex w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-[13px] font-medium text-body transition hover:bg-surface-2 hover:text-ink cursor-pointer"
                            >
                              <LogOut className="h-3.5 w-3.5 text-muted" />
                              Sign out
                            </button>
                          </div>
                        </div>
                      </div>
                    )}
                  </>
                )}
              </div>
            ) : (
              <Link
                href="/login"
                className="hidden sm:inline-flex rounded-full px-3 py-1.5 text-[13px] font-medium text-body transition hover:text-ink"
              >
                Sign in
              </Link>
            )}

            <Link
              href="/submit"
              data-ml-goal="signup_click"
              className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-1.5 text-[13px] font-semibold text-white shadow-xs transition hover:brightness-110"
            >
              <SubmitMascotIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Submit</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label="Toggle menu"
              className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-line bg-surface px-4 py-4 lg:hidden">
            <div className="flex flex-col gap-1 text-[14px] font-medium">
              {[
                { label: "Apps", href: "/apps" },
                { label: "Featured", href: "/#featured" },
                { label: "Categories", href: "/categories" },
                { label: "Alternatives", href: "/alternatives" },
                { label: "Blog", href: "/blog" },
                { label: "Pricing", href: "/pricing" },
              ].map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl px-3 py-2 text-body hover:bg-surface-2 hover:text-ink"
                >
                  {item.label}
                </Link>
              ))}
              <Link
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="rounded-xl px-3 py-2 text-body hover:bg-surface-2 hover:text-ink"
              >
                {user ? user.email || "Account" : "Sign in"}
              </Link>
            </div>
          </div>
        )}
      </header>
    </>
  );
}
