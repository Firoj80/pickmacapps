"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Ban,
  ExternalLink,
  Mail,
  Search,
  Shield,
  ShieldOff,
  Trash2,
  UserCheck,
} from "lucide-react";
import { OptimizedImage } from "@/components/optimized-image";
import { InlineAlert } from "@/components/inline-alert";
import { useToast } from "@/components/toast";

export interface AdminUserItem {
  id: string;
  email: string;
  name: string;
  username: string;
  avatarUrl?: string;
  providers: string[];
  primaryProvider: string;
  isAdmin: boolean;
  isBanned: boolean;
  emailConfirmed: boolean;
  submittedCount: number;
  ownedCount: number;
  createdAt: string;
  lastSignInAt: string;
}

type UserFilter = "all" | "github" | "email" | "with-apps" | "admins" | "banned";

function formatDate(value: string): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}

function formatProviderLabel(provider: string): string {
  const p = provider.toLowerCase();
  if (p === "github") return "GitHub";
  if (p === "google") return "Google";
  if (p === "email") return "Email";
  return p ? p.charAt(0).toUpperCase() + p.slice(1) : "Email";
}

function ProviderBadge({ provider }: { provider: string }) {
  const p = provider.toLowerCase();
  if (p === "github") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full border border-zinc-300 bg-zinc-100 px-2.5 py-0.5 text-[11px] font-semibold text-zinc-900 dark:border-white/15 dark:bg-white/10 dark:text-white">
        <svg viewBox="0 0 24 24" fill="currentColor" className="h-3 w-3 shrink-0" aria-hidden="true">
          <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.38 7.86 10.9.58.1.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
        </svg>
        <span>GitHub</span>
      </span>
    );
  }

  if (p === "google") {
    return (
      <span className="inline-flex items-center gap-1 rounded-full bg-sky-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-sky-600 dark:text-sky-300">
        <span>Google</span>
      </span>
    );
  }

  return (
    <span className="inline-flex items-center gap-1 rounded-full bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-600 dark:text-amber-300">
      <Mail className="h-3 w-3 shrink-0" />
      <span>{formatProviderLabel(provider)}</span>
    </span>
  );
}

const RENDER_PAGE_SIZE = 100;

