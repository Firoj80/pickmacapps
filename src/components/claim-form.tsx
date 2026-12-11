"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { BadgeCheck, ExternalLink } from "lucide-react";
import { InlineAlert } from "@/components/inline-alert";
import { useToast } from "@/components/toast";

export function ClaimForm({
  appId,
  appName,
  appWebsite,
}: {
  appId: string;
  appName: string;
  appWebsite?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [claimUrl, setClaimUrl] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setBusy(true);
    try {
      const res = await fetch("/api/user/claims", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ app_id: appId, claim_url: claimUrl.trim() }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Unable to submit your claim.");
        return;
      }
      setSubmitted(true);
      toast.success("Claim submitted for review.");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  if (submitted) {
    return (
      <div className="rounded-2xl border border-emerald-500/25 bg-emerald-500/10 p-5">
        <p className="flex items-center gap-2 text-[15px] font-semibold text-emerald-600 dark:text-emerald-400">
          <BadgeCheck className="h-5 w-5" />
          Claim submitted for {appName}
        </p>
        <p className="mt-2 text-[13.5px] leading-relaxed text-body">
          We&apos;ll verify your proof URL and bind the app to your account. Once approved,
          it will appear in your dashboard and launch picker.
        </p>
        <Link
          href="/dashboard"
          className="mt-4 inline-flex rounded-full bg-accent px-4 py-2 text-[13px] font-semibold text-white transition hover:brightness-110"
        >
          Go to dashboard
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label htmlFor="claim-url" className="block text-[13.5px] font-medium text-ink">
          Proof you own {appName}
        </label>
        <p className="mt-1 text-[12.5px] leading-relaxed text-muted">
          Link your app website, Mac App Store page, GitHub repo, or developer profile.
          {appWebsite && (
            <>
              {" "}
              Listed website:{" "}
              <a
                href={appWebsite}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
              >
                {appWebsite.replace(/^https?:\/\//, "").replace(/\/$/, "")}
                <ExternalLink className="h-3 w-3" />
              </a>
            </>
          )}
        </p>
        <input
          id="claim-url"
          type="url"
          required
          maxLength={2048}
          autoComplete="url"
          value={claimUrl}
          onChange={(event) => setClaimUrl(event.target.value)}
          placeholder="https://yourwebsite.com or https://apps.apple.com/…"
          className="mt-2.5 h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-[14px] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
        />
      </div>

      {error && <InlineAlert variant="error">{error}</InlineAlert>}

      <button
        type="submit"
        disabled={busy || !claimUrl.trim()}
        className="inline-flex h-11 items-center gap-2 rounded-full bg-accent px-5 text-[14px] font-semibold text-white transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
      >
        <BadgeCheck className="h-4 w-4" />
        {busy ? "Submitting…" : "Submit claim"}
      </button>
    </form>
  );
}
