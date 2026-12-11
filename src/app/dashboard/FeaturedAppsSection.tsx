"use client";

import { useState } from "react";
import Link from "next/link";
import { Clock } from "lucide-react";
import { OptimizedImage } from "@/components/optimized-image";

interface FeaturedApp {
  id: string;
  name: string | null;
  tagline: string | null;
  icon: string | null;
  featured_at: string | null;
  featured_until: string | null;
}

interface FeaturedAppsSectionProps {
  featured: FeaturedApp[];
}

const planLabels: Record<string, string> = {
  week: "Week (7 days)",
  month: "Month (30 days)",
  "three-months": "3 Months (90 days)",
};

export function FeaturedAppsSection({ featured }: FeaturedAppsSectionProps) {
  const now = Date.now();
  const activeFeatured = featured.filter((app) => {
    const featuredUntil = app.featured_until
      ? Date.parse(String(app.featured_until))
      : 0;
    return featuredUntil > now;
  });

  const [removeLoading, setRemoveLoading] = useState<Set<string>>(new Set());
  const [editLoading, setEditLoading] = useState<Set<string>>(new Set());
  const [editOpen, setEditOpen] = useState<string | null>(null);
  const [editPlan, setEditPlan] = useState<"week" | "month" | "three-months">(
    "week",
  );

  const handleRemove = async (appId: string) => {
    setRemoveLoading((prev) => new Set([...prev, appId]));
    try {
      const res = await fetch("/api/user/featured/remove", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ app_id: appId }),
      });
      if (!res.ok) {
        alert("Failed to remove featured app.");
        return;
      }
      setEditOpen(null);
      window.location.reload();
    } catch {
      alert("Failed to remove featured app.");
    } finally {
      setRemoveLoading((prev) => {
        const next = new Set(prev);
        next.delete(appId);
        return next;
      });
    }
  };

  const handleEditPlan = async (appId: string) => {
    setEditLoading((prev) => new Set([...prev, appId]));
    try {
      const res = await fetch("/api/user/featured/plan", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ app_id: appId, plan: editPlan }),
      });
      if (!res.ok) {
        alert("Failed to update featured plan.");
        return;
      }
      setEditOpen(null);
      window.location.reload();
    } catch {
      alert("Failed to update featured plan.");
    } finally {
      setEditLoading((prev) => {
        const next = new Set(prev);
        next.delete(appId);
        return next;
      });
    }
  };

  if (activeFeatured.length === 0) {
    return null;
  }

  return (
    <section className="mt-10">
      <div className="flex items-center justify-between gap-4 mb-6">
        <h2 className="text-[20px] font-bold tracking-tight text-ink">
          Featured Apps
        </h2>
        <p className="text-[13px] text-muted">
          Your active featured listings
        </p>
      </div>
      <div className="space-y-3">
        {activeFeatured.map((item) => {
          const featuredAt = item.featured_at
            ? new Date(String(item.featured_at)).toLocaleDateString()
            : "-";
          const featuredUntil = item.featured_until
            ? new Date(String(item.featured_until)).toLocaleDateString()
            : "-";
          const isEditing = editOpen === item.id;

          return (
            <div
              key={item.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4 transition hover:border-line-2"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                {item.icon ? (
                  <OptimizedImage
                    src={String(item.icon)}
                    alt={String(item.name || "App")}
                    width={48}
                    height={48}
                    className="h-12 w-12 shrink-0 rounded-xl border border-line bg-surface-2 object-cover"
                  />
                ) : (
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-2 font-bold text-ink">
                    {(String(item.name || "A")[0] || "A").toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <Link
                      href={`/apps/${item.id}`}
                      className="truncate text-[15px] font-semibold text-ink hover:text-accent"
                    >
                      {item.name || "Untitled Mac App"}
                    </Link>
                    <span
                      className="rounded-full px-2.5 py-0.5 text-[11px] font-semibold bg-emerald-500/15 text-emerald-500"
                    >
                      Featured
                    </span>
                  </div>
                  <div className="flex items-center gap-4 text-[12px] text-muted mt-1">
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3" />
                      Featured: {featuredAt}
                    </span>
                    <span className="flex items-center gap-1">
                      <Clock className="h-3 w-3 opacity-50" />
                      Expires: {featuredUntil}
                    </span>
                  </div>
                  <p className="mt-1 truncate text-[13px] text-muted">
                    {item.tagline || "No tagline yet"}
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {isEditing ? (
                  <div className="flex items-center gap-2">
                    <select
                      value={editPlan}
                      onChange={(e) => {
                        setEditPlan(
                          e.target.value as
                            | "week"
                            | "month"
                            | "three-months",
                        );
                      }}
                      className="rounded-md border border-line bg-surface px-2.5 py-1.5 text-[12px] font-medium text-ink focus:outline-none focus:border-accent"
                    >
                      {Object.entries(planLabels).map(
                        ([key, label]) => (
                          <option key={key} value={key}>
                            {label}
                          </option>
                        ),
                      )}
                    </select>
                    <button
                      onClick={() => handleEditPlan(item.id)}
                      disabled={editLoading.has(item.id)}
                      className="rounded-full bg-accent px-3 py-1.5 text-[12px] font-semibold text-white disabled:opacity-50 transition"
                    >
                      {editLoading.has(item.id) ? "Updating..." : "Update"}
                    </button>
                  </div>
                ) : (
                  <>
                    <button
                      onClick={() => {
                        setEditOpen(item.id);
                        setEditPlan("week");
                      }}
                      className="rounded-full border border-line bg-canvas px-3 py-1.5 text-[12px] font-semibold text-ink transition hover:bg-surface-2"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleRemove(item.id)}
                      disabled={removeLoading.has(item.id)}
                      className="rounded-full border border-rose-200 bg-rose-50 px-3 py-1.5 text-[12px] font-semibold text-rose-600 disabled:opacity-50 transition hover:bg-rose-100"
                    >
                      {removeLoading.has(item.id) ? "Removing..." : "Remove"}
                    </button>
                  </>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
