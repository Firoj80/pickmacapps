"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, DollarSign, Star } from "lucide-react";
import type { LaunchPlan, LaunchPlanPrice } from "@/lib/dodo";
import { LAUNCH_PLANS } from "@/lib/dodo";
import type { AdminAppItem } from "@/components/admin-app-manager";
import {
  formatAdminDateTime as formatDate,
  formatAdminPrice as formatPrice,
} from "@/components/admin-format";
import { InlineAlert } from "@/components/inline-alert";
import { useToast } from "@/components/toast";

export interface AdminFeaturedOrder {
  paymentId: string;
  appId: string | null;
  appName: string;
  plan: LaunchPlan;
  durationDays: number;
  amountMinor: number;
  currency: string;
  paidAt: string;
  startsAt: string;
  expiresAt: string;
  status: "paid" | "revoked" | "refunded";
}

export interface AdminLegacyHotOrder {
  paymentId: string;
  productId: string;
  appId: string | null;
  appName: string | null;
  durationDays: number;
  amountMinor: number;
  currency: string;
  paidAt: string;
  status: "paid" | "refunded";
}

export function AdminFeaturedManager({ apps }: { apps: AdminAppItem[] }) {
  const router = useRouter();
  const { toast } = useToast();
  const [plans, setPlans] = useState<LaunchPlanPrice[]>([]);
  const [fastTrackPriceCents, setFastTrackPriceCents] = useState<number | null>(null);
  const [fastTrackDraftPrice, setFastTrackDraftPrice] = useState("");
  const [fastTrackError, setFastTrackError] = useState("");
  const [draftPrices, setDraftPrices] = useState<Partial<Record<LaunchPlan, string>>>({});
  const [loadingPrices, setLoadingPrices] = useState(true);
  const [savingPlan, setSavingPlan] = useState<LaunchPlan | "fast_track" | null>(null);
  const [selectedAppId, setSelectedAppId] = useState("");
  const [selectedPlan, setSelectedPlan] = useState<LaunchPlan>("month");
  const [busyApp, setBusyApp] = useState<string | null>(null);
  const [currentTime, setCurrentTime] = useState<number | null>(null);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  useEffect(() => {
    const clockTimer = window.setTimeout(() => setCurrentTime(Date.now()), 0);
    let active = true;
    void fetch("/api/admin/launch-plans")
      .then(async (response) => {
        const result = (await response.json()) as {
          plans?: LaunchPlanPrice[];
          fastTrack?: { priceCents: number } | null;
          fastTrackError?: string;
          error?: string;
        };
        if (!response.ok || !result.plans) {
          throw new Error(result.error || "Unable to load current Dodo prices.");
        }
        if (!active) return;
        setPlans(result.plans);
        setDraftPrices(
          Object.fromEntries(
            result.plans.map((plan) => [plan.plan, (plan.priceCents / 100).toFixed(2)]),
          ),
        );
        if (result.fastTrack && typeof result.fastTrack.priceCents === "number") {
          setFastTrackPriceCents(result.fastTrack.priceCents);
          setFastTrackDraftPrice((result.fastTrack.priceCents / 100).toFixed(2));
        } else if (result.fastTrackError) {
          setFastTrackError(result.fastTrackError);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(loadError instanceof Error ? loadError.message : "Unable to load Dodo prices.");
        }
      })
      .finally(() => {
        if (active) setLoadingPrices(false);
      });

    return () => {
      window.clearTimeout(clockTimer);
      active = false;
    };
  }, []);

  const updatePrice = async (plan: LaunchPlan | "fast_track") => {
    setError("");
    setMessage("");
    setFastTrackError("");
    const rawPrice = plan === "fast_track" ? fastTrackDraftPrice : (draftPrices[plan] ?? "");
    if (!/^\d+(\.\d{1,2})?$/.test(rawPrice)) {
      setError("Enter a USD amount with up to two decimal places.");
      return;
    }

    const priceCents = Math.round(Number(rawPrice) * 100);
    if (!Number.isSafeInteger(priceCents) || priceCents <= 0) {
      setError("Price must be greater than $0.00.");
      return;
    }

    setSavingPlan(plan);
    try {
      const response = await fetch("/api/admin/launch-plans", {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ plan, priceCents }),
      });
      const result = (await response.json()) as {
        plan?: LaunchPlanPrice;
        fastTrack?: { priceCents: number };
        error?: string;
      };
      if (!response.ok) {
        setError(result.error || "Unable to update the Dodo price.");
        return;
      }

      if (plan === "fast_track") {
        if (!result.fastTrack) {
          setError("Unable to update Badge Removal price.");
          return;
        }
        setFastTrackPriceCents(result.fastTrack.priceCents);
        setFastTrackDraftPrice((result.fastTrack.priceCents / 100).toFixed(2));
        setMessage("Badge Removal price updated in Dodo.");
        toast.success("Badge Removal price updated in Dodo.");
        return;
      }

      if (!result.plan) {
        setError("Unable to update the Dodo price.");
        return;
      }
      setPlans((current) => current.map((item) => item.plan === plan ? result.plan! : item));
      setDraftPrices((current) => ({
        ...current,
        [plan]: (result.plan!.priceCents / 100).toFixed(2),
      }));
      setMessage(`${LAUNCH_PLANS[plan].label} price updated in Dodo.`);
      toast.success(`${LAUNCH_PLANS[plan].label} price updated in Dodo.`);
    } catch {
      setError("Network error while updating the Dodo price.");
    } finally {
      setSavingPlan(null);
    }
  };

  const updateFeature = async (appId: string, method: "PATCH" | "DELETE") => {
    setError("");
    setMessage("");
    setBusyApp(appId);
    try {
      const response = await fetch(`/api/admin/apps/${appId}/featured`, {
        method,
        ...(method === "PATCH"
          ? {
              headers: { "content-type": "application/json" },
              body: JSON.stringify({ plan: selectedPlan }),
            }
          : {}),
      });
      const result = (await response.json()) as { error?: string };
      if (!response.ok) {
        setError(result.error || "Unable to update this app's featured status.");
        return;
      }

      setMessage(method === "PATCH" ? "App added to Featured." : "App removed from Featured.");
      toast.success(method === "PATCH" ? "App featured (Golden)." : "Removed from Featured.");
      router.refresh();
    } catch {
      setError("Network error while changing featured status.");
    } finally {
      setBusyApp(null);
    }
  };

  const publishedApps = apps.filter((app) => app.status === "published");
  const featuredApps = publishedApps.filter(
    (app) =>
      currentTime !== null &&
      app.featuredSource &&
      app.featuredUntil &&
      Date.parse(app.featuredUntil) > currentTime,
  );
  const activePlan = (plan: LaunchPlan) => plans.find((item) => item.plan === plan);

  return (
    <div className="space-y-10">
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold tracking-tight">Featured &amp; Badge Removal plan prices</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Prices are updated on the matching Dodo one-time product in USD.
          </p>
        </div>
        {loadingPrices ? (
          <div className="h-28 animate-pulse rounded-2xl bg-zinc-200 dark:bg-white/10" />
        ) : plans.length === 0 ? (
          <p className="rounded-2xl border border-amber-500/25 bg-amber-500/10 p-4 text-sm text-amber-700 dark:text-amber-300">
            Dodo plan prices could not be loaded. Check the product IDs and API settings.
          </p>
        ) : (
          <div className="grid gap-3 md:grid-cols-3">
            {(Object.keys(LAUNCH_PLANS) as LaunchPlan[]).map((plan) => {
              const info = LAUNCH_PLANS[plan];
              const price = activePlan(plan);
              return (
                <article key={plan} className="rounded-2xl border border-black/5 bg-white p-4 dark:border-white/10 dark:bg-[#141416]">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-semibold">{info.label}</p>
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">
                        {plan === "week"
                          ? `${info.days} days · Everywhere together (3 slots)`
                          : `${info.days} days · Everywhere together (3 slots)`}
                      </p>
                    </div>
                    <DollarSign className="h-4 w-4 text-zinc-400" />
                  </div>
                  <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400">
                    Current Dodo price: <strong className="text-zinc-950 dark:text-white">
                      {price ? formatPrice(price.priceCents) : "Unavailable"}
                    </strong>
                  </p>
                  <div className="mt-3 flex gap-2">
                    <label className="sr-only" htmlFor={`featured-price-${plan}`}>Price in USD</label>
                    <input
                      id={`featured-price-${plan}`}
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={draftPrices[plan] ?? ""}
                      onChange={(event) => setDraftPrices((current) => ({
                        ...current,
                        [plan]: event.target.value,
                      }))}
                      className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 dark:border-white/10 dark:bg-black/20"
                    />
                    <button
                      type="button"
                      onClick={() => void updatePrice(plan)}
                      disabled={savingPlan !== null || !price}
                      className="rounded-xl bg-zinc-950 px-3 py-2 text-xs font-semibold text-white hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-zinc-950"
                    >
                      {savingPlan === plan ? "Saving…" : "Save"}
                    </button>
                  </div>
                </article>
              );
            })}
            <article className="rounded-2xl border border-amber-500/30 bg-white p-4 dark:border-amber-500/25 dark:bg-[#141416]">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="text-sm font-semibold">Badge Removal</p>
                  <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">One-time · Skip badge requirement</p>
                </div>
                <DollarSign className="h-4 w-4 text-amber-500" />
              </div>
              <p className="mt-4 text-sm text-zinc-500 dark:text-zinc-400">
                Current Dodo price:{" "}
                <strong className="text-zinc-950 dark:text-white">
                  {fastTrackPriceCents !== null ? formatPrice(fastTrackPriceCents) : "Unavailable"}
                </strong>
              </p>
              {fastTrackError && (
                <p className="mt-1 text-xs text-rose-500">{fastTrackError}</p>
              )}
              <div className="mt-3 flex gap-2">
                <label className="sr-only" htmlFor="featured-price-fast_track">Badge Removal price in USD</label>
                <input
                  id="featured-price-fast_track"
                  type="number"
                  min="0.01"
                  step="0.01"
                  placeholder="e.g. 2.00"
                  value={fastTrackDraftPrice}
                  onChange={(event) => setFastTrackDraftPrice(event.target.value)}
                  className="min-w-0 flex-1 rounded-xl border border-zinc-200 bg-white px-3 py-2 text-sm outline-none focus:border-blue-500 dark:border-white/10 dark:bg-black/20"
                />
                <button
                  type="button"
                  onClick={() => void updatePrice("fast_track")}
                  disabled={savingPlan !== null || !fastTrackDraftPrice}
                  className="rounded-xl bg-amber-500 px-3 py-2 text-xs font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
                >
                  {savingPlan === "fast_track" ? "Saving…" : "Save"}
                </button>
              </div>
            </article>
          </div>
        )}
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold tracking-tight">Admin featured controls</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Add a published app to Featured for a fixed period, or remove it early.
          </p>
        </div>
        <div className="flex flex-col gap-3 rounded-2xl border border-black/5 bg-white p-4 sm:flex-row dark:border-white/10 dark:bg-[#141416]">
          <label className="min-w-0 flex-1 space-y-1.5 text-xs font-medium">
            App
            <select
              value={selectedAppId}
              onChange={(event) => setSelectedAppId(event.target.value)}
              className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-black/20"
            >
              <option value="">Choose a published app</option>
              {publishedApps.map((app) => <option key={app.id} value={app.id}>{app.name}</option>)}
            </select>
          </label>
          <label className="space-y-1.5 text-xs font-medium sm:w-44">
            Duration
            <select
              value={selectedPlan}
              onChange={(event) => setSelectedPlan(event.target.value as LaunchPlan)}
              className="h-10 w-full rounded-xl border border-zinc-200 bg-white px-3 text-sm dark:border-white/10 dark:bg-black/20"
            >
              {(Object.keys(LAUNCH_PLANS) as LaunchPlan[]).map((plan) => (
                <option key={plan} value={plan}>{LAUNCH_PLANS[plan].days} days</option>
              ))}
            </select>
          </label>
          <button
            type="button"
            disabled={!selectedAppId || busyApp !== null}
            onClick={() => selectedAppId && void updateFeature(selectedAppId, "PATCH")}
            className="self-end rounded-xl bg-amber-500 px-4 py-2.5 text-sm font-semibold text-zinc-950 hover:bg-amber-400 disabled:opacity-50"
          >
            Add to Featured
          </button>
        </div>

        {featuredApps.length > 0 ? (
          <div className="mt-3 divide-y divide-zinc-200 rounded-2xl border border-black/5 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-[#141416]">
            {featuredApps.map((app) => (
              <div key={app.id} className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5">
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold">{app.name}</p>
                  <p className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-zinc-500 dark:text-zinc-400">
                    <span className="inline-flex items-center gap-1">
                      <Star className="h-3 w-3 text-amber-500" />
                      {app.featuredSource === "paid" ? "Paid" : "Admin"}
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <CalendarDays className="h-3 w-3" />
                      Ends {formatDate(app.featuredUntil!)}
                    </span>
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busyApp !== null}
                  onClick={() => void updateFeature(app.id, "DELETE")}
                  className="rounded-lg border border-rose-500/25 px-3 py-1.5 text-xs font-semibold text-rose-600 hover:bg-rose-500/10 disabled:opacity-50 dark:text-rose-400"
                >
                  {busyApp === app.id ? "Updating…" : "Remove"}
                </button>
              </div>
            ))}
          </div>
        ) : (
          <p className="mt-3 rounded-2xl border border-dashed border-zinc-300 p-5 text-center text-sm text-zinc-500 dark:border-white/15 dark:text-zinc-400">
            No active or scheduled featured apps.
          </p>
        )}
      </section>

      {(error || message) && (
        <InlineAlert variant={error ? "error" : "success"}>{error || message}</InlineAlert>
      )}
    </div>
  );
}
