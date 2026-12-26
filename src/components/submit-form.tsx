"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";

export function SubmitForm({
  unclaimed = false,
  initialPlan = null,
}: {
  unclaimed?: boolean;
  initialPlan?: "free" | "no_badge" | "week" | "month" | null;
} = {}) {
  const router = useRouter();
  const [url, setUrl] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleContinue = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!url.trim()) return;
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/submit/draft", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ url: url.trim(), unclaimed }),
      });
      const json = (await res.json()) as { ok?: boolean; id?: string; error?: string };
      if (!res.ok || !json.id) {
        setError(json.error || "Could not start your draft. Please try again.");
        setLoading(false);
        return;
      }
      const nextUrl = unclaimed
        ? `/meadmin/apps/${json.id}/edit`
        : initialPlan
          ? `/submit/${json.id}?plan=${initialPlan}`
          : `/submit/${json.id}`;
      router.push(nextUrl);
    } catch {
      setError("Network error. Please try again.");
      setLoading(false);
    }
  };

  return (
    <form onSubmit={handleContinue} className="w-full text-left">
      <label htmlFor="submit-link" className="mb-2 block text-[14px] font-semibold text-ink">
        Mac App Store, website or GitHub link
      </label>

      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
        <input
          id="submit-link"
          type="text"
          required
          disabled={loading}
          value={url}
          onChange={(e) => setUrl(e.target.value)}
          placeholder="apps.apple.com/app/... or yourapp.com"
          className="h-12 min-w-0 flex-1 rounded-full border border-line bg-surface px-5 text-[15px] text-ink placeholder:text-muted/60 outline-none transition focus:border-accent focus:bg-canvas focus:ring-2 focus:ring-accent/25 disabled:opacity-60"
        />
        <button
          type="submit"
          disabled={loading || !url.trim()}
          className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-accent px-6 text-[15px] font-medium text-white transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
        >
          {loading ? (
            <>
              <Loader2 className="h-4 w-4 animate-spin" />
              <span>Reading…</span>
            </>
          ) : (
            "Continue"
          )}
        </button>
      </div>

      {loading ? (
        <p className="mt-2.5 text-[12.5px] text-accent">
          Reading your app’s page and filling in the listing. This can take up to half a minute.
        </p>
      ) : (
        <p className="mt-2.5 text-[12.5px] leading-relaxed text-muted">
          A Mac App Store link brings the icon, screenshots and description with it. A GitHub link lists it as open source.
        </p>
      )}

      {error && (
        <p className="mt-3 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-[13px] text-rose-500">
          {error}
        </p>
      )}
    </form>
  );
}
