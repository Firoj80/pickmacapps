"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Clock3, DollarSign, Star } from "lucide-react";
import type { LaunchPlan, LaunchPlanPrice } from "@/lib/dodo";
import { LAUNCH_PLANS } from "@/lib/dodo";
import type { AdminAppItem } from "@/components/admin-app-manager";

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

function formatPrice(cents: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
  }).format(cents / 100);
}

function formatDate(value: string): string {
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString();
}

function getOrderStatus(order: AdminFeaturedOrder, now: number): string {
  if (order.status === "revoked") return "Removed by admin";
  if (order.status === "refunded") return "Refunded";
  const expiry = Date.parse(order.expiresAt);
  if (Number.isFinite(expiry) && expiry <= now) return "Expired";
  const start = Date.parse(order.startsAt);
  if (Number.isFinite(start) && start > now) return "Scheduled";
  return "Active";
}

export function AdminFeaturedManager({
  apps,
  orders,
  legacyOrders,
}: {
  apps: AdminAppItem[];
  orders: AdminFeaturedOrder[];
  legacyOrders: AdminLegacyHotOrder[];
}) {
  const router = useRouter();
  const [plans, setPlans] = useState<LaunchPlanPrice[]>([]);
  const [draftPrices, setDraftPrices] = useState<Partial<Record<LaunchPlan, string>>>({});
  const [loadingPrices, setLoadingPrices] = useState(true);
  const [savingPlan, setSavingPlan] = useState<LaunchPlan | null>(null);
  const [selectedAppId, setSelectedAppId] = useState("");
  const [selectedPlan, setSelectedPlan] = useState<LaunchPlan>("week");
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

  const updatePrice = async (plan: LaunchPlan) => {
    setError("");
    setMessage("");
    const rawPrice = draftPrices[plan] ?? "";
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
        error?: string;
      };
      if (!response.ok || !result.plan) {
        setError(result.error || "Unable to update the Dodo price.");
        return;
      }

      setPlans((current) => current.map((item) => item.plan === plan ? result.plan! : item));
      setDraftPrices((current) => ({
        ...current,
        [plan]: (result.plan!.priceCents / 100).toFixed(2),
      }));
      setMessage(`${LAUNCH_PLANS[plan].label} price updated in Dodo.`);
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
    <div className="mt-10 space-y-10">
      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold tracking-tight">Featured plan prices</h2>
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
                      <p className="mt-1 text-xs text-zinc-500 dark:text-zinc-400">{info.days} days</p>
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

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold tracking-tight">Paid featured apps</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Dodo payments recorded by the verified fulfillment webhook.
          </p>
        </div>
        {orders.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-zinc-300 p-5 text-center text-sm text-zinc-500 dark:border-white/15 dark:text-zinc-400">
            No paid featured orders yet.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-black/5 bg-white dark:border-white/10 dark:bg-[#141416]">
            <table className="w-full min-w-[850px] text-left text-xs">
              <thead className="border-b border-zinc-200 text-zinc-500 dark:border-white/10 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-3 font-medium">App</th>
                  <th className="px-4 py-3 font-medium">Amount</th>
                  <th className="px-4 py-3 font-medium">Plan</th>
                  <th className="px-4 py-3 font-medium">Paid date</th>
                  <th className="px-4 py-3 font-medium">Duration</th>
                  <th className="px-4 py-3 font-medium">Period</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-white/5">
                {orders.map((order) => (
                  <tr key={order.paymentId}>
                    <td className="px-4 py-3.5 font-medium">{order.appName}</td>
                    <td className="px-4 py-3.5">{formatPrice(order.amountMinor)}</td>
                    <td className="px-4 py-3.5">{LAUNCH_PLANS[order.plan].label}</td>
                    <td className="px-4 py-3.5">{formatDate(order.paidAt)}</td>
                    <td className="px-4 py-3.5">{order.durationDays} days</td>
                    <td className="px-4 py-3.5">
                      <span className="inline-flex items-center gap-1 whitespace-nowrap">
                        <Clock3 className="h-3 w-3 text-zinc-400" />
                        {formatDate(order.startsAt)} – {formatDate(order.expiresAt)}
                      </span>
                    </td>
                    <td className="px-4 py-3.5">
                      {currentTime === null ? "Checking…" : getOrderStatus(order, currentTime)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section>
        <div className="mb-4">
          <h2 className="text-lg font-bold tracking-tight">Legacy Hot Apps payments</h2>
          <p className="mt-1 text-sm text-zinc-500 dark:text-zinc-400">
            Historical 30-day Hot Apps placements. These are kept separate from Golden Featured badges.
          </p>
        </div>
        {legacyOrders.length === 0 ? (
          <p className="rounded-2xl border border-dashed border-zinc-300 p-5 text-center text-sm text-zinc-500 dark:border-white/15 dark:text-zinc-400">
            No legacy Hot Apps payments recorded.
          </p>
        ) : (
          <div className="overflow-x-auto rounded-2xl border border-black/5 bg-white dark:border-white/10 dark:bg-[#141416]">
            <table className="w-full min-w-[620px] text-left text-xs">
              <thead className="border-b border-zinc-200 text-zinc-500 dark:border-white/10 dark:text-zinc-400">
                <tr>
                  <th className="px-4 py-3 font-medium">App</th>
                  <th className="px-4 py-3 font-medium">Placement</th>
                  <th className="px-4 py-3 font-medium">Amount paid</th>
                  <th className="px-4 py-3 font-medium">Paid date</th>
                  <th className="px-4 py-3 font-medium">Duration</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-white/5">
                {legacyOrders.map((order) => (
                  <tr key={order.paymentId}>
                    <td className="px-4 py-3.5 font-medium">
                      {order.appName || "Unassigned (no app metadata)"}
                    </td>
                    <td className="px-4 py-3.5">Hot Apps (legacy)</td>
                    <td className="px-4 py-3.5">{formatPrice(order.amountMinor)}</td>
                    <td className="px-4 py-3.5">{formatDate(order.paidAt)}</td>
                    <td className="px-4 py-3.5">{order.durationDays} days</td>
                    <td className="px-4 py-3.5">
                      {order.status === "refunded" ? "Refunded" : "Paid"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {(error || message) && (
        <p
          role={error ? "alert" : "status"}
          className={`rounded-xl border px-4 py-3 text-sm ${
            error
              ? "border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-400"
              : "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"
          }`}
        >
          {error || message}
        </p>
      )}
    </div>
  );
}
