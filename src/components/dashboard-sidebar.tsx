"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, BarChart3, LayoutGrid, LogOut, Tag, User } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { OptimizedImage } from "@/components/optimized-image";

export type DashboardSection = "overview" | "apps" | "deals" | "claimed" | "profile";

const NAV_ITEMS: Array<{
  id: DashboardSection;
  label: string;
  href: string;
  icon: typeof LayoutGrid;
}> = [
  { id: "overview", label: "Overview", href: "/dashboard", icon: BarChart3 },
  { id: "apps", label: "My Apps", href: "/dashboard?tab=apps", icon: LayoutGrid },
  { id: "deals", label: "Member Deals", href: "/dashboard?tab=deals", icon: Tag },
  { id: "claimed", label: "Pending Claims", href: "/dashboard?tab=claimed", icon: BadgeCheck },
  { id: "profile", label: "Edit Profile", href: "/settings", icon: User },
];

export function DashboardSidebar({
  name,
  username,
  email,
  avatarUrl,
  active,
  myAppsCount,
  dealsCount,
  pendingCount,
}: {
  name: string;
  username?: string;
  email?: string;
  avatarUrl?: string;
  active: DashboardSection;
  myAppsCount?: number;
  dealsCount?: number;
  pendingCount?: number;
}) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  const handleLogout = async () => {
    setBusy(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (supabase) {
        await supabase.auth.signOut();
      }
      router.push("/");
      router.refresh();
    } finally {
      setBusy(false);
    }
  };

  const countFor = (id: DashboardSection) =>
    id === "apps"
      ? myAppsCount
      : id === "deals"
        ? dealsCount
        : id === "claimed"
          ? pendingCount
          : undefined;

  return (
    <aside aria-label="Dashboard" className="w-full shrink-0 lg:w-60">
      <div className="hidden items-center gap-3 rounded-2xl border border-line bg-surface p-4 lg:flex">
        {avatarUrl ? (
          <OptimizedImage
            src={avatarUrl}
            alt={name}
            width={44}
            height={44}
            className="h-11 w-11 shrink-0 rounded-full border border-line object-cover"
          />
        ) : (
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-accent/10 text-[15px] font-bold text-accent">
            {(name?.trim()?.[0] || "?").toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <p className="truncate text-[14px] font-semibold text-ink">{name}</p>
          {username && <p className="truncate text-[12.5px] text-muted">@{username}</p>}
          {email && <p className="truncate text-[11.5px] text-muted">{email}</p>}
        </div>
      </div>

      <nav
        aria-label="Dashboard navigation"
        className="mt-0 grid grid-cols-2 gap-1.5 rounded-2xl border border-line bg-surface p-2 sm:grid-cols-3 lg:mt-4 lg:flex lg:flex-col lg:gap-1 lg:border-0 lg:bg-transparent lg:p-0"
      >
        {NAV_ITEMS.filter(
          (item) => item.id !== "claimed" || (typeof pendingCount === "number" && pendingCount > 0),
        ).map((item) => {
          const Icon = item.icon;
          const count = countFor(item.id);
          const isActive = active === item.id;
          return (
            <Link
              key={item.id}
              href={item.href}
              aria-current={isActive ? "page" : undefined}
              className={`flex items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-[13px] sm:text-[13.5px] lg:justify-start lg:gap-2.5 lg:text-[14px] transition ${
                isActive
                  ? "bg-accent/10 font-semibold text-accent"
                  : "text-body hover:bg-surface-2 hover:text-ink"
              }`}
            >
              <span className="flex min-w-0 items-center gap-2 lg:gap-2.5">
                <Icon className="h-4 w-4 shrink-0 lg:h-4.5 lg:w-4.5" />
                <span className="truncate">{item.label}</span>
              </span>
              {typeof count === "number" && count > 0 && (
                <span
                  className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold lg:ml-auto ${
                    isActive ? "bg-accent text-white" : "bg-surface-2 text-muted"
                  }`}
                >
                  {count}
                </span>
              )}
            </Link>
          );
        })}

        <button
          type="button"
          disabled={busy}
          onClick={handleLogout}
          className="flex items-center gap-2 rounded-xl px-3 py-2.5 text-left text-[13px] sm:text-[13.5px] lg:gap-2.5 lg:text-[14px] text-rose-500 transition hover:bg-rose-500/10 disabled:opacity-50 lg:mt-2 cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0 lg:h-4.5 lg:w-4.5" />
          <span>{busy ? "Signing out…" : "Logout"}</span>
        </button>
      </nav>
    </aside>
  );
}
