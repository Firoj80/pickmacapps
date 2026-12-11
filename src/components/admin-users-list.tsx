"use client";

import { useMemo, useState } from "react";
import { Search } from "lucide-react";

export interface AdminUserItem {
  id: string;
  email: string;
  name: string;
  username: string;
  submittedCount: number;
  ownedCount: number;
  createdAt: string;
  lastSignInAt: string;
}

function formatDate(value: string): string {
  if (!value) return "—";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "—" : date.toLocaleDateString();
}

const RENDER_PAGE_SIZE = 100;

export function AdminUsersList({ users }: { users: AdminUserItem[] }) {
  const [query, setQuery] = useState("");
  const [renderLimit, setRenderLimit] = useState(RENDER_PAGE_SIZE);

  const filteredUsers = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return users;
    return users.filter((user) =>
      [user.name, user.username, user.email].some((value) =>
        value.toLowerCase().includes(needle),
      ),
    );
  }, [users, query]);

  const visibleUsers = filteredUsers.slice(0, renderLimit);

  return (
    <div className="space-y-4">
      <label className="flex max-w-xl items-center gap-2 rounded-xl border border-zinc-200 bg-white px-3.5 py-2.5 dark:border-white/10 dark:bg-[#141416]">
        <Search className="h-4 w-4 shrink-0 text-zinc-400" />
        <span className="sr-only">Search users</span>
        <input
          value={query}
          onChange={(event) => {
            setQuery(event.target.value);
            setRenderLimit(RENDER_PAGE_SIZE);
          }}
          placeholder="Search by name, username, or email"
          className="min-w-0 flex-1 bg-transparent text-sm outline-none placeholder:text-zinc-400"
        />
        <span className="shrink-0 text-xs text-zinc-500 dark:text-zinc-400">
          {filteredUsers.length} of {users.length} users
        </span>
      </label>

      {filteredUsers.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-zinc-300 p-8 text-center text-sm text-zinc-500 dark:border-white/15 dark:text-zinc-400">
          {users.length === 0 ? "No registered users yet." : "No users match your search."}
        </div>
      ) : (
        <div className="overflow-x-auto rounded-2xl border border-zinc-200/80 bg-white dark:border-white/10 dark:bg-[#141416]">
          <table className="w-full min-w-[760px] text-left text-xs">
            <thead className="border-b border-zinc-200 text-zinc-500 dark:border-white/10 dark:text-zinc-400">
              <tr>
                <th className="px-4 py-3 font-medium">User</th>
                <th className="px-4 py-3 font-medium">Email</th>
                <th className="px-4 py-3 font-medium">Submitted apps</th>
                <th className="px-4 py-3 font-medium">Owned apps</th>
                <th className="px-4 py-3 font-medium">Joined</th>
                <th className="px-4 py-3 font-medium">Last sign-in</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-zinc-100 dark:divide-white/5">
              {visibleUsers.map((user) => (
                <tr key={user.id}>
                  <td className="px-4 py-3.5">
                    <p className="font-medium text-zinc-950 dark:text-white">
                      {user.name || user.email.split("@")[0] || "Unnamed user"}
                    </p>
                    {user.username && (
                      <p className="mt-0.5 text-zinc-500 dark:text-zinc-400">@{user.username}</p>
                    )}
                  </td>
                  <td className="px-4 py-3.5">{user.email || "—"}</td>
                  <td className="px-4 py-3.5">{user.submittedCount}</td>
                  <td className="px-4 py-3.5">{user.ownedCount}</td>
                  <td className="px-4 py-3.5">{formatDate(user.createdAt)}</td>
                  <td className="px-4 py-3.5">{formatDate(user.lastSignInAt)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {filteredUsers.length > renderLimit && (
        <button
          type="button"
          onClick={() => setRenderLimit((limit) => limit + RENDER_PAGE_SIZE)}
          className="rounded-full border border-zinc-300 px-4 py-2 text-xs font-semibold text-zinc-700 transition hover:bg-zinc-100 dark:border-white/15 dark:text-zinc-200 dark:hover:bg-white/10"
        >
          Show more ({filteredUsers.length - renderLimit} remaining)
        </button>
      )}
    </div>
  );
}
