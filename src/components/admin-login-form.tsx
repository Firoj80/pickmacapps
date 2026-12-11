"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LockKeyhole, ShieldCheck } from "lucide-react";
import { isAdminUser } from "@/lib/admin-auth";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { PickMacAppsIcon } from "@/components/brand-logo";

export function AdminLoginForm({
  accessDeniedEmail,
  configurationError,
}: {
  accessDeniedEmail?: string;
  configurationError?: string;
}) {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const signOut = async () => {
    setError("");
    setLoading(true);
    try {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setError("Supabase is not configured.");
        return;
      }
      const { error: signOutError } = await supabase.auth.signOut();
      if (signOutError) {
        setError("Unable to sign out. Please try again.");
        return;
      }
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError("");
    setLoading(true);

    try {
      const supabase = createSupabaseBrowserClient();
      if (!supabase) {
        setError("Admin sign-in is unavailable because Supabase is not configured.");
        return;
      }

      const { data, error: signInError } = await supabase.auth.signInWithPassword({
        email: email.trim().toLowerCase(),
        password,
      });

      if (signInError) {
        setError(signInError.message);
        return;
      }

      if (!isAdminUser(data.user)) {
        const { error: signOutError } = await supabase.auth.signOut();
        if (signOutError) {
          setError("This account does not have admin access. Sign out and try an administrator account.");
          return;
        }
        setError("This account does not have confirmed admin access.");
        return;
      }

      router.replace("/admin");
      router.refresh();
    } catch {
      setError("Unable to sign in right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      data-admin-page
      className="flex min-h-screen items-center justify-center bg-[#f4f5f7] px-4 py-10 text-zinc-950 dark:bg-[#09090b] dark:text-zinc-50"
    >
      <section className="w-full max-w-[420px] rounded-3xl border border-black/8 bg-white p-7 shadow-xl shadow-black/5 dark:border-white/10 dark:bg-[#141416] sm:p-9">
        <div className="flex items-center gap-3">
          <PickMacAppsIcon className="h-11 w-11" />
          <div>
            <p className="text-sm font-bold tracking-tight">PickMacApps</p>
            <p className="mt-0.5 text-xs text-zinc-500 dark:text-zinc-400">Admin workspace</p>
          </div>
        </div>

        {accessDeniedEmail ? (
          <div className="mt-9">
            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-600 dark:text-amber-400">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <h1 className="mt-5 text-2xl font-bold tracking-tight">Admin access required</h1>
            <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
              {accessDeniedEmail} is signed in, but this account does not have confirmed admin access.
              Sign out and use an authorized admin account.
            </p>
            <button
              type="button"
              onClick={() => void signOut()}
              disabled={loading}
              className="mt-6 w-full rounded-xl bg-zinc-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:opacity-50 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
            >
              {loading ? "Signing out…" : "Sign out"}
            </button>
          </div>
        ) : (
          <>
            <div className="mt-9">
              <h1 className="text-2xl font-bold tracking-tight">Admin sign in</h1>
              <p className="mt-2 text-sm leading-6 text-zinc-600 dark:text-zinc-400">
                Sign in with your authorized administrator account.
              </p>
            </div>

            <form onSubmit={handleSubmit} className="mt-7 space-y-4">
              <label className="block space-y-1.5 text-sm font-medium">
                Email
                <input
                  type="email"
                  autoComplete="username"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  disabled={Boolean(configurationError) || loading}
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-3 text-sm outline-none transition focus:border-blue-500 dark:border-white/10 dark:bg-black/20"
                />
              </label>
              <label className="block space-y-1.5 text-sm font-medium">
                Password
                <input
                  type="password"
                  autoComplete="current-password"
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  disabled={Boolean(configurationError) || loading}
                  className="w-full rounded-xl border border-zinc-200 bg-white px-3.5 py-3 text-sm outline-none transition focus:border-blue-500 dark:border-white/10 dark:bg-black/20"
                />
              </label>

              {(error || configurationError) && (
                <p role="alert" className="rounded-xl border border-rose-500/25 bg-rose-500/10 px-3.5 py-3 text-sm text-rose-600 dark:text-rose-400">
                  {error || configurationError}
                </p>
              )}

              <button
                type="submit"
                disabled={Boolean(configurationError) || loading}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-zinc-950 px-4 py-3 text-sm font-semibold text-white transition hover:bg-zinc-800 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-white dark:text-zinc-950 dark:hover:bg-zinc-200"
              >
                <LockKeyhole className="h-4 w-4" />
                {loading ? "Signing in…" : "Sign in"}
              </button>
            </form>
          </>
        )}
      </section>
    </main>
  );
}
