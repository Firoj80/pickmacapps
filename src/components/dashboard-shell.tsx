import type { ReactNode } from "react";
import { DashboardSidebar, type DashboardSection } from "@/components/dashboard-sidebar";

/**
 * Shared shell for every signed-in area (dashboard, claimed apps, settings)
 * so all dashboard pages use the same container width and sidebar.
 */
export const DASHBOARD_CONTAINER_CLASS =
  "mx-auto w-full max-w-[1140px] flex-1 px-4 pt-10 pb-20 sm:px-6 lg:px-8";

export function DashboardShell({
  name,
  username,
  email,
  avatarUrl,
  active,
  myAppsCount,
  pendingCount,
  children,
}: {
  name: string;
  username?: string;
  email?: string;
  avatarUrl?: string;
  active: DashboardSection;
  myAppsCount?: number;
  pendingCount?: number;
  children: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-5 lg:flex-row lg:gap-10">
      <DashboardSidebar
        name={name}
        username={username}
        email={email}
        avatarUrl={avatarUrl}
        active={active}
        myAppsCount={myAppsCount}
        pendingCount={pendingCount}
      />
      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
}
