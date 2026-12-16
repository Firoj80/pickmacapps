import Link from "next/link";
import { BadgeCheck } from "lucide-react";

export function ClaimButton({
  appId,
  appSlug,
  href,
  label = "Claim your app",
  variant = "pill",
  className = "",
}: {
  appId?: string;
  appSlug?: string;
  href?: string;
  label?: string;
  variant?: "pill" | "header" | "card";
  className?: string;
}) {
  const claimTarget = appSlug || appId;
  const target = href ?? (claimTarget ? `/claim/${claimTarget}` : "/claim");

  if (variant === "card") {
    return (
      <Link
        href={target}
        className={`block rounded-2xl border border-accent/30 bg-accent/10 p-4 transition hover:bg-accent/15 ${className}`}
      >
        <span className="flex items-center gap-2 text-[14px] font-semibold text-ink">
          <BadgeCheck className="h-4.5 w-4.5 shrink-0 text-accent" />
          {label}
        </span>
        <span className="mt-1.5 block text-[12.5px] leading-relaxed text-muted">
          Is this your app? Claim it to edit the listing and launch featured placements. We
          review each claim manually.
        </span>
      </Link>
    );
  }

  if (variant === "header") {
    return (
      <Link
        href={target}
        className={`hidden sm:inline-flex items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 px-3.5 py-1.5 text-[13px] font-semibold text-accent transition hover:bg-accent/20 ${className}`}
      >
        <BadgeCheck className="h-3.5 w-3.5" />
        {label}
      </Link>
    );
  }

  return (
    <Link
      href={target}
      className={`inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-[13.5px] font-semibold text-white shadow-xs transition hover:brightness-110 ${className}`}
    >
      <BadgeCheck className="h-4 w-4" />
      {label}
    </Link>
  );
}
