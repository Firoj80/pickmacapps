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
        className={`group block rounded-[22px] border border-line bg-surface p-2 transition hover:border-accent/40 ${className}`}
      >
        <div className="flex items-center justify-between gap-3 rounded-[16px] border border-accent/20 bg-accent/[0.07] px-3.5 py-3 transition group-hover:bg-accent/[0.11]">
          <div className="flex min-w-0 items-center gap-2.5">
            <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[10px] bg-gradient-to-b from-[#3B82F6] to-[#2563EB] text-white shadow-sm shadow-blue-500/20">
              <BadgeCheck className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <span className="block truncate text-[13.5px] font-semibold leading-tight text-ink">
                {label}
              </span>
              <span className="mt-0.5 block truncate text-[11.5px] text-muted">
                Own this? Edit &amp; promote it.
              </span>
            </div>
          </div>
          <span className="shrink-0 rounded-full bg-accent px-3 py-1 text-[11.5px] font-semibold text-white shadow-xs transition group-hover:brightness-110">
            Claim →
          </span>
        </div>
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
