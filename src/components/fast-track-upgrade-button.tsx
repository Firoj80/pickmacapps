"use client";

import { useState } from "react";
import { Zap } from "lucide-react";

export function FastTrackUpgradeButton({
  submissionId,
  priceLabel,
  compact = false,
}: {
  submissionId: string;
  priceLabel?: string | null;
  compact?: boolean;
}) {
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleUpgrade = async () => {
    setError("");
    setLoading(true);
    try {
      const res = await fetch("/api/checkout/fast-track", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ submissionId }),
      });
      const json = (await res.json()) as { checkoutUrl?: string; error?: string };
      if (!res.ok || !json.checkoutUrl) {
        setError(json.error || "Unable to start Fast Track checkout.");
        setLoading(false);
        return;
      }
      window.location.href = json.checkoutUrl;
    } catch {
      setError("Network error while starting Fast Track checkout.");
      setLoading(false);
    }
  };

  return (
    <div className={`flex flex-col gap-1 ${compact ? "items-start sm:items-end" : "w-full items-stretch sm:w-auto sm:items-end"}`}>
      <button
        type="button"
        onClick={handleUpgrade}
        disabled={loading}
        className={`inline-flex cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-full bg-amber-500 font-semibold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-60 ${
          compact ? "px-3 py-1.5 text-[12px]" : "w-full px-4 py-2.5 text-[13px] sm:w-auto sm:py-1.5"
        }`}
      >
        <Zap className="h-3.5 w-3.5 shrink-0 fill-current" />
        <span>
          {loading
            ? "Redirecting…"
            : priceLabel
              ? `Launch now with Fast Track (${priceLabel})`
              : "Launch now with Fast Track"}
        </span>
      </button>
      {error && <p className="text-[11.5px] text-red-500">{error}</p>}
    </div>
  );
}
