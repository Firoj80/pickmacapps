"use client";

import { useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import Image from "next/image";
import { ExternalLink, Pencil, Search, Trash2, X } from "lucide-react";

export interface AdminAppItem {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  description: string;
  website: string;
  icon: string;
  category: string;
  categoryName: string;
  pricing: string;
  priceLabel: string;
  status: string;
  featuredSource: "paid" | "admin" | null;
  featuredAt: string | null;
  featuredUntil: string | null;
}

export interface AdminCategoryOption {
  slug: string;
  name: string;
}

type AppForm = Pick<
  AdminAppItem,
  "name" | "tagline" | "description" | "website" | "icon" | "category" | "pricing" | "priceLabel"
>;

function toForm(app: AdminAppItem): AppForm {
  return {
    name: app.name,
    tagline: app.tagline,
    description: app.description,
    website: app.website,
    icon: app.icon,
    category: app.category,
    pricing: app.pricing,
    priceLabel: app.priceLabel,
  };
}

export function AdminAppManager({
  apps,
  categories,
}: {
  apps: AdminAppItem[];
  categories: AdminCategoryOption[];
}) {
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<AdminAppItem | null>(null);
  const [form, setForm] = useState<AppForm | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const visibleApps = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return apps;
    return apps.filter((app) =>
      [app.name, app.slug, app.tagline, app.website].some((value) =>
        value.toLowerCase().includes(needle),
      ),
    );
  }, [apps, query]);

  const openEditor = (app: AdminAppItem) => {
    setEditing(app);
    setForm(toForm(app));
    setError("");
  };

  const closeEditor = () => {
    setEditing(null);
    setForm(null);
    setError("");
  };

  const saveApp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!editing || !form) return;

    setBusyId(editing.id);
    setError("");
    try {
      const response = await fetch(`/api/admin/apps/${editing.id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(form),
      });
      const result = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(result.error || "Unable to save app changes.");
        return;
      }
      closeEditor();
      router.refresh();
    } catch {
      setError("Network error while saving the app.");
    } finally {
      setBusyId(null);
    }
  };

  const deleteApp = async (app: AdminAppItem) => {
    if (!window.confirm(`Permanently delete ${app.name}? This cannot be undone.`)) return;

    setBusyId(app.id);
    setError("");
    try {
      const response = await fetch(`/api/admin/apps/${app.id}`, { method: "DELETE" });
      const result = (await response.json().catch(() => ({}))) as { error?: string };
      if (!response.ok) {
        setError(result.error || "Unable to delete app.");
        return;
      }
      router.refresh();
    } catch {
      setError("Network error while deleting the app.");
    } finally {
      setBusyId(null);
    }
  };

  const categoryChoices =
    editing && form && !categories.some((category) => category.slug === form.category)
      ? [{ slug: form.category, name: editing.categoryName }, ...categories]
      : categories;

  return (
    <div className="space-y-4">
      {error && !editing && (
        <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-500">
          {error}
        </p>
      )}

      <label className="flex max-w-xl items-center gap-2 rounded-xl border border-line bg-surface px-3.5 py-2.5">
        <Search className="h-4 w-4 shrink-0 text-muted" />
        <span className="sr-only">Search apps</span>
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search by app name, slug, tagline, or website"
          className="min-w-0 flex-1 bg-transparent text-sm text-ink outline-none placeholder:text-muted"
        />
        <span className="shrink-0 text-xs text-muted">{visibleApps.length} apps</span>
      </label>

      {visibleApps.length === 0 ? (
        <div className="rounded-2xl border border-line bg-surface p-8 text-center text-sm text-muted">
          {apps.length === 0 ? "No apps found." : "No apps match your search."}
        </div>
      ) : (
        <div className="space-y-3">
          {visibleApps.map((app) => (
            <article
              key={app.id}
              className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-line bg-surface p-4"
            >
              <div className="flex min-w-0 flex-1 items-center gap-3.5">
                {app.icon ? (
                  <Image
                    src={app.icon}
                    alt=""
                    width={44}
                    height={44}
                    unoptimized
                    className="h-11 w-11 shrink-0 rounded-xl border border-line object-cover"
                  />
                ) : (
                  <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-surface-2 font-bold text-ink">
                    {(app.name[0] || "A").toUpperCase()}
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[15px] font-semibold text-ink">{app.name}</span>
                    <span className="rounded-full bg-surface-2 px-2 py-0.5 text-[11px] font-medium capitalize text-muted">
                      {app.status}
                    </span>
                  </div>
                  <p className="truncate text-[13px] text-muted">{app.tagline}</p>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-[11.5px] text-muted">
                    <span>{app.categoryName}</span>
                    <span>/{app.slug}</span>
                    {app.website && (
                      <a
                        href={app.website}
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
                  disabled={busyId === app.id}
                  onClick={() => openEditor(app)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-line bg-canvas px-3.5 py-1.5 text-[12.5px] font-semibold text-ink transition hover:bg-surface-2 disabled:opacity-50"
                >
                  <Pencil className="h-3.5 w-3.5" />
                  Edit
                </button>
                <button
                  type="button"
                  disabled={busyId === app.id}
                  onClick={() => void deleteApp(app)}
                  className="inline-flex cursor-pointer items-center gap-1.5 rounded-full border border-rose-500/30 bg-canvas px-3.5 py-1.5 text-[12.5px] font-semibold text-rose-500 transition hover:bg-rose-500/10 disabled:opacity-50"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Delete
                </button>
              </div>
            </article>
          ))}
        </div>
      )}

      {editing && form && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && busyId !== editing.id) closeEditor();
          }}
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="edit-app-title"
            className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-3xl border border-line bg-canvas p-5 shadow-2xl sm:p-7"
          >
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 id="edit-app-title" className="text-xl font-bold text-ink">Edit app</h3>
                <p className="mt-1 text-xs text-muted">Slug: /apps/{editing.slug}</p>
              </div>
              <button
                type="button"
                onClick={closeEditor}
                disabled={busyId === editing.id}
                aria-label="Close editor"
                className="rounded-full p-2 text-muted transition hover:bg-surface-2 hover:text-ink disabled:opacity-50"
              >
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
                    value={form.name}
                    onChange={(event) => setForm({ ...form, name: event.target.value })}
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 font-normal outline-none focus:border-accent"
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-ink">
                  Website
                  <input
                    required
                    maxLength={2048}
                    value={form.website}
                    onChange={(event) => setForm({ ...form, website: event.target.value })}
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 font-normal outline-none focus:border-accent"
                  />
                </label>
              </div>

              <label className="block space-y-1.5 text-sm font-medium text-ink">
                Tagline
                <input
                  required
                  maxLength={180}
                  value={form.tagline}
                  onChange={(event) => setForm({ ...form, tagline: event.target.value })}
                  className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 font-normal outline-none focus:border-accent"
                />
              </label>

              <label className="block space-y-1.5 text-sm font-medium text-ink">
                Description
                <textarea
                  maxLength={10000}
                  rows={5}
                  value={form.description}
                  onChange={(event) => setForm({ ...form, description: event.target.value })}
                  className="w-full resize-y rounded-xl border border-line bg-surface px-3 py-2.5 font-normal outline-none focus:border-accent"
                />
              </label>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium text-ink">
                  Icon URL or path
                  <input
                    maxLength={2048}
                    value={form.icon}
                    onChange={(event) => setForm({ ...form, icon: event.target.value })}
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 font-normal outline-none focus:border-accent"
                  />
                </label>
                <label className="space-y-1.5 text-sm font-medium text-ink">
                  Category
                  <select
                    required
                    value={form.category}
                    onChange={(event) => setForm({ ...form, category: event.target.value })}
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 font-normal outline-none focus:border-accent"
                  >
                    {categoryChoices.map((category) => (
                      <option key={category.slug} value={category.slug}>{category.name}</option>
                    ))}
                  </select>
                </label>
              </div>

              <div className="grid gap-4 sm:grid-cols-2">
                <label className="space-y-1.5 text-sm font-medium text-ink">
                  Pricing
                  <select
                    value={form.pricing}
                    onChange={(event) => setForm({ ...form, pricing: event.target.value })}
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 font-normal outline-none focus:border-accent"
                  >
                    <option value="free">Free</option>
                    <option value="freemium">Freemium</option>
                    <option value="paid">Paid</option>
                  </select>
                </label>
                <label className="space-y-1.5 text-sm font-medium text-ink">
                  Price label
                  <input
                    maxLength={80}
                    value={form.priceLabel}
                    onChange={(event) => setForm({ ...form, priceLabel: event.target.value })}
                    placeholder="e.g. $19 or Free"
                    className="w-full rounded-xl border border-line bg-surface px-3 py-2.5 font-normal outline-none focus:border-accent"
                  />
                </label>
              </div>

              {error && (
                <p role="alert" className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-4 py-2.5 text-sm text-rose-500">
                  {error}
                </p>
              )}
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={closeEditor}
                  disabled={busyId === editing.id}
                  className="rounded-full border border-line px-4 py-2 text-sm font-semibold text-ink hover:bg-surface-2 disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={busyId === editing.id}
                  className="rounded-full bg-accent px-4 py-2 text-sm font-semibold text-white hover:opacity-90 disabled:opacity-50"
                >
                  {busyId === editing.id ? "Saving…" : "Save changes"}
                </button>
              </div>
            </form>
          </section>
        </div>
      )}
    </div>
  );
}
