"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { CalendarDays, Check, Copy, ExternalLink } from "lucide-react";

export interface AdminDailyApprovedApp {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  icon: string;
  categoryName: string;
  tier: "golden" | "fast_track" | "blue" | "free";
  makerName: string;
  xHandle: string;
  createdAt: string;
}

export interface AdminDailyApprovedGroup {
  date: string;
  label: string;
  apps: AdminDailyApprovedApp[];
}

function tierBadge(tier: AdminDailyApprovedApp["tier"]) {
  if (tier === "golden") {
    return (
      <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[10.5px] font-semibold text-amber-400">
        Golden
      </span>
    );
  }
  if (tier === "fast_track") {
    return (
      <span className="rounded-full bg-orange-500/20 px-2 py-0.5 text-[10.5px] font-semibold text-orange-400">
        Fast Track
      </span>
    );
  }
  if (tier === "blue") {
    return (
      <span className="rounded-full bg-blue-500/20 px-2 py-0.5 text-[10.5px] font-semibold text-blue-400">
        Blue Badge
      </span>
    );
  }
  return (
    <span className="rounded-full bg-white/10 px-2 py-0.5 text-[10.5px] font-semibold text-zinc-300">
      Free
    </span>
  );
}

export function AdminDailyApproved({ groups }: { groups: AdminDailyApprovedGroup[] }) {
  const [copiedDate, setCopiedDate] = useState<string | null>(null);

  const handleCopyDailyPost = async (group: AdminDailyApprovedGroup) => {
    const lines = [
      `New Mac apps on PickMacApps (${group.label}) 🚀`,
      ``,
      ...group.apps.slice(0, 6).map((app) => {
        const mention = app.xHandle ? ` by @${app.xHandle}` : app.makerName ? ` by ${app.makerName}` : "";
        return `• ${app.name}${mention}`;
      }),
      ``,
      `Explore all 👇`,
      `https://pickmacapps.store/apps`,
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopiedDate(group.date);
      window.setTimeout(() => setCopiedDate(null), 2000);
    } catch {
      // Ignore clipboard error
    }
  };

  if (groups.length === 0) {
    return (
      <div className="rounded-3xl border border-black/5 bg-white p-10 text-center text-sm text-zinc-500 dark:border-white/10 dark:bg-[#141416] dark:text-zinc-400">
        No recently approved apps found.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {groups.map((group) => (
        <section
          key={group.date}
          aria-label={`Approved apps for ${group.label}`}
          className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#16161c] via-[#121216] to-[#0d0d11] p-5 text-white shadow-md sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-white/10 pb-4">
            <div className="flex items-center gap-3">
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-blue-500/15 text-blue-400">
                <CalendarDays className="h-4.5 w-4.5" />
              </span>
              <div>
                <h2 className="text-[16px] font-bold tracking-tight text-white">
                  {group.label}
                </h2>
                <p className="text-xs text-zinc-400">
                  {group.apps.length} approved {group.apps.length === 1 ? "app" : "apps"} on PickMacApps
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => void handleCopyDailyPost(group)}
              className="inline-flex cursor-pointer items-center gap-1.5 rounded-full bg-white px-3.5 py-1.5 text-xs font-semibold text-zinc-950 transition hover:bg-white/90"
            >
              {copiedDate === group.date ? (
                <Check className="h-3.5 w-3.5 text-emerald-600" />
              ) : (
                <Copy className="h-3.5 w-3.5" />
              )}
              <span>{copiedDate === group.date ? "Copied!" : "Copy Daily X Post"}</span>
            </button>
          </div>

          <div className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2">
            {group.apps.map((app) => (
              <div
                key={app.id}
                className="flex items-center justify-between gap-3 rounded-2xl border border-white/10 bg-white/[0.04] p-3.5"
              >
                <div className="flex min-w-0 items-center gap-3">
                  {app.icon ? (
                    <Image
                      src={app.icon}
                      alt={app.name}
                      width={40}
                      height={40}
                      unoptimized
                      className="h-10 w-10 shrink-0 rounded-xl border border-white/15 object-cover"
                    />
                  ) : (
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/10 font-bold">
                      {(app.name[0] || "A").toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <Link
                        href={`/apps/${app.slug}`}
                        target="_blank"
                        className="truncate text-[14px] font-semibold text-white hover:underline"
                      >
                        {app.name}
                      </Link>
                      {tierBadge(app.tier)}
                    </div>
                    <p className="mt-0.5 truncate text-xs text-zinc-400">
                      {app.tagline}
                    </p>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-[11px] text-zinc-400">
                      <span>{app.categoryName}</span>
                      {app.makerName && <span>· by {app.makerName}</span>}
                      {app.xHandle && (
                        <a
                          href={`https://x.com/${encodeURIComponent(app.xHandle)}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-0.5 font-medium text-blue-300 hover:underline"
                        >
                          @{app.xHandle} <ExternalLink className="h-2.5 w-2.5" />
                        </a>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}
