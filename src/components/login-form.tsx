"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import type { User } from "@supabase/supabase-js";
import { ArrowLeft, Mail } from "lucide-react";
import { createSupabaseBrowserClient } from "@/lib/supabase/client";
import { PickMacAppsIcon } from "@/components/brand-logo";
import { InlineAlert } from "@/components/inline-alert";

// Email sign-in is disabled; Google and GitHub OAuth are enabled.
const GOOGLE_LOGIN_ENABLED = true;
const EMAIL_LOGIN_ENABLED = false;

function GitHubIcon({ className = "h-4.5 w-4.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M12 .5C5.65.5.5 5.65.5 12c0 5.08 3.29 9.38 7.86 10.9.58.1.79-.25.79-.56 0-.28-.01-1.02-.02-2-3.2.69-3.87-1.54-3.87-1.54-.52-1.33-1.28-1.69-1.28-1.69-1.05-.72.08-.7.08-.7 1.16.08 1.77 1.19 1.77 1.19 1.03 1.76 2.7 1.25 3.36.96.1-.75.4-1.25.73-1.54-2.55-.29-5.23-1.28-5.23-5.68 0-1.26.45-2.29 1.19-3.1-.12-.29-.52-1.46.11-3.05 0 0 .97-.31 3.17 1.18a11 11 0 0 1 5.78 0c2.2-1.49 3.17-1.18 3.17-1.18.63 1.59.23 2.76.11 3.05.74.81 1.19 1.84 1.19 3.1 0 4.41-2.69 5.38-5.25 5.67.41.36.78 1.06.78 2.14 0 1.54-.01 2.79-.01 3.17 0 .31.21.67.8.56A11.51 11.51 0 0 0 23.5 12C23.5 5.65 18.35.5 12 .5z" />
    </svg>
  );
}

function GoogleIcon({ className = "h-4.5 w-4.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path fill="#EA4335" d="M12 10.2v3.9h5.5c-.24 1.25-.96 2.31-2.04 3.02l3.3 2.56c1.92-1.77 3.04-4.38 3.04-7.48 0-.72-.06-1.42-.19-2.09H12z" />
      <path fill="#34A853" d="M12 22c2.75 0 5.06-.91 6.75-2.46l-3.3-2.56c-.91.61-2.08.98-3.45.98-2.65 0-4.9-1.79-5.7-4.2H2.89v2.64A10.2 10.2 0 0 0 12 22z" />
      <path fill="#4A90E2" d="M6.3 13.76A6.14 6.14 0 0 1 5.98 12c0-.61.11-1.21.32-1.76V7.6H2.89A10.2 10.2 0 0 0 1.8 12c0 1.65.4 3.21 1.09 4.4l3.41-2.64z" />
      <path fill="#FBBC05" d="M12 6.04c1.5 0 2.84.52 3.9 1.53l2.92-2.92C17.05 2.99 14.74 2 12 2 8.01 2 4.55 4.29 2.89 7.6l3.41 2.64c.8-2.41 3.05-4.2 5.7-4.2z" />
    </svg>
  );
}

