"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import type { AppItem } from "@/lib/catalog-types";
import { OptimizedImage } from "@/components/optimized-image";

const FAN_PRESETS = [
  { rotate: -3.5, translateY: 0 },
  { rotate: -1.5, translateY: 2 },
  { rotate: 2.5, translateY: -2 },
  { rotate: 1.5, translateY: 0 },
  { rotate: -2.5, translateY: 2 },
  { rotate: 0, translateY: -1 },
  { rotate: 3, translateY: 1 },
  { rotate: -2, translateY: 0 },
];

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
    <div className="relative flex items-center justify-center py-1 overflow-visible">
      {apps.slice(0, 8).map((app, idx) => {
        const isHovered = hoveredSlug === app.slug;
        const preset = FAN_PRESETS[idx % FAN_PRESETS.length];
        const hasDemo = Boolean(app.demo && !/\.mp4($|\?)/i.test(app.demo));

        return (
          <div
            key={app.slug}
            className="relative shrink-0"
            style={{ zIndex: isHovered ? 50 : idx + 1, marginLeft: idx === 0 ? 0 : -14 }}
            onMouseEnter={() => show(app.slug)}
            onMouseLeave={hide}
          >
            <Link
              href={`/apps/${app.slug}`}
              title={app.name}
              style={{
                transform: isHovered
                  ? "rotate(0deg) translateY(-6px) scale(1.08)"
                  : `rotate(${preset.rotate}deg) translateY(${preset.translateY}px)`,
              }}
              className={`relative block h-9 w-9 sm:h-10 sm:w-10 overflow-hidden rounded-[11px] bg-surface ring-2 ring-canvas shadow-md transition-all duration-200 ${
                isHovered ? "ring-accent shadow-xl" : "hover:ring-line-2"
              }`}
            >
              <OptimizedImage
                src={app.icon}
                alt={app.name}
                fill
                sizes="40px"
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
    </div>
  );
}
