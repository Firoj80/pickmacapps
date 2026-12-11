"use client";

import { useState } from "react";
import Link from "next/link";
import { CalendarDays, Pencil, Trash2, X, Clock3 } from "lucide-react";
import { OptimizedImage } from "@/components/optimized-image";

export interface UserFeaturedApp {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  icon: string;
  website: string;
  featuredAt: string | null;
  featuredUntil: string | null;
  status: string;
}

function formatDate(value: string | null): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleString(undefined, { day: "numeric", month: "short", year: "numeric" });
}

function isActive(featuredUntil: string | null): boolean {
  if (!featuredUntil) return false;
  return Date.parse(featuredUntil) > Date.now();
}

export function UserFeaturedAppsSection({ apps }: { apps: UserFeaturedApp[] }) {
  const [editing, setEditing] = useState<UserFeaturedApp | null>(null);
  const [deleting, setDeleting] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const openEdit = (app: UserFeaturedApp) => {
    setEditing(app);
    setError("");
    setMessage("");
  };

  const closeEdit = () => {
    setEditing(null);
    setError("");
    setMessage("");
  };

  const saveApp = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing) return;

    const form = event.currentTarget;
    const formData = new FormData(form);
    const body = {
      name: String(formData.get("name") ?? "").trim(),
      tagline: String(formData.get("tagline") ?? "").trim(),
      description: String(formData.get("description") ?? "").trim(),
      website: String(formData.get("website") ?? "").trim(),
      icon: String(formData.get("icon") ?? "").trim(),
      pricing: String(formData.get("pricing") ?? "free"),
      priceLabel: String(formData.get("priceLabel") ?? "").trim(),
    };

    if (!body.name || !body.tagline || body.description.length < 1) {
      setError("Name, tagline and description are required.");
      return;
    }

    setSaving(editing.id);
    setError("");
    try {
      const response = await fetch(`/api/apps/${editing.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(body),
      });
      const result = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(result.error || "Unable to save app changes.");
        return;
      }
      setMessage("App updated.");
      closeEdit();
    } catch {
      setError("Network error while saving the app.");
    } finally {
      setSaving(null);
    }
  };

  const deleteApp = async (app: UserFeaturedApp) => {
    if (!window.confirm(`Delete "${app.name}"? This cannot be undone.`)) return;
    setDeleting(app.id);
    setError("");
    try {
      const response = await fetch(`/api/apps/${app.id}`, { method: "DELETE" });
      const result = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(result.error || "Unable to delete app.");
        return;
      }
      setMessage("App deleted.");
    } catch {
      setError("Network error while deleting the app.");
    } finally {
      setDeleting(null);
    }
  };

  return (
    <section className="mt-10 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-[16px] font-bold tracking-tight text-ink">Featured apps</h2>
          <p className="mt-0.5 text-[12.5px] text-muted">
            Your approved and published Mac app listings. Edit or remove any listing below.
          </p>
        </div>
      </div>

      {apps.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-10 text-center">
          <p className="text-[15px] font-medium text-ink">No featured apps yet</p>
          <p className="mt-1 text-[13.5px] text-muted">
            Get an app approved to manage it here.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {apps.map((app) => {
            const active = isActive(app.featuredUntil);
            return (
              <div
                key={app.id}
                className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4 transition hover:border-line-2"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  {app.icon ? (
                    <OptimizedImage
                      src={app.icon}
                      alt={app.name}
                      width={48}
                      height={48}
                      className="h-12 w-12 shrink-0 rounded-xl border border-line bg-surface-2 object-cover"
                    />
                  ) : (
                    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-2 font-bold text-ink">
                      {(app.name[0] || "A").toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <Link
                        href={`/apps/${app.slug}`}
                        className="truncate text-[15px] font-semibold text-ink hover:text-accent"
                      >
                        {app.name || "Untitled Mac App"}
                      </Link>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize ${
                          active
                            ? "bg-emerald-500/15 text-emerald-500"
                            : "bg-surface-2 text-muted"
                        }`}
                      >
                        {active ? "Featured active" : app.status}
                      </span>
                    </div>
                    <div className="mt-1.5 space-y-0.5 text-[12.5px]">
                      <div className="flex items-center gap-2">
                        <CalendarDays className="h-3.5 w-3.5 shrink-0 text-muted" />
                        <span className="text-muted">
                          Featured at {formatDate(app.featuredAt)}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Clock3 className="h-3.5 w-3.5 shrink-0 text-muted" />
                        <span className={`text-muted ${active ? "font-medium" : ""}`}>
                          Expires {formatDate(app.featuredUntil)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <Link
                    href={`/submit/${app.id}`}
                    className="shrink-0 rounded-full border border-line bg-canvas px-3 py-1.5 text-[12.5px] font-semibold text-ink transition hover:bg-surface-2"
                  >
                    Continue
                  </Link>
                  <button
                    type="button"
                    disabled={editing !== null || saving !== null}
                    onClick={() => openEdit(app)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-canvas px-3.5 py-1.5 text-[12.5px] font-semibold text-ink transition hover:bg-surface-2 disabled:opacity-50"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    Edit
                  </button>
                  <button
                    type="button"
                    disabled={deleting !== null}
                    onClick={() => void deleteApp(app)}
                    className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-rose-500/30 bg-canvas px-3.5 py-1.5 text-[12.5px] font-semibold text-rose-500 transition hover:bg-rose-500/10 disabled:opacity-50"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {editing && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4" role="presentation" onMouseDown={(event) => {
          if (event.target === event.currentTarget) closeEdit();
        }}>
          <section role="dialog" aria-modal="true" aria-labelledby="edit-featured-app-title" className="max-h-[85vh] w-full max-w-md overflow-y-auto rounded-3xl border border-line bg-canvas p-5 shadow-2xl sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="edit-featured-app-title" className="text-xl font-bold text-ink">Edit app</h3>
                <p className="mt-1 text-xs text-muted">Slug: /apps/{editing.slug}</p>
              </div>
              <button type="button" onClick={closeEdit} disabled={saving !== null} aria-label="Close editor" className="rounded-full p-2 text-muted transition hover:bg-surface-2 hover:text-ink disabled:opacity-50">
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={saveApp} className="mt-5 space-y-4">
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium text-ink">
                  App name
                  <input
                    required
                    maxLength={120}
                    defaultValue={editing.name}
                    name="name"
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 font-normal outline-none focus:border-accent"
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-ink">
                  Website
                  <input
                    required
                    maxLength={2048}
                    defaultValue={editing.website}
                    name="website"
                    placeholder="https://example.com"
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 font-normal outline-none focus:border-accent"
                  />
                </label>
              </div>

              <label className="block space-y-1.5 text-sm font-medium text-ink">
                Tagline
                <input
                  required
                  maxLength={180}
                  defaultValue={editing.tagline}
                  name="tagline"
                  className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 font-normal outline-none focus:border-accent"
                />
              </label>

              <label className="block space-y-1.5 text-sm font-medium text-ink">
                Description
                <textarea
                  maxLength={10000}
                  rows={4}
                  defaultValue={editing.featuredAt ? "" : ""}
                  name="description"
                  className="w-full resize-y rounded-xl border border-line bg-surface px-3 py-2.5 font-normal outline-none focus:border-accent"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium text-ink">
                  Icon URL or path
                  <input
                    maxLength={2048}
                    defaultValue={editing.icon}
                    name="icon"
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 font-normal outline-none focus:border-accent"
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-ink">
                  Pricing
                  <select
                    name="pricing"
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 font-normal outline-none focus:border-accent"
                  >
                    <option value="free">Free</option>
                    <option value="freemium">Freemium</option>
                    <option value="paid">Paid</option>
                  </select>
                </label>
              </div>

              <label className="space-y-1.5 text-sm font-medium text-ink">
                Price label
                <input
                  maxLength={80}
                  defaultValue=""
                  name="priceLabel"
                  placeholder="e.g. $19 or Free"
                  className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 font-normal outline-none focus:border-accent"
                />
              </label>

              {error && (
                <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-500">
                  {error}
                </p>
              )}
              {message && (
                <p role="status" className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-4 py-2.5 text-sm text-emerald-700 dark:text-emerald-400">
                  {message}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeEdit}
                  disabled={saving !== null}
                  className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-2 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving !== null}
                  className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  {saving === editing.id ? "Saving…" : "Save changes"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}

      {(error || message) && (
        <p role={error ? "alert" : "status"} className={`rounded-xl border px-4 py-3 text-sm ${error ? "border-rose-500/25 bg-rose-500/10 text-rose-600 dark:text-rose-400" : "border-emerald-500/25 bg-emerald-500/10 text-emerald-700 dark:text-emerald-400"}`}>
          {error || message}
        </p>
      )}
    </section>
  );
}
