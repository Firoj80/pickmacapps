"use client";

import { useEffect, useState } from "react";

const MINILYTICS_LIVE_URL =
  "https://minilytics.firojstats.workers.dev/api/public/live/5q3e1c3f5d0d1518";
const REFRESH_INTERVAL_MS = 30_000;

interface LiveResponse {
  online?: unknown;
}

export function LiveVisitorBadge({ className = "" }: { className?: string }) {
  const [online, setOnline] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    const fetchLiveCount = async () => {
      if (typeof document !== "undefined" && document.visibilityState !== "visible") {
        return;
      }
      try {
        const res = await fetch(MINILYTICS_LIVE_URL, {
          method: "GET",
          cache: "no-store",
        });
        if (!res.ok) return;
        const data = (await res.json()) as LiveResponse;
        if (!active) return;
        if (typeof data.online === "number" && Number.isFinite(data.online) && data.online >= 0) {
          setOnline(Math.floor(data.online));
        }
      } catch {
        // Silently ignore network errors so rendering never breaks
      }
    };

    void fetchLiveCount();

    const interval = window.setInterval(() => {
      if (document.visibilityState === "visible") {
        void fetchLiveCount();
      }
    }, REFRESH_INTERVAL_MS);

    const onVisibilityChange = () => {
      if (document.visibilityState === "visible") {
        void fetchLiveCount();
      }
    };
    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      active = false;
      window.clearInterval(interval);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    };
  }, []);

  const isLiveCount = typeof online === "number" && online > 0;
  const label = !isLiveCount
    ? "Live"
    : online === 1
      ? "1 person viewing"
      : `${online.toLocaleString()} online now`;

  return (
    <span
      className={`inline-flex items-center gap-2 rounded-full border border-line bg-surface px-3 py-1 text-[12px] font-medium text-muted shadow-2xs ${className}`}
      aria-live="polite"
    >
      <span className="relative flex h-2 w-2 shrink-0" aria-hidden="true">
        {isLiveCount && (
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-75" />
        )}
        <span
          className={`relative inline-flex h-2 w-2 rounded-full ${
            isLiveCount ? "bg-emerald-500" : "bg-emerald-500/60"
          }`}
        />
      </span>
      <span className="tabular-nums text-ink">{label}</span>
    </span>
  );
}
