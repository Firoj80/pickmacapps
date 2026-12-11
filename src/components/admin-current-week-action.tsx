"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function AdminCurrentWeekAction() {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const moveApprovedAppsToCurrentWeek = async () => {
    setBusy(true);
    setMessage("");
    setError("");

    try {
      const response = await fetch("/api/admin/submissions/current-week", {
        method: "POST",
      });
      const result = (await response.json()) as {
        updatedApps?: number;
        unmatchedSubmissions?: number;
        error?: string;
      };

      if (!response.ok) {
        setError(result.error || "Unable to update app listing dates.");
        if (result.updatedApps) router.refresh();
        return;
      }

      const unmatched =
        result.unmatchedSubmissions && result.unmatchedSubmissions > 0
          ? ` ${result.unmatchedSubmissions} approved submissions still need their listing restored below.`
          : "";
      setMessage(
        `${result.updatedApps ?? 0} approved app listings moved to This week.${unmatched}`,
      );
      router.refresh();
    } catch {
      setError("Network error while updating app listing dates.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <section className="rounded-2xl border border-blue-500/20 bg-blue-500/5 p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-lg font-bold tracking-tight">Current week listing order</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Move each app represented by an approved submission into the current 7-day group.
            Pending and rejected submissions are left unchanged.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => void moveApprovedAppsToCurrentWeek()}
          className="rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 disabled:opacity-50"
        >
          {busy ? "Updating…" : "Move approved apps to This week"}
        </button>
      </div>
      {(error || message) && (
        <p
          role={error ? "alert" : "status"}
          className={`mt-4 text-sm ${error ? "text-rose-600 dark:text-rose-400" : "text-blue-700 dark:text-blue-300"}`}
        >
          {error || message}
        </p>
      )}
    </section>
  );
}
