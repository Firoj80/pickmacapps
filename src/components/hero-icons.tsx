"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import type { AppItem } from "@/lib/catalog-types";
import { OptimizedImage } from "@/components/optimized-image";

export function HeroIcons({ apps }: { apps: AppItem[] }) {
  const [hoveredSlug, setHoveredSlug] = useState<string | null>(null);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  if (apps.length === 0) return null;

  const show = (slug: string) => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setHoveredSlug(slug);
  };

  const hide = () => {
    timerRef.current = setTimeout(() => setHoveredSlug(null), 130);
  };

  return (
    <div
      className="hero-drift relative flex items-center justify-center gap-3 py-2 sm:gap-4 overflow-visible"
      style={{ animationPlayState: hoveredSlug ? "paused" : "running" }}
    >
      {apps.slice(0, 4).map((app, idx) => {
        const isHovered = hoveredSlug === app.slug;
        const hasDemo = Boolean(app.demo && !/\.mp4($|\?)/i.test(app.demo));

        return (
          <div
            key={app.slug}
            className="relative shrink-0"
            style={{ zIndex: isHovered ? 50 : idx + 1 }}
            onMouseEnter={() => show(app.slug)}
            onMouseLeave={hide}
          >
            <Link
              href={`/apps/${app.slug}`}
              title={app.name}
              className={`relative block h-13 w-13 sm:h-[60px] sm:w-[60px] overflow-hidden rounded-[15px] sm:rounded-[17px] bg-surface border border-line shadow-md transition-all duration-200 ease-[cubic-bezier(0.4,0,0.2,1)] ${
                isHovered
                  ? "-translate-y-1.5 scale-110 ring-2 ring-accent border-transparent shadow-[0_12px_28px_-6px_rgba(0,122,255,0.45)]"
                  : "hover:-translate-y-1.5 hover:scale-110 hover:border-line-2"
              }`}
            >
              <OptimizedImage
                src={app.icon}
                alt={app.name}
                fill
                sizes="60px"
                className="h-full w-full object-cover"
              />
            </Link>

            {/* Hover Preview Popover */}
            <div
              className={`absolute left-0 top-full z-50 w-64 pt-3 transition-all duration-150 ${
                isHovered
                  ? "visible translate-y-0 opacity-100 pointer-events-auto"
                  : "invisible translate-y-1 opacity-0 pointer-events-none"
              }`}
            >
              <Link
                href={`/apps/${app.slug}`}
                className="block overflow-hidden rounded-2xl border border-line bg-surface shadow-2xl"
              >
                <div className="relative aspect-16/10 w-full overflow-hidden border-b border-line bg-surface-2">
                  {hasDemo ? (
                    <OptimizedImage
                      src={app.demo}
                      alt={`${app.name} preview`}
                      fill
                      sizes="256px"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center">
                      <OptimizedImage
                        src={app.icon}
                        alt={app.name}
                        width={40}
                        height={40}
                        className="h-10 w-10 rounded-xl"
                      />
                    </div>
                  )}
                </div>
                <div className="flex items-start gap-2.5 p-3">
                  <OptimizedImage
                    src={app.icon}
                    alt={app.name}
                    width={32}
                    height={32}
                    className="h-8 w-8 shrink-0 rounded-lg border border-line object-cover"
                  />
                  <div className="min-w-0">
                    <p className="truncate text-[13px] font-semibold text-ink">{app.name}</p>
                    <p className="mt-0.5 line-clamp-2 text-[11.5px] leading-snug text-muted">
                      {app.tagline}
                    </p>
                  </div>
                </div>
              </Link>
            </div>
          </div>
        );
      })}

      {/* 5th slot: Submit your app CTA */}
      <Link
        href="/submit"
        data-ml-goal="signup_click"
        title="Submit your Mac app"
        className="group flex h-13 w-13 shrink-0 flex-col items-center justify-center gap-0.5 rounded-[15px] border border-dashed border-orange-500/70 bg-orange-500/10 text-orange-400 shadow-[0_0_24px_-4px_rgba(249,115,22,0.4)] transition-all duration-200 hover:-translate-y-1 hover:scale-105 hover:border-orange-400 hover:bg-orange-500/15 hover:text-orange-300 sm:h-[60px] sm:w-[60px] sm:rounded-[17px]"
      >
        <Plus className="h-4 w-4 stroke-[2.2] transition-transform duration-200 group-hover:scale-110" />
        <span className="text-[10.5px] font-semibold leading-none tracking-tight sm:text-[11px]">
          Yours
        </span>
      </Link>
    </div>
  );
}
