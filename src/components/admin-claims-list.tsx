"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Check, ExternalLink, X } from "lucide-react";

export interface AdminClaimItem {
  id: string;
  appId: string;
  appName: string;
  appSlug: string;
  appWebsite: string;
  appIcon: string;
  userId: string | null;
  claimantName: string;
  claimantEmail: string;
  claimUrl: string;
  status: string;
  createdAt: string;
}

export function AdminClaimsList({ items }: { items: AdminClaimItem[] }) {
  const router = useRouter();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [handledIds, setHandledIds] = useState<Set<string>>(() => new Set());

  const handleAction = async (id: string, action: "approve" | "reject") => {
    setError("");
    setSuccess("");
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/claims/${id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Action failed.");
        return;
      }
      setHandledIds((current) => new Set(current).add(id));
      setSuccess(
        action === "reject"
          ? "Claim rejected."
          : "Claim approved — the app is now bound to the user.",
      );
      router.refresh();
    } catch {
      setError("Network error.");
    } finally {
      setBusyId(null);
    }
  };

  const visibleItems = items.filter((item) => !handledIds.has(item.id));

  return (
    <div className="space-y-3">
      {success && (
        <p
          role="status"
          className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 text-[13px] text-emerald-600 dark:text-emerald-400"
        >
          {success}
        </p>
      )}
      {error && (
        <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-[13px] text-rose-500">
          {error}
        </div>
      )}

      {visibleItems.length === 0 ? (
        <div className="rounded-3xl border border-line bg-surface p-10 text-center text-[14px] text-muted">
          No pending claims to review.
        </div>
      ) : (
        visibleItems.map((item) => (
          <div
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3.5">
              {item.appIcon ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.appIcon}
                  alt={item.appName}
                  width={44}
                  height={44}
                  className="h-11 w-11 shrink-0 rounded-xl border border-line object-cover"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-2 font-bold text-ink">
                  {(item.appName[0] || "A").toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-semibold text-ink">{item.appName}</span>
                  <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium capitalize text-muted">
                    {item.status}
                  </span>
                  {item.appSlug && (
                    <a
                      href={`/apps/${item.appSlug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-accent hover:underline"
                    >
                      /apps/{item.appSlug} <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11.5px] text-muted">
                  <span>
                    Claimed by{" "}
                    <span className="font-medium text-ink">
                      {item.claimantName || item.claimantEmail || item.userId || "unknown user"}
                    </span>
                    {item.claimantEmail && item.claimantName ? ` (${item.claimantEmail})` : ""}
                  </span>
                  <span>·</span>
                  <span>{new Date(item.createdAt).toLocaleDateString("en-US")}</span>
                </div>
                <div className="mt-1.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12px]">
                  <a
                    href={item.claimUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 font-medium text-accent hover:underline"
                  >
                    Proof URL <ExternalLink className="h-3 w-3" />
                  </a>
                  {item.appWebsite && (
                    <a
                      href={item.appWebsite}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-muted hover:text-ink hover:underline"
                    >
                      App website <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
              </div>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={busyId === item.id}
                onClick={() => handleAction(item.id, "approve")}
                className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-[12.5px] font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50 cursor-pointer"
              >
                <Check className="h-3.5 w-3.5" />
                Approve
              </button>
              <button
                type="button"
                disabled={busyId === item.id}
                onClick={() => handleAction(item.id, "reject")}
                className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas px-3.5 py-1.5 text-[12.5px] font-semibold text-rose-500 transition hover:bg-rose-500/10 disabled:opacity-50 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Reject
              </button>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
