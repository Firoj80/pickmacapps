"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ChevronDown, Code2, Menu, Search, WifiOff, X } from "lucide-react";
import type { AlternativeItem, AppSearchItem, CategoryItem } from "@/lib/catalog-types";
import type { PromoOfferConfig } from "@/lib/site-metrics";
import { SearchModal } from "@/components/search-modal";
import { CategoryIcon } from "@/components/category-icon";
import { SubmitMascotIcon } from "@/components/submit-mascot-icon";
import {
  AiSpeechBubbleIcon,
  PriceTagFilledIcon,
  TerminalPromptIcon,
  VerifiedRibbonIcon,
} from "@/components/developer-icons";
import { PickMacAppsIcon } from "@/components/brand-logo";
import { OptimizedImage } from "@/components/optimized-image";
import { ClaimButton } from "@/components/claim-button";

export function SiteHeader({
  appCount,
  unclaimedAppCount = 0,
  featuredApps,
  categories,
  navCategories,
  alternatives,
  user = null,
  promoOffer = null,
}: {
  appCount: number;
  unclaimedAppCount?: number;
  featuredApps: AppSearchItem[];
  categories: CategoryItem[];
  navCategories: CategoryItem[];
  alternatives: AlternativeItem[];
  user?: { email?: string; avatarUrl?: string; name?: string; username?: string; onboarded?: boolean } | null;
  promoOffer?: PromoOfferConfig | null;
}) {
  const [searchOpen, setSearchOpen] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [openDropdown, setOpenDropdown] = useState<"categories" | "developers" | "account" | null>(null);
  const pathname = usePathname();
  const isAppsActive = pathname === "/apps" || pathname?.startsWith("/apps/");
  const isCategoriesActive = pathname?.startsWith("/categories") || openDropdown === "categories";
  const isAlternativesActive = pathname === "/alternatives" || pathname?.startsWith("/alternatives/");
  const isDealsActive = pathname === "/deals" || pathname?.startsWith("/deals/");
  const isBlogActive = pathname === "/blog" || pathname?.startsWith("/blog/");
  const isPricingActive = pathname === "/pricing";
  const isDeveloperRoute =
    pathname === "/submit" ||
    pathname?.startsWith("/submit/") ||
    pathname === "/badge" ||
    pathname === "/prompts" ||
    pathname?.startsWith("/prompts/") ||
    pathname === "/dashboard" ||
    pathname === "/settings" ||
    pathname === "/onboarding" ||
    pathname === "/launch";
  const isDevelopersActive = isDeveloperRoute || openDropdown === "developers";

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

      {promoOffer?.enabled && pathname !== "/" && (
        <div className="border-b border-[#2997FF]/35 bg-[#0B254D] px-4 py-2 text-center text-[12.5px]">
          <Link
            href="/pricing"
            className="inline-flex flex-wrap items-center justify-center gap-x-2 gap-y-1 text-white/85 transition hover:text-white"
          >
            <SubmitMascotIcon className="h-3.5 w-3.5 shrink-0" />
            {promoOffer.badge && (
              <span className="font-semibold text-white">{promoOffer.badge}</span>
            )}
            <span>{promoOffer.bannerText}</span>
            <span className="inline-flex items-center font-semibold text-[#60A5FA]">
              {promoOffer.ctaLabel || "See pricing"} ›
            </span>
          </Link>
        </div>
      )}

      <header
        className="sticky top-0 z-40 border-b border-line bg-canvas/85 backdrop-blur-xl"
        onMouseLeave={() => setOpenDropdown(null)}
      >
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
          {/* Left: Brand + Search Pill */}
          <div className="flex items-center gap-2.5 sm:gap-3.5">
            <Link
              href="/"
              className="flex items-center gap-2 text-[16px] font-bold tracking-tight text-ink transition hover:opacity-85 sm:gap-2.5"
            >
              <PickMacAppsIcon className="h-6.5 w-6.5 shrink-0" />
              <span>PickMacApps</span>
            </Link>

            <button
              type="button"
              onClick={() => setSearchOpen(true)}
              aria-label="Search"
              className="inline-flex sm:hidden h-8.5 w-8.5 items-center justify-center rounded-full border border-line bg-surface text-ink transition hover:border-line-2 hover:bg-surface-2 cursor-pointer"
            >
              <Search className="h-4 w-4" />
            </button>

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
                          href="/open-source"
                          onClick={() => setOpenDropdown(null)}
                          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface-2 px-2.5 py-1 font-medium text-ink transition hover:border-line-2"
                        >
                          <span className="inline-flex h-4 w-4 items-center justify-center rounded-[5px] bg-emerald-500 text-white">
                            <Code2 className="h-2.5 w-2.5" />
                          </span>
                          <span>Open source</span>
                        </Link>
                        <Link
                          href="/offline"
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
              href="/deals"
              className={`rounded-lg px-2.5 py-1.5 transition ${
                isDealsActive
                  ? "text-accent font-semibold"
                  : "text-body hover:bg-surface-2 hover:text-ink"
              }`}
            >
              Deals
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
                    openDropdown === "developers" ? "rotate-180 " : ""
                  }${isDevelopersActive ? "text-accent" : "text-muted"}`}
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
                        icon: <SubmitMascotIcon className="h-4 w-4" />,
                        bg: "bg-[#2997FF]/15",
                      },
                      {
                        label: "Submit with your AI agent",
                        desc: "Paste your MCP link into Claude or Cursor",
                        href: "/submit#mcp",
                        icon: <AiSpeechBubbleIcon className="h-4 w-4" />,
                        bg: "bg-[#A855F7]/15",
                      },
                      {
                        label: "Get the badge",
                        desc: "A check mark and a followed link to your site",
                        href: "/badge",
                        icon: <VerifiedRibbonIcon className="h-4 w-4" />,
                        bg: "bg-[#22C55E]/15",
                      },
                      {
                        label: "Prompts for your agent",
                        desc: "Tasks to paste into Claude Code or Cursor",
                        href: "/prompts",
                        icon: <TerminalPromptIcon className="h-4 w-4" />,
                        bg: "bg-[#F43F5E]/15",
                      },
                      {
                        label: "Pricing",
                        desc: "Free launch, or feature your app",
                        href: "/pricing",
                        icon: <PriceTagFilledIcon className="h-4 w-4" />,
                        bg: "bg-[#F59E0B]/15",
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
            {user ? (
              <div className="inline-flex items-center gap-2">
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
                    <Link
                      href="/dashboard"
                      title="Dashboard"
                      aria-label="Dashboard"
                      className="inline-flex rounded-full transition hover:opacity-85"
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
                    </Link>
                  </>
                )}
              </div>
            ) : unclaimedAppCount > 0 ? (
              <ClaimButton href="/claim" variant="header" label="Claim your app" />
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
              className="inline-flex h-9 items-center gap-1.5 rounded-full bg-ink pr-4 pl-3 text-[13.5px] font-semibold text-canvas shadow-xs transition hover:opacity-90 max-[359px]:px-2.5"
            >
              <SubmitMascotIcon className="h-3.5 w-3.5 shrink-0" />
              <span>Submit</span>
            </Link>

            <button
              type="button"
              onClick={() => setMobileMenuOpen((prev) => !prev)}
              aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
              className="inline-flex lg:hidden h-9 w-9 items-center justify-center rounded-full border border-line bg-surface text-ink cursor-pointer"
            >
              {mobileMenuOpen ? <X className="h-4 w-4" /> : <Menu className="h-4 w-4" />}
            </button>
          </div>
        </div>

        {/* Mobile Dropdown Drawer (MacBase-style) */}
        {mobileMenuOpen && (
          <div className="max-h-[calc(100vh-4rem)] overflow-y-auto border-t border-line bg-canvas px-5 py-5 lg:hidden">
            {/* 1. Primary 2-column rounded cards */}
            <div className="grid grid-cols-2 gap-2 text-[13.5px] font-medium">
              {[
                { label: "Apps", href: "/apps" },
                { label: "Alternatives", href: "/alternatives" },
                { label: "Deals", href: "/deals" },
                { label: "Open Source", href: "/open-source" },
                { label: "Offline Apps", href: "/offline" },
                { label: "Featured", href: "/#featured" },
                { label: "Blog", href: "/blog" },
                { label: "All categories", href: "/categories" },
              ].map((item) => (
                <Link
                  key={item.label}
                  href={item.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-xl border border-line bg-surface px-3.5 py-2.5 text-ink transition hover:bg-surface-2"
                >
                  {item.label}
                </Link>
              ))}
            </div>

            {/* 2. Categories 2-column grid */}
            <div className="mt-5">
              <p className="px-1 text-[12px] font-medium text-muted">Categories</p>
              <div className="mt-2 grid grid-cols-2 gap-1.5">
                {navCategories.slice(0, 8).map((cat) => (
                  <Link
                    key={cat.slug}
                    href={`/categories/${cat.slug}`}
                    onClick={() => setMobileMenuOpen(false)}
                    className="flex items-center gap-2.5 rounded-xl px-2 py-2 text-[13px] font-medium text-ink transition hover:bg-surface"
                  >
                    <CategoryIcon slug={cat.slug} size="sm" />
                    <span className="truncate">{cat.name}</span>
                  </Link>
                ))}
              </div>
            </div>

            {/* 3. Developers 1-column list */}
            <div className="mt-5 border-t border-line pt-4">
              <p className="px-1 text-[12px] font-medium text-muted">Developers</p>
              <div className="mt-2 flex flex-col gap-0.5 text-[14px] font-medium">
                {[
                  { label: "Submit an app", href: "/submit" },
                  { label: "Submit with your AI agent", href: "/submit#mcp" },
                  { label: "Get the badge", href: "/badge" },
                  { label: "Prompts for your agent", href: "/prompts" },
                  { label: "Pricing", href: "/pricing" },
                ].map((item) => (
                  <Link
                    key={item.label}
                    href={item.href}
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-xl px-2 py-2 text-ink transition hover:bg-surface"
                  >
                    {item.label}
                  </Link>
                ))}
              </div>
            </div>

            {/* 4. Account / Claim */}
            <div className="mt-4 flex flex-wrap items-center gap-2 border-t border-line pt-4 text-[13.5px] font-medium">
              {!user && unclaimedAppCount > 0 && (
                <Link
                  href="/claim"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-full border border-accent/40 bg-accent/10 px-4 py-1.5 font-semibold text-accent"
                >
                  Claim your app
                </Link>
              )}
              {user ? (
                <>
                  <Link
                    href="/dashboard"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-full border border-line bg-surface px-4 py-1.5 text-ink"
                  >
                    Dashboard
                  </Link>
                  <Link
                    href="/settings"
                    onClick={() => setMobileMenuOpen(false)}
                    className="rounded-full border border-line bg-surface px-4 py-1.5 text-muted"
                  >
                    Settings
                  </Link>
                </>
              ) : (
                <Link
                  href="/login"
                  onClick={() => setMobileMenuOpen(false)}
                  className="rounded-full border border-line bg-surface px-4 py-1.5 text-ink"
                >
                  Sign in
                </Link>
              )}
            </div>
          </div>
        )}
      </header>
    </>
  );
}
