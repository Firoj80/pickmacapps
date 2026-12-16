"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ExternalLink, Pencil, Tag, Trash2 } from "lucide-react";
import { InlineAlert } from "@/components/inline-alert";
import { useToast } from "@/components/toast";

export interface DashboardDealApp {
  id: string;
  name: string;
  slug: string;
  status: string;
  dealOffer: string;
  dealCode: string;
  dealEndsAt: string;
}

const OFFER_PRESETS = [
  "10% off",
  "20% off",
  "30% off",
  "50% off",
  "Launch Offer on PickMacApps",
];

const CODE_EXAMPLES = [
  "PICKMACAPPS10",
  "PICKMACAPPS30",
  "PICKMACAPPS50",
];

export function DashboardMemberDeal({
  apps,
}: {
  apps: DashboardDealApp[];
}) {
  const router = useRouter();
  const { toast } = useToast();

  const [selectedId, setSelectedId] = useState(apps[0]?.id ?? "");
  const initialApp = apps.find((a) => a.id === selectedId) ?? apps[0];
  const [dealOffer, setDealOffer] = useState(initialApp?.dealOffer ?? "");
  const [dealCode, setDealCode] = useState(initialApp?.dealCode ?? "");
  const [dealEndsAt, setDealEndsAt] = useState(initialApp?.dealEndsAt ?? "");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  if (apps.length === 0) {
    return (
      <div className="mt-8 rounded-3xl border border-line bg-surface p-10 text-center">
        <Tag className="mx-auto h-8 w-8 text-emerald-500" />
        <p className="mt-3 text-[15px] font-medium text-ink">No apps yet</p>
        <p className="mx-auto mt-1 max-w-md text-[13.5px] leading-relaxed text-muted">
          Submit or claim an app first to add an exclusive member deal and coupon code.
        </p>
        <Link
          href="/submit"
          className="mt-5 inline-flex rounded-full bg-accent px-5 py-2.5 text-[13.5px] font-semibold text-white hover:brightness-110"
        >
          Submit an app
        </Link>
      </div>
    );
  }

  const selectedApp = apps.find((a) => a.id === selectedId) ?? apps[0];
  const activeDeals = apps.filter((a) => Boolean(a.dealOffer || a.dealCode));

  const handleSelectApp = (nextId: string) => {
    setSelectedId(nextId);
    setError("");
    const found = apps.find((a) => a.id === nextId);
    setDealOffer(found?.dealOffer ?? "");
    setDealCode(found?.dealCode ?? "");
    setDealEndsAt(found?.dealEndsAt ?? "");
  };

  const saveDeal = async (targetId: string, clear = false) => {
    setError("");
    setSaving(true);

    const payload = clear
      ? { listingId: targetId, dealOffer: "", dealCode: "", dealEndsAt: "" }
      : {
          listingId: targetId,
          dealOffer: dealOffer.trim(),
          dealCode: dealCode.trim(),
          dealEndsAt: dealEndsAt.trim(),
        };

    try {
      const res = await fetch("/api/user/deals", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok) {
        setError(json.error || "Could not save member deal.");
        return;
      }

      if (clear) {
        if (selectedApp?.id === targetId) {
          setDealOffer("");
          setDealCode("");
          setDealEndsAt("");
        }
        toast.success("Member deal removed.");
      } else {
        toast.success("Member deal saved!");
      }
      router.refresh();
    } catch {
      setError("Network error while saving member deal.");
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mt-8 space-y-6">
      {/* Active Deals List */}
      <section
        aria-labelledby="active-deals-heading"
        className="rounded-3xl border border-line bg-surface p-6"
      >
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2
              id="active-deals-heading"
              className="text-[17px] font-bold tracking-tight text-ink"
            >
              Active member deals ({activeDeals.length})
            </h2>
            <p className="mt-0.5 text-[13px] text-muted">
              Deals currently active on your apps. Coupon codes are shown only to logged-in members.
            </p>
          </div>
          <Link
            href="/deals"
            className="inline-flex w-fit shrink-0 items-center gap-1 whitespace-nowrap rounded-full border border-line bg-canvas px-3.5 py-1.5 text-[12.5px] font-medium text-ink transition hover:bg-surface-2"
          >
            <span>View Deals page</span>
            <ExternalLink className="h-3.5 w-3.5" />
          </Link>
        </div>

        {activeDeals.length === 0 ? (
          <div className="mt-4 rounded-2xl border border-dashed border-line bg-canvas/50 p-6 text-center">
            <p className="text-[13.5px] font-medium text-muted">
              No active member deals yet. Add one below!
            </p>
          </div>
        ) : (
          <div className="mt-4 space-y-2.5">
            {activeDeals.map((app) => (
              <div
                key={app.id}
                className="flex flex-col gap-3 rounded-2xl border border-line bg-canvas p-4 sm:flex-row sm:items-center sm:justify-between"
              >
                <div className="min-w-0 flex-1 space-y-2">
                  <div>
                    {app.slug ? (
                      <Link
                        href={`/apps/${app.slug}`}
                        className="block truncate text-[15px] font-semibold text-ink hover:text-accent"
                      >
                        {app.name}
                      </Link>
                    ) : (
                      <span className="block truncate text-[15px] font-semibold text-ink">
                        {app.name}
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="inline-flex max-w-full items-center rounded-full bg-emerald-500/15 px-2.5 py-1 text-left text-[11.5px] leading-snug font-semibold text-emerald-600 dark:text-emerald-400">
                      {app.dealOffer || "Member deal"}
                    </span>
                    {app.dealCode && (
                      <code className="inline-flex max-w-full break-all rounded-lg border border-sky-500/25 bg-sky-500/10 px-2.5 py-1 font-mono text-[12px] font-semibold text-sky-700 dark:text-sky-300">
                        {app.dealCode}
                      </code>
                    )}
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleSelectApp(app.id)}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-line bg-surface px-3 py-1.5 text-[12px] font-medium text-ink transition hover:bg-surface-2 cursor-pointer"
                  >
                    <Pencil className="h-3 w-3" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    disabled={saving}
                    onClick={() => void saveDeal(app.id, true)}
                    className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-rose-500/30 px-3 py-1.5 text-[12px] font-medium text-rose-500 transition hover:bg-rose-500/10 disabled:opacity-50 cursor-pointer"
                  >
                    <Trash2 className="h-3 w-3" />
                    <span>Remove</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add / Edit Member Deal Form */}
      <section
        aria-labelledby="member-deal-heading"
        className="rounded-3xl border border-line bg-surface p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-500/15 text-emerald-500">
              <Tag className="h-5 w-5" />
            </span>
            <div>
              <h2
                id="member-deal-heading"
                className="text-[17px] font-bold tracking-tight text-ink"
              >
                Add or update member deal
              </h2>
              <p className="mt-0.5 text-[13px] text-muted">
                Pick an app, enter a discount offer and coupon code, and save.
              </p>
            </div>
          </div>
        </div>

        {error && (
          <div className="mt-4">
            <InlineAlert>{error}</InlineAlert>
          </div>
        )}

        <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-3">
          <div>
            <label className="block text-[12.5px] font-medium text-ink">
              Select app
            </label>
            <select
              value={selectedApp?.id ?? ""}
              onChange={(e) => handleSelectApp(e.target.value)}
              className="mt-1.5 h-11 w-full rounded-xl border border-line bg-canvas px-3 text-[13.5px] text-ink outline-none focus:border-accent"
            >
              {apps.map((app) => (
                <option key={app.id} value={app.id}>
                  {app.name} ({app.status === "published" || app.status === "approved" ? "Live" : app.status})
                </option>
              ))}
            </select>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <label className="block text-[12.5px] font-medium text-ink">
                Discount offer
              </label>
              <span className="text-[11px] text-faint">{dealOffer.length}/40</span>
            </div>
            <input
              type="text"
              maxLength={40}
              value={dealOffer}
              onChange={(e) => setDealOffer(e.target.value)}
              placeholder="e.g. 30% off or Launch Offer on PickMacApps"
              className="mt-1.5 h-11 w-full rounded-xl border border-line bg-canvas px-3.5 text-[13.5px] text-ink placeholder:text-muted/60 outline-none focus:border-accent"
            />
          </div>

          <div>
            <label className="block text-[12.5px] font-medium text-ink">
              Coupon code
            </label>
            <input
              type="text"
              maxLength={80}
              value={dealCode}
              onChange={(e) => setDealCode(e.target.value)}
              placeholder="e.g. PICKMACAPPS30"
              className="mt-1.5 h-11 w-full rounded-xl border border-line bg-canvas px-3.5 font-mono text-[13.5px] text-ink placeholder:font-sans placeholder:text-muted/60 outline-none focus:border-accent"
            />
          </div>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11.5px] font-medium text-muted">Offer:</span>
              {OFFER_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => setDealOffer(preset)}
                  className={`rounded-full border px-2.5 py-0.5 text-[11.5px] font-medium transition cursor-pointer ${
                    dealOffer === preset
                      ? "border-accent bg-accent/10 text-accent"
                      : "border-line bg-surface-2 text-muted hover:text-ink"
                  }`}
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 text-[11.5px] font-medium text-muted">Code:</span>
              {CODE_EXAMPLES.map((example) => (
                <button
                  key={example}
                  type="button"
                  onClick={() => setDealCode(example)}
                  className={`rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-medium transition cursor-pointer ${
                    dealCode === example
                      ? "border-sky-500/40 bg-sky-500/10 text-sky-600 dark:text-sky-300"
                      : "border-line bg-surface-2 text-muted hover:text-ink"
                  }`}
                >
                  {example}
                </button>
              ))}
            </div>
          </div>

          <button
            type="button"
            disabled={saving || !selectedApp}
            onClick={() => selectedApp && void saveDeal(selectedApp.id, false)}
            className="w-full shrink-0 rounded-full bg-accent px-5 py-2.5 text-[13px] font-semibold text-white transition hover:brightness-110 disabled:opacity-50 sm:w-auto cursor-pointer"
          >
            {saving ? "Saving..." : "Save deal"}
          </button>
        </div>
      </section>
    </div>
  );
}
