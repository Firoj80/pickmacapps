"use client";

import Link, { type LinkProps } from "next/link";
import type { AnchorHTMLAttributes, ReactNode } from "react";

function sendClickBeacon(appId: string, source: "featured_card" | "outbound_website") {
  if (!appId || typeof navigator === "undefined") return;
  const payload = JSON.stringify({ appId, source });
  if (typeof navigator.sendBeacon === "function") {
    navigator.sendBeacon("/api/track/click", payload);
    return;
  }
  void fetch("/api/track/click", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: payload,
    keepalive: true,
  }).catch(() => undefined);
}

export function TrackedFeaturedLink({
  appId,
  children,
  className,
  ...props
}: LinkProps & {
  appId: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <Link
      {...props}
      className={className}
      onClick={() => sendClickBeacon(appId, "featured_card")}
    >
      {children}
    </Link>
  );
}

export function TrackedOutboundLink({
  appId,
  children,
  ...props
}: AnchorHTMLAttributes<HTMLAnchorElement> & {
  appId: string;
  children: ReactNode;
}) {
  return (
    <a
      {...props}
      onClick={() => sendClickBeacon(appId, "outbound_website")}
    >
      {children}
    </a>
  );
}
