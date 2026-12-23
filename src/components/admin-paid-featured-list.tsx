"use client";

import { useEffect, useState } from "react";
import { Clock3 } from "lucide-react";
import { LAUNCH_PLANS } from "@/lib/dodo";
import type {
  AdminFeaturedOrder,
  AdminLegacyHotOrder,
} from "@/components/admin-featured-manager";
import {
  formatAdminDateTime as formatDate,
  formatAdminPrice as formatPrice,
} from "@/components/admin-format";

function getOrderStatus(order: AdminFeaturedOrder, now: number): string {
  if (order.status === "revoked") return "Removed by admin";
  if (order.status === "refunded") return "Refunded";
  const expiry = Date.parse(order.expiresAt);
  if (Number.isFinite(expiry) && expiry <= now) return "Expired";
  const start = Date.parse(order.startsAt);
  if (Number.isFinite(start) && start > now) return "Scheduled";
  return "Active";
}

export function AdminPaidFeaturedList({
  orders,
  legacyOrders,
}: {
  orders: AdminFeaturedOrder[];
  legacyOrders: AdminLegacyHotOrder[];
}) {
  const [currentTime, setCurrentTime] = useState<number | null>(null);

  useEffect(() => {
    const timer = window.setTimeout(() => setCurrentTime(Date.now()), 0);
    return () => window.clearTimeout(timer);
  }, []);

  return (
    <div className="space-y-10">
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
                    <td className="px-4 py-3.5">
                      {LAUNCH_PLANS[order.plan]?.label ??
                        (String(order.plan) === "week"
                          ? "Weekly Featured (legacy)"
                          : String(order.plan) === "three_months"
                            ? "Fast Track / 90d (legacy)"
                            : String(order.plan))}
                    </td>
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
    </div>
  );
}