export function AdminUsersList({ users }: { users: AdminUserItem[] }) {
  const router = useRouter();
  const { confirm, toast } = useToast();
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState<UserFilter>("all");
  const [renderLimit, setRenderLimit] = useState(RENDER_PAGE_SIZE);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [error, setError] = useState("");

  const stats = useMemo(() => {
    const github = users.filter((u) => u.providers.includes("github") || u.primaryProvider === "github").length;
    const email = users.filter((u) => u.primaryProvider === "email" && !u.providers.includes("github")).length;
    const banned = users.filter((u) => u.isBanned).length;
    return { total: users.length, github, email, banned };
  }, [users]);

  const filteredUsers = useMemo(() => {
    const needle = query.trim().toLowerCase();
    return users.filter((user) => {
      if (filter === "github" && !user.providers.includes("github") && user.primaryProvider !== "github") {
        return false;
      }
      if (filter === "email" && (user.providers.includes("github") || user.primaryProvider !== "email")) {
        return false;
      }
      if (filter === "with-apps" && user.submittedCount === 0 && user.ownedCount === 0) {
        return false;
      }
      if (filter === "admins" && !user.isAdmin) {
        return false;
      }
      if (filter === "banned" && !user.isBanned) {
        return false;
      }

      if (!needle) return true;
      return [user.name, user.username, user.email, user.primaryProvider, ...user.providers].some(
        (value) => value.toLowerCase().includes(needle),
      );
    });
  }, [users, query, filter]);

  const visibleUsers = filteredUsers.slice(0, renderLimit);

  const handleAction = async (
    user: AdminUserItem,
    action: "ban" | "unban" | "make_admin" | "remove_admin",
  ) => {
    const labelMap = {
      ban: `Ban ${user.name || user.email}? They will no longer be able to sign in.`,
      unban: `Unban ${user.name || user.email}?`,
      make_admin: `Grant admin access to ${user.name || user.email}?`,
      remove_admin: `Remove admin access from ${user.name || user.email}?`,
    };
    const confirmed = await confirm({
      title: action === "ban" ? "Ban user" : action === "unban" ? "Unban user" : "Update role",
      message: labelMap[action],
      confirmLabel: action === "ban" ? "Ban user" : "Confirm",
      destructive: action === "ban",
    });
    if (!confirmed) return;

    setError("");
    setBusyId(user.id);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(user.id)}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Unable to update user.");
        return;
      }
      toast.success("User updated.");
      router.refresh();
    } catch {
      setError("Network error while updating user.");
    } finally {
      setBusyId(null);
    }
  };

  const handleDelete = async (user: AdminUserItem) => {
    const confirmed = await confirm({
      title: `Delete ${user.name || user.email}?`,
      message: "This permanently deletes their authentication account and profile. This cannot be undone.",
      confirmLabel: "Delete user",
      destructive: true,
    });
    if (!confirmed) return;

    setError("");
    setBusyId(user.id);
    try {
      const res = await fetch(`/api/admin/users/${encodeURIComponent(user.id)}`, {
        method: "DELETE",
      });
      const json = (await res.json().catch(() => ({}))) as { error?: string };
      if (!res.ok) {
        setError(json.error || "Unable to delete user.");
        return;
      }
      toast.success("User deleted.");
      router.refresh();
    } catch {
      setError("Network error while deleting user.");
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Stats Row */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 dark:border-white/10 dark:bg-[#141416]">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Total users</p>
          <p className="mt-1 text-2xl font-bold text-zinc-950 dark:text-white">{stats.total}</p>
        </div>
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 dark:border-white/10 dark:bg-[#141416]">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">GitHub signups</p>
          <p className="mt-1 text-2xl font-bold text-zinc-950 dark:text-white">{stats.github}</p>
        </div>
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 dark:border-white/10 dark:bg-[#141416]">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Email signups</p>
          <p className="mt-1 text-2xl font-bold text-zinc-950 dark:text-white">{stats.email}</p>
        </div>
        <div className="rounded-2xl border border-zinc-200/80 bg-white p-4 dark:border-white/10 dark:bg-[#141416]">
          <p className="text-xs font-medium text-zinc-500 dark:text-zinc-400">Banned</p>
          <p className="mt-1 text-2xl font-bold text-rose-500">{stats.banned}</p>
        </div>
      </div>

      {/* Search + Filter Pills */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <label className="flex w-full max-w-md items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 dark:border-white/10 dark:bg-[#141416]">
          <Search className="h-4 w-4 shrink-0 text-zinc-400" />
          <span className="sr-only">Search users</span>
          <input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setRenderLimit(RENDER_PAGE_SIZE);
            }}
            placeholder="Search by name, @username, email, or method"
            className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-zinc-400"
          />
          <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
            {filteredUsers.length} / {users.length}
          </span>
        </label>

        <div className="flex flex-wrap gap-1.5">
          {([
            { id: "all", label: "All" },
            { id: "github", label: "GitHub" },
            { id: "email", label: "Email" },
            { id: "with-apps", label: "With apps" },
            { id: "admins", label: "Admins" },
            { id: "banned", label: "Banned" },
          ] as Array<{ id: UserFilter; label: string }>).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => {
                setFilter(tab.id);
                setRenderLimit(RENDER_PAGE_SIZE);
              }}
              className={`rounded-full px-3 py-1.5 text-xs font-semibold transition cursor-pointer ${
                filter === tab.id
                  ? "bg-zinc-950 text-white dark:bg-white dark:text-zinc-950"
                  : "border border-zinc-200 bg-white text-zinc-600 hover:text-zinc-950 dark:border-white/10 dark:bg-[#141416] dark:text-zinc-300 dark:hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {error && <InlineAlert>{error}</InlineAlert>}

      {filteredUsers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-white/15 dark:text-zinc-400">
          {users.length === 0 ? "No registered users yet." : "No users match your search or filter."}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200/80 bg-white dark:border-white/10 dark:bg-[#141416]">
          <table className="w-full min-w-[920px] text-left text-xs">
            <thead className="border-b border-zinc-200 text-zinc-500 dark:border-white/10 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Signup method</th>
                <th className="px-4 py-3 font-medium">Apps</th>
                <th className="px-4 py-3 font-medium">Joined</th>
                <th className="px-4 py-3 font-medium">Last sign-in</th>
                <th className="px-4 py-3 font-medium text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-white/5">
              {visibleUsers.map((user) => {
                const displayName = user.name || user.email.split("@")[0] || "Unnamed user";
                const isBusy = busyId === user.id;
                const uniqueProviders = user.providers.length > 0 ? user.providers : [user.primaryProvider || "email"];
                return (
                  <tr key={user.id} className={user.isBanned ? "bg-rose-500/5" : ""}>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-2.5">
                        {user.avatarUrl ? (
                          <OptimizedImage
                            src={user.avatarUrl}
                            alt={displayName}
                            width={32}
                            height={32}
                            className="h-8 w-8 shrink-0 rounded-full border border-zinc-200 object-cover dark:border-white/10"
                          />
                        ) : (
                          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-zinc-100 text-xs font-bold text-zinc-700 dark:bg-white/10 dark:text-zinc-200">
                            {(displayName[0] || "U").toUpperCase()}
                          </div>
                        )}
                        <div className="min-w-0">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="font-medium text-zinc-950 dark:text-white">
                              {displayName}
                            </p>
                            {user.isAdmin && (
                              <span className="rounded-full bg-violet-500/15 px-2 py-0.5 text-[10px] font-semibold text-violet-600 dark:text-violet-300">
                                Admin
                              </span>
                            )}
                            {user.isBanned && (
                              <span className="rounded-full bg-rose-500/15 px-2 py-0.5 text-[10px] font-semibold text-rose-500">
                                Banned
                              </span>
                            )}
                          </div>
                          {user.username && (
                            <div className="mt-0.5 flex items-center gap-1.5 text-zinc-500 dark:text-zinc-400">
                              <span>@{user.username}</span>
                              {user.ownedCount > 0 && (
                                <Link
                                  href={`/u/${user.username}`}
                                  target="_blank"
                                  className="inline-flex items-center gap-0.5 text-sky-500 hover:underline"
                                >
                                  <span>Page</span>
                                  <ExternalLink className="h-2.5 w-2.5" />
                                </Link>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="text-zinc-700 dark:text-zinc-300">{user.email || "—"}</span>
                    </td>
                    <td className="px-4 py-3.5">
                      <div className="flex flex-wrap gap-1">
                        {uniqueProviders.map((prov) => (
                          <ProviderBadge key={prov} provider={prov} />
                        ))}
                      </div>
                    </td>
                    <td className="px-4 py-3.5">
                      <span className="font-medium text-zinc-900 dark:text-zinc-100">
                        {user.ownedCount} owned
                      </span>
                      <span className="text-zinc-400"> · {user.submittedCount} sub</span>
                    </td>
                    <td className="px-4 py-3.5">{formatDate(user.createdAt)}</td>
                    <td className="px-4 py-3.5">{formatDate(user.lastSignInAt)}</td>
                    <td className="px-4 py-3.5">
                      <div className="flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleAction(user, user.isBanned ? "unban" : "ban")}
                          title={user.isBanned ? "Unban user" : "Ban user"}
                          className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-[11px] font-medium transition disabled:opacity-50 cursor-pointer ${
                            user.isBanned
                              ? "border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10 dark:text-emerald-400"
                              : "border-zinc-200 text-zinc-700 hover:bg-zinc-100 dark:border-white/15 dark:text-zinc-300 dark:hover:bg-white/10"
                          }`}
                        >
                          {user.isBanned ? (
                            <>
                              <UserCheck className="h-3 w-3" />
                              <span>Unban</span>
                            </>
                          ) : (
                            <>
                              <Ban className="h-3 w-3" />
                              <span>Ban</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() =>
                            void handleAction(user, user.isAdmin ? "remove_admin" : "make_admin")
                          }
                          title={user.isAdmin ? "Remove admin" : "Make admin"}
                          className="inline-flex items-center gap-1 rounded-full border border-zinc-200 px-2.5 py-1 text-[11px] font-medium text-zinc-700 transition hover:bg-zinc-100 disabled:opacity-50 dark:border-white/15 dark:text-zinc-300 dark:hover:bg-white/10 cursor-pointer"
                        >
                          {user.isAdmin ? (
                            <>
                              <ShieldOff className="h-3 w-3" />
                              <span>Demote</span>
                            </>
                          ) : (
                            <>
                              <Shield className="h-3 w-3" />
                              <span>Admin</span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => void handleDelete(user)}
                          title="Delete user"
                          className="inline-flex items-center gap-1 rounded-full border border-rose-500/30 px-2.5 py-1 text-[11px] font-medium text-rose-500 transition hover:bg-rose-500/10 disabled:opacity-50 cursor-pointer"
                        >
                          <Trash2 className="h-3 w-3" />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {filteredUsers.length > renderLimit && (
        <button
          type="button"
          onClick={() => setRenderLimit((limit) => limit + RENDER_PAGE_SIZE)}
          className="rounded-full border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:border-white/15 dark:text-zinc-200 dark:hover:bg-white/10 cursor-pointer"
        >
          Show more ({filteredUsers.length - renderLimit} remaining)
        </button>
      )}
    </div>
  );
}
