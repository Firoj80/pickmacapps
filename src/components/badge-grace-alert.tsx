"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertTriangle, Check, Copy, Sparkles } from "lucide-react";
import { OptimizedImage } from "@/components/optimized-image";

export interface BadgeAlertApp {
  id: string;
  name: string;
  slug: string;
  website: string;
  daysLeft: number;
}

export function BadgeGraceAlert({
  apps,
  noBadgePriceLabel = "$2",
  weeklyPriceLabel = "$7/wk",
}: {
  apps: BadgeAlertApp[];
  noBadgePriceLabel?: string;
  weeklyPriceLabel?: string;
}) {
  const router = useRouter();
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [checkingId, setCheckingId] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Record<string, { ok: boolean; text: string }>>({});

  if (apps.length === 0) return null;

  const verifyBadge = async (app: BadgeAlertApp) => {
    setCheckingId(app.id);
    setMessages((prev) => ({ ...prev, [app.id]: { ok: true, text: "" } }));
    try {
      const res = await fetch(`/api/submit/${app.id}/check-badge`, { method: "POST" });
      const json = (await res.json()) as { found?: boolean; message?: string; error?: string };
      if (json.found) {
        setMessages((prev) => ({
          ...prev,
          [app.id]: { ok: true, text: json.message || "Badge verified! Your app stays published." },
        }));
        router.refresh();
      } else {
        setMessages((prev) => ({
          ...prev,
          [app.id]: {
            ok: false,
            text: json.error || json.message || "Dofollow badge link not found yet on your site.",
          },
        }));
      }
    } catch {
      setMessages((prev) => ({
        ...prev,
        [app.id]: { ok: false, text: "Network error while checking your site." },
      }));
    } finally {
      setCheckingId(null);
    }
  };

  const payNoBadge = async (app: BadgeAlertApp) => {
    setPayingId(app.id);
    try {
      const res = await fetch("/api/checkout/no-badge", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ appId: app.id }),
      });
      const json = (await res.json()) as { checkoutUrl?: string; error?: string };
      if (!res.ok || !json.checkoutUrl) {
        setMessages((prev) => ({
          ...prev,
          [app.id]: { ok: false, text: json.error || "Unable to start checkout." },
        }));
        setPayingId(null);
        return;
      }
      window.location.href = json.checkoutUrl;
    } catch {
      setMessages((prev) => ({
        ...prev,
        [app.id]: { ok: false, text: "Network error while starting checkout." },
      }));
      setPayingId(null);
    }
  };

  return (
    <div className="mt-5 space-y-3 sm:mt-6">
      {apps.map((app) => {
        const badgeSvgPath =
          theme === "dark"
            ? "/badge/featured-on-pickmacapps-dark.svg"
            : "/badge/featured-on-pickmacapps.svg";
        const snippet = `<a href="https://pickmacapps.store/apps/${app.slug}?ref=badge" target="_blank" rel="noopener">\n  <img src="https://pickmacapps.store${badgeSvgPath}"\n       alt="${app.name} is featured on PickMacApps"\n       height="54" style="height:54px;width:auto">\n</a>`;
        const isExpanded = expandedId === app.id;
        const msg = messages[app.id];

        return (
          <div
            key={app.id}
            className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4"
          >
            <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="flex min-w-0 items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-500" />
                <div className="min-w-0">
                  <p className="text-[13.5px] leading-snug font-semibold text-ink">
                    {app.name} needs the PickMacApps badge ({app.daysLeft}{" "}
                    {app.daysLeft === 1 ? "day" : "days"} left)
                  </p>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-muted">
                    Add our dofollow badge on {app.website || "your site"} within {app.daysLeft} days to stay published — or pay {noBadgePriceLabel} once to stay live without a badge, or feature your app.
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : app.id)}
                  className="rounded-full border border-line bg-canvas px-3.5 py-1.5 text-[12px] font-semibold text-ink transition hover:bg-surface-2 cursor-pointer"
                >
                  {isExpanded ? "Hide badge" : "Add & Verify Badge"}
                </button>
                <button
                  type="button"
                  disabled={payingId === app.id}
                  onClick={() => void payNoBadge(app)}
                  className="rounded-full bg-amber-500 px-3.5 py-1.5 text-[12px] font-semibold text-zinc-950 transition hover:bg-amber-400 disabled:opacity-50 cursor-pointer"
                >
                  {payingId === app.id ? "Redirecting…" : `Pay ${noBadgePriceLabel} (No Badge)`}
                </button>
                <Link
                  href="/launch?plan=week"
                  className="inline-flex items-center gap-1 rounded-full bg-accent px-3.5 py-1.5 text-[12px] font-semibold text-white transition hover:brightness-110"
                >
                  <Sparkles className="h-3 w-3" />
                  <span>Feature ({weeklyPriceLabel})</span>
                </Link>
              </div>
            </div>

            {isExpanded && (
              <div className="mt-4 space-y-3 border-t border-rose-500/20 pt-4">
                <div className="flex gap-2">
                  {(["light", "dark"] as const).map((t) => (
                    <button
                      key={t}
                      type="button"
                      onClick={() => setTheme(t)}
                      className={`rounded-full px-3 py-1 text-[11.5px] font-medium capitalize cursor-pointer ${
                        theme === t ? "bg-ink text-canvas" : "bg-surface-2 text-body"
                      }`}
                    >
                      {t} site
                    </button>
                  ))}
                </div>
                <div
                  className={`flex items-center justify-center rounded-xl border p-3.5 ${
                    theme === "light" ? "border-black/10 bg-white" : "border-white/10 bg-[#14161c]"
                  }`}
                >
                  <OptimizedImage
                    src={badgeSvgPath}
                    alt="Featured on PickMacApps"
                    width={200}
                    height={48}
                    className="h-[44px] w-auto"
                  />
                </div>
                <div className="overflow-hidden rounded-xl bg-[#111318] text-white">
                  <div className="flex items-center justify-between border-b border-white/10 px-3 py-1.5 text-[11px] text-white/60">
                    <span>HTML snippet</span>
                    <button
                      type="button"
                      onClick={async () => {
                        await navigator.clipboard.writeText(snippet);
                        setCopiedId(app.id);
                        setTimeout(() => setCopiedId(null), 1800);
                      }}
                      className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2.5 py-0.5 text-[11px] text-white hover:bg-white/20 cursor-pointer"
                    >
                      {copiedId === app.id ? (
                        <Check className="h-3 w-3 text-emerald-400" />
                      ) : (
                        <Copy className="h-3 w-3" />
                      )}
                      {copiedId === app.id ? "Copied" : "Copy code"}
                    </button>
                  </div>
                  <pre className="overflow-x-auto p-3 font-mono text-[11.5px] text-white/90">
                    {snippet}
                  </pre>
                </div>
                <div className="flex flex-wrap items-center gap-3">
                  <button
                    type="button"
                    disabled={checkingId === app.id}
                    onClick={() => void verifyBadge(app)}
                    className="rounded-full bg-accent px-4 py-1.5 text-[12.5px] font-semibold text-white transition hover:brightness-110 disabled:opacity-50 cursor-pointer"
                  >
                    {checkingId === app.id ? "Checking…" : "Verify badge on my site"}
                  </button>
                  {msg?.text && (
                    <span className={`text-[12.5px] font-medium ${msg.ok ? "text-emerald-500" : "text-rose-400"}`}>
                      {msg.text}
                    </span>
                  )}
                </div>
              </div>
            )}
          </div>
        );
      })}
    </div>
  );
}
