"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Pencil, Trash2 } from "lucide-react";
import { InlineAlert } from "@/components/inline-alert";
import { useToast } from "@/components/toast";

export function ClaimedAppActions({
  appId,
  appName,
  slug,
}: {
  appId: string;
  appName: string;
  slug: string;
}) {
  const router = useRouter();
  const { confirm, toast } = useToast();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const handleDelete = async () => {
    const confirmed = await confirm({
      title: `Delete ${appName}?`,
      message: "This permanently removes its PickMacApps listing. This can't be undone.",
      confirmLabel: "Delete",
      destructive: true,
    });
    if (!confirmed) return;

    setError("");
    setBusy(true);
    try {
      const res = await fetch(`/api/submit/${appId}`, { method: "DELETE" });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Unable to delete this app.");
        return;
      }
      toast.success(`${appName} deleted.`);
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="shrink-0">
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={`/apps/${slug}`}
          className="rounded-full border border-line bg-canvas px-4 py-1.5 text-[13px] font-semibold text-ink transition hover:bg-surface-2"
        >
          View
        </Link>
        <Link
          href={`/submit/${slug || appId}`}
          className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas px-4 py-1.5 text-[13px] font-semibold text-ink transition hover:bg-surface-2"
        >
          <Pencil className="h-3.5 w-3.5" />
          Edit
        </Link>
        <Link
          href="/launch"
          className="rounded-full bg-accent px-4 py-1.5 text-[13px] font-semibold text-white transition hover:brightness-110"
        >
          Launch
        </Link>
        <button
          type="button"
          disabled={busy}
          onClick={handleDelete}
          className="inline-flex items-center gap-1.5 rounded-full border border-rose-500/40 bg-canvas px-4 py-1.5 text-[13px] font-semibold text-rose-500 transition hover:bg-rose-500/10 disabled:opacity-50 cursor-pointer"
        >
          <Trash2 className="h-3.5 w-3.5" />
          {busy ? "Deleting…" : "Delete"}
        </button>
      </div>
      {error && (
        <InlineAlert variant="error" className="mt-2">
          {error}
        </InlineAlert>
      )}
    </div>
  );
}
