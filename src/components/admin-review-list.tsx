"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { Check, ExternalLink, Lock, X } from "lucide-react";
import { normalizeAppUrl } from "@/lib/app-identity";
import { InlineAlert } from "@/components/inline-alert";
import { useToast } from "@/components/toast";

export interface AdminSubmissionItem {
  id: string;
  appName: string;
  tagline: string;
  website: string;
  icon: string;
  email: string;
  status: string;
  submissionTier?: string;
  scheduledFor?: string;
  categoryName: string;
  badgeOk: boolean;
  dealOffer: string;
  createdAt: string;
}

export function AdminReviewList({
  items,
  mode = "review",
  emptyMessage,
}: {
  items: AdminSubmissionItem[];
  mode?: "review" | "restore";
  emptyMessage?: string;
}) {
  const router = useRouter();
  const { toast } = useToast();
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [handledIds, setHandledIds] = useState<Set<string>>(() => new Set());
  const todayIso = new Date().toISOString().slice(0, 10);

  const getScheduleLock = (item: AdminSubmissionItem) => {
    if (mode !== "review" || item.submissionTier === "fast_track" || !item.scheduledFor) {
      return { locked: false, label: "" };
    }
    const scheduledDate = item.scheduledFor.slice(0, 10);
    if (scheduledDate <= todayIso) {
      return { locked: false, label: "" };
    }
    const label = new Intl.DateTimeFormat("en-US", {
      month: "short",
      day: "numeric",
      timeZone: "UTC",
    }).format(new Date(`${scheduledDate}T00:00:00.000Z`));
    return { locked: true, label };
  };

  const duplicateIds = new Set<string>();
  const seenUrls = new Set<string>();
  const seenNameSubmitters = new Set<string>();
  for (const item of items) {
    const url = normalizeAppUrl(item.website);
    const nameSubmitter = `${item.appName.trim().toLowerCase()}|${item.email.trim().toLowerCase()}`;
    if ((url && seenUrls.has(url)) || (item.email && seenNameSubmitters.has(nameSubmitter))) {
      duplicateIds.add(item.id);
    }
    if (url) seenUrls.add(url);
    if (item.email) seenNameSubmitters.add(nameSubmitter);
  }

  const handleAction = async (id: string, action: "approve" | "reject") => {
    setError("");
    setSuccess("");
    setBusyId(id);
    try {
      const res = await fetch(`/api/admin/submissions/${id}`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = (await res.json()) as {
        status?: string;
        scheduledFor?: string;
        error?: string;
      };
      if (!res.ok) {
        setError(json.error || "Action failed.");
        return;
      }
      setHandledIds((current) => new Set(current).add(id));
      const scheduledLabel = json.scheduledFor
        ? new Intl.DateTimeFormat("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
            timeZone: "UTC",
          }).format(new Date(json.scheduledFor))
        : "";
      const successMessage =
        action === "reject"
          ? "Submission rejected."
          : mode === "restore"
            ? "App listing restored."
            : json.status === "scheduled"
              ? `Submission approved and scheduled for ${scheduledLabel}.`
              : "Submission approved and app published.";
      setSuccess(successMessage);
      toast.success(successMessage);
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
      {success && <InlineAlert variant="success">{success}</InlineAlert>}
      {error && <InlineAlert variant="error">{error}</InlineAlert>}

      {visibleItems.length === 0 ? (
        <div className="rounded-3xl border border-line bg-surface p-10 text-center text-[14px] text-muted">
          {emptyMessage ||
            (mode === "restore" ? "No approved listings need restoring." : "No pending submissions to review.")}
        </div>
      ) : visibleItems.map((item) => {
        const lock = getScheduleLock(item);
        return (
        <div
          key={item.id}
          className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4"
        >
          <div className="flex min-w-0 flex-1 items-center gap-3.5">
            {item.icon ? (
              <Image
                src={item.icon}
                alt={item.appName}
                width={44}
                height={44}
                unoptimized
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
                {item.submissionTier === "fast_track" && (
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-[11px] font-semibold text-amber-500">
                    ⚡ Fast Track (2–5h)
                  </span>
                )}
                {item.submissionTier !== "fast_track" && item.scheduledFor && (
                  <span className="rounded-full bg-sky-500/15 px-2 py-0.5 text-[11px] font-semibold text-sky-500">
                    Scheduled:{" "}
                    {new Intl.DateTimeFormat("en-US", {
                      month: "short",
                      day: "numeric",
                      timeZone: "UTC",
                    }).format(new Date(item.scheduledFor))}
                  </span>
                )}
                <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium capitalize text-muted">
                  {item.status}
                </span>
                {duplicateIds.has(item.id) && (
                  <span className="rounded-full bg-rose-500/10 px-2 py-0.5 text-[11px] font-semibold text-rose-500">
                    Possible duplicate
                  </span>
                )}
                {item.badgeOk && (
                  <span className="rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-500">
                    Badge verified
                  </span>
                )}
                {item.dealOffer && (
                  <span className="rounded-full bg-amber-500/15 px-2 py-0.5 text-[11px] font-semibold text-amber-500">
                    {item.dealOffer}
                  </span>
                )}
              </div>
              <p className="truncate text-[13px] text-muted">{item.tagline}</p>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-[11.5px] text-muted">
                <span>{item.categoryName}</span>
                <span>·</span>
                {item.email && <span>{item.email}</span>}
                {item.website && (
                  <a
                    href={item.website}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 text-accent hover:underline"
                  >
                    Website <ExternalLink className="h-3 w-3" />
                  </a>
                )}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busyId === item.id || lock.locked}
              title={
                lock.locked
                  ? `Scheduled for ${lock.label}. Can only be approved on or after its scheduled date.`
                  : undefined
              }
              onClick={() => handleAction(item.id, "approve")}
              className="inline-flex items-center gap-1 rounded-full bg-emerald-600 px-3.5 py-1.5 text-[12.5px] font-semibold text-white transition hover:bg-emerald-500 disabled:cursor-not-allowed disabled:bg-zinc-600 disabled:opacity-60 cursor-pointer"
            >
              {lock.locked ? (
                <>
                  <Lock className="h-3.5 w-3.5" />
                  <span>Unlocks {lock.label}</span>
                </>
              ) : (
                <>
                  <Check className="h-3.5 w-3.5" />
                  <span>{mode === "restore" ? "Restore listing" : "Approve"}</span>
                </>
              )}
            </button>
            {mode === "review" && (
              <button
                type="button"
                disabled={busyId === item.id}
                onClick={() => handleAction(item.id, "reject")}
                className="inline-flex items-center gap-1 rounded-full border border-line bg-canvas px-3.5 py-1.5 text-[12.5px] font-semibold text-rose-500 transition hover:bg-rose-500/10 disabled:opacity-50 cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                Reject
              </button>
            )}
          </div>
        </div>
        );
      })}
    </div>
  );
}