export function LoginForm({ nextPath = "/" }: { nextPath?: string }) {
  const router = useRouter();
  const [mode, setMode] = useState<"providers" | "password" | "email" | "verify">("providers");
  const [emailMode, setEmailMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState<"github" | "google" | "email" | "verify" | null>(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const safeNext =
    nextPath.startsWith("/") && !nextPath.startsWith("//") && nextPath !== "/"
      ? nextPath
      : "/dashboard";

  const handleOAuth = async (provider: "github" | "google") => {
    setError("");
    setLoading(provider);
    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase is not configured yet.");
      setLoading(null);
      return;
    }

    if (provider === "google") {
      try {
        const response = await fetch(
          `${process.env.NEXT_PUBLIC_SUPABASE_URL}/auth/v1/settings`,
          { headers: { apikey: process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "" } },
        );
        if (!response.ok) throw new Error("Unable to check Google sign-in configuration.");
        const settings = (await response.json()) as {
          external?: { google?: boolean };
        };
        if (settings.external?.google !== true) {
          setError(
            "Google sign-in is disabled in this Supabase project. Enable Google under Authentication → Sign In / Providers and add its OAuth credentials.",
          );
          setLoading(null);
          return;
        }
      } catch {
        setError("Unable to check Google sign-in configuration. Please try again.");
        setLoading(null);
        return;
      }
    }

    const redirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
    const { error: authErr } = await supabase.auth.signInWithOAuth({
      provider,
      options: { redirectTo },
    });

    if (authErr) {
      const providerDisabled =
        provider === "google" &&
        /unsupported provider|provider.{0,30}not enabled/i.test(authErr.message);
      setError(
        providerDisabled
          ? "Google sign-in is disabled in this Supabase project. Enable Google under Authentication → Sign In / Providers and add its OAuth credentials."
          : authErr.message,
      );
      setLoading(null);
    }
  };

  const continueAfterAuth = async (
    user: User,
    supabase: NonNullable<ReturnType<typeof createSupabaseBrowserClient>>,
  ) => {
    const { data: profile, error: profileError } = await supabase
      .from("profiles")
      .select("username, name")
      .eq("id", user.id)
      .maybeSingle();

    const metadataName =
      typeof user.user_metadata?.full_name === "string"
        ? user.user_metadata.full_name
        : typeof user.user_metadata?.name === "string"
          ? user.user_metadata.name
          : undefined;
    window.minilytics?.("identify", {
      user_id: user.id,
      email: user.email ?? undefined,
      name: profile?.name || metadataName,
    });

    setLoading(null);
    if (profileError) {
      setError("We couldn't check your profile. Please try again.");
      return;
    }

    const hasCompletedOnboarding = Boolean(profile?.username && profile.name);
    const destination = hasCompletedOnboarding
      ? safeNext
      : `/onboarding?next=${encodeURIComponent(safeNext)}`;
    router.push(destination);
    router.refresh();
  };

  const handlePasswordAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    const normalizedEmail = email.trim().toLowerCase();
    if (!normalizedEmail || !password) return;

    setError("");
    setNotice("");
    setLoading("email");

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase is not configured yet.");
      setLoading(null);
      return;
    }

    if (emailMode === "signup") {
      const emailRedirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
      const { data, error: authErr } = await supabase.auth.signUp({
        email: normalizedEmail,
        password,
        options: { emailRedirectTo },
      });

      if (authErr) {
        setError(authErr.message);
        setLoading(null);
        return;
      }

      window.minilytics?.("goal", "signup_completed");

      if (data.session && data.user) {
        await continueAfterAuth(data.user, supabase);
        return;
      }

      if (data.user) {
        const metadataName =
          typeof data.user.user_metadata?.full_name === "string"
            ? data.user.user_metadata.full_name
            : typeof data.user.user_metadata?.name === "string"
              ? data.user.user_metadata.name
              : undefined;
        window.minilytics?.("identify", {
          user_id: data.user.id,
          email: data.user.email ?? normalizedEmail,
          name: metadataName,
        });
      }

      setLoading(null);
      setPassword("");
      setNotice(`Check ${normalizedEmail} for a confirmation link. After confirming, you can finish setting up your account.`);
      return;
    }

    const { data, error: authErr } = await supabase.auth.signInWithPassword({
      email: normalizedEmail,
      password,
    });

    if (authErr) {
      setError(authErr.message);
      setLoading(null);
      return;
    }

    if (!data.user) {
      setError("We couldn't sign you in. Please try again.");
      setLoading(null);
      return;
    }

    setPassword("");
    await continueAfterAuth(data.user, supabase);
  };

  const handleSendCode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setError("");
    setNotice("");
    setLoading("email");

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase is not configured yet.");
      setLoading(null);
      return;
    }

    const emailRedirectTo = `${window.location.origin}/auth/callback?next=${encodeURIComponent(safeNext)}`;
    const { error: otpErr } = await supabase.auth.signInWithOtp({
      email: email.trim(),
      options: { emailRedirectTo },
    });

    setLoading(null);
    if (otpErr) {
      setError(otpErr.message);
      return;
    }

    setMode("verify");
    setNotice(`We sent a sign-in link & code to ${email.trim()}.`);
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!otp.trim()) return;
    setError("");
    setLoading("verify");

    const supabase = createSupabaseBrowserClient();
    if (!supabase) {
      setError("Supabase is not configured yet.");
      setLoading(null);
      return;
    }

    const { data: verifyData, error: verifyErr } = await supabase.auth.verifyOtp({
      email: email.trim(),
      token: otp.trim(),
      type: "email",
    });

    if (verifyErr) {
      setLoading(null);
      setError(verifyErr.message);
      return;
    }

    if (verifyData.user) {
      await continueAfterAuth(verifyData.user, supabase);
      return;
    }

    setLoading(null);
    setError("We couldn't verify your sign-in. Please try again.");
  };

  return (
    <div className="mx-auto w-full max-w-[380px] text-center">
      {/* Centered App Icon */}
      <div className="flex justify-center">
        <PickMacAppsIcon className="h-12 w-12 shadow-sm" />
      </div>

      <h1 className="mt-6 text-[26px] font-bold tracking-[-0.025em] text-ink">
        Sign in to PickMacApps
      </h1>
      <p className="mt-2 text-[14px] leading-relaxed text-muted">
        List your Mac apps for free, and keep them up to date in one place.
      </p>

      {error && (
        <InlineAlert variant="error" className="mt-5">
          {error}
        </InlineAlert>
      )}

      {notice && (
        <InlineAlert variant="success" className="mt-5">
          {notice}
        </InlineAlert>
      )}

      {mode === "providers" ? (
        <div className="mt-7 space-y-2.5">
          {/* Google (primary) */}
          {GOOGLE_LOGIN_ENABLED && (
            <button
              type="button"
              disabled={loading !== null}
              onClick={() => handleOAuth("google")}
              className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-line bg-surface px-4 text-[13.5px] font-semibold text-ink transition hover:border-line-2 hover:bg-surface-2 disabled:opacity-60 cursor-pointer"
            >
              <GoogleIcon />
              <span>{loading === "google" ? "Connecting..." : "Continue with Google"}</span>
            </button>
          )}

          {/* GitHub */}
          <button
            type="button"
            disabled={loading !== null}
            onClick={() => handleOAuth("github")}
            className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-line bg-surface px-4 text-[13.5px] font-semibold text-ink transition hover:border-line-2 hover:bg-surface-2 disabled:opacity-60 cursor-pointer"
          >
            <GitHubIcon />
            <span>{loading === "github" ? "Connecting..." : "Continue with GitHub"}</span>
          </button>

          {/* Email */}
          {EMAIL_LOGIN_ENABLED && (
            <>
              <div className="relative py-2">
                <div className="absolute inset-0 flex items-center" aria-hidden="true">
                  <div className="w-full border-t border-line" />
                </div>
                <div className="relative flex justify-center">
                  <span className="bg-canvas px-3 text-[12px] text-muted">or</span>
                </div>
              </div>

              <button
                type="button"
                disabled={loading !== null}
                onClick={() => {
                  setError("");
                  setMode("password");
                }}
                className="flex h-11 w-full items-center justify-center gap-2.5 rounded-xl border border-line bg-surface px-4 text-[13.5px] font-semibold text-ink transition hover:border-line-2 hover:bg-surface-2 cursor-pointer"
              >
                <Mail className="h-4 w-4 text-muted" />
                <span>Continue with email</span>
              </button>
            </>
          )}
        </div>
      ) : mode === "password" ? (
        <form onSubmit={handlePasswordAuth} className="mt-7 space-y-3 text-left">
          <div className="grid grid-cols-2 rounded-xl border border-line bg-surface p-1 text-[13px]">
            {([
              { id: "signin", label: "Sign in" },
              { id: "signup", label: "Create account" },
            ] as const).map((option) => (
              <button
                key={option.id}
                type="button"
                aria-pressed={emailMode === option.id}
                onClick={() => {
                  setError("");
                  setNotice("");
                  setEmailMode(option.id);
                }}
                className={`rounded-lg py-2 font-medium transition cursor-pointer ${
                  emailMode === option.id ? "bg-ink text-canvas" : "text-muted hover:text-ink"
                }`}
              >
                {option.label}
              </button>
            ))}
          </div>
          <p className="text-[13px] leading-relaxed text-muted">
            {emailMode === "signup"
              ? "Create an account with your email and a password."
              : "Enter your email and password to sign in."}
          </p>
          <input
            type="email"
            required
            autoFocus
            autoComplete="email"
            name="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            aria-label="Email address"
            className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-[14px] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />
          <input
            type="password"
            required
            minLength={emailMode === "signup" ? 8 : undefined}
            autoComplete={emailMode === "signup" ? "new-password" : "current-password"}
            name="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Password"
            aria-label="Password"
            className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-[14px] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />
          {emailMode === "signup" && (
            <p className="text-[12px] text-muted">Use at least 8 characters.</p>
          )}
          <button
            type="submit"
            disabled={!email.trim() || !password || loading !== null}
            data-ml-goal={emailMode === "signup" ? "signup_click" : undefined}
            className="h-11 w-full rounded-xl bg-accent text-[13.5px] font-semibold text-white transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
          >
            {loading === "email"
              ? emailMode === "signup"
                ? "Creating account..."
                : "Signing in..."
              : emailMode === "signup"
                ? "Create account"
                : "Sign in"}
          </button>
          <button
            type="button"
            onClick={() => {
              setError("");
              setNotice("");
              setMode("email");
            }}
            className="text-[13px] font-medium text-muted transition hover:text-ink cursor-pointer"
          >
            Use a sign-in code instead
          </button>
          <button
            type="button"
            onClick={() => {
              setError("");
              setNotice("");
              setMode("providers");
            }}
            className="inline-flex items-center gap-1.5 pt-1 text-[13px] font-medium text-muted transition hover:text-ink cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Other ways to sign in</span>
          </button>
        </form>
      ) : mode === "email" ? (
        <form onSubmit={handleSendCode} className="mt-7 space-y-3 text-left">
          <p className="text-[13px] leading-relaxed text-muted">
            Enter your email address, and we&apos;ll send you a code to sign in.
          </p>
          <input
            type="email"
            required
            autoFocus
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="Email address"
            aria-label="Email address"
            className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 text-[14px] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            disabled={!email.trim() || loading === "email"}
            className="h-11 w-full rounded-xl bg-accent text-[13.5px] font-semibold text-white transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
          >
            {loading === "email" ? "Sending code..." : "Send code"}
          </button>
          <button
            type="button"
            onClick={() => {
              setError("");
              setMode("providers");
            }}
            className="inline-flex items-center gap-1.5 pt-1 text-[13px] font-medium text-muted transition hover:text-ink cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Other ways to sign in</span>
          </button>
        </form>
      ) : (
        <form onSubmit={handleVerifyOtp} className="mt-7 space-y-3 text-left">
          <p className="text-[13px] leading-relaxed text-muted">
            Enter the 6-digit verification code from your email (or click the magic link).
          </p>
          <input
            type="text"
            required
            autoFocus
            value={otp}
            onChange={(e) => setOtp(e.target.value)}
            placeholder="Verification code"
            aria-label="Verification code"
            className="h-11 w-full rounded-xl border border-line bg-surface px-3.5 font-mono text-[14px] tracking-widest text-ink placeholder:text-muted focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            disabled={!otp.trim() || loading === "verify"}
            className="h-11 w-full rounded-xl bg-accent text-[13.5px] font-semibold text-white transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
          >
            {loading === "verify" ? "Verifying..." : "Verify & Sign in"}
          </button>
          <button
            type="button"
            onClick={() => {
              setError("");
              setNotice("");
              setMode("providers");
            }}
            className="inline-flex items-center gap-1.5 pt-1 text-[13px] font-medium text-muted transition hover:text-ink cursor-pointer"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Other ways to sign in</span>
          </button>
        </form>
      )}

      {/* Legal Footer */}
      <p className="mt-8 text-[12px] leading-relaxed text-faint">
        The first time you sign in, your account is created, and you agree to the{" "}
        <a href="https://pickmacapps.store/terms" className="underline hover:text-ink">
          terms
        </a>{" "}
        and the{" "}
        <a href="https://pickmacapps.store/privacy" className="underline hover:text-ink">
          privacy policy
        </a>
        . PickMacApps never posts anything for you.
      </p>
    </div>
  );
}
