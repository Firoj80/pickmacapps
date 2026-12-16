"use client";

import { useState } from "react";
import { Check, Share2 } from "lucide-react";

export function CopyProfileLinkButton({
  username,
  label = "Share page",
  variant = "button",
}: {
  username: string;
  label?: string;
  variant?: "button" | "pill";
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const origin =
      typeof window !== "undefined" ? window.location.origin : "https://pickmacapps.store";
    const url = `${origin}/u/${encodeURIComponent(username)}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore clipboard errors
    }
  };

  if (variant === "pill") {
    return (
      <button
        type="button"
        onClick={handleCopy}
        className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-3.5 py-1.5 text-[12.5px] font-medium text-ink transition hover:bg-surface-2 cursor-pointer"
      >
        {copied ? (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-500" />
            <span className="text-emerald-500">Link copied</span>
          </>
        ) : (
          <>
            <Share2 className="h-3.5 w-3.5" />
            <span>{label}</span>
          </>
        )}
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={handleCopy}
      className="inline-flex items-center gap-1.5 rounded-full bg-accent px-4 py-2 text-[13px] font-semibold text-white transition hover:brightness-110 cursor-pointer"
    >
      {copied ? (
        <>
          <Check className="h-3.5 w-3.5" />
          <span>Link copied!</span>
        </>
      ) : (
        <>
          <Share2 className="h-3.5 w-3.5" />
          <span>{label}</span>
        </>
      )}
    </button>
  );
}
