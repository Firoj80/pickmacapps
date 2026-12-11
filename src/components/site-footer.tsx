"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ArrowUpRight, CheckCircle2 } from "lucide-react";
import { ThemeSwitcher } from "@/components/theme-provider";
import { PickMacAppsIcon } from "@/components/brand-logo";
import { AskAiSection } from "@/components/ask-ai";
import { useToast } from "@/components/toast";

export function SiteFooter() {
  const { toast } = useToast();
  const [email, setEmail] = useState("");
  const [status, setStatus] = useState<"idle" | "loading" | "success" | "error">("idle");
  const [message, setMessage] = useState("");

  const handleSubscribe = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    setStatus("loading");
    setMessage("");

    try {
      const res = await fetch("/api/newsletter", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { ok?: boolean; error?: string };
      if (!res.ok || !data.ok) {
        setStatus("error");
        setMessage(data.error || "Please enter a valid email.");
        return;
      }
      setStatus("success");
      setMessage("Subscribed! We'll send you fresh Mac apps weekly.");
      toast.success("Subscribed successfully!");
      setEmail("");
    } catch {
      setStatus("error");
      setMessage("Something went wrong. Please try again.");
    }
  };

  return (
    <footer className="mt-20 border-t border-line bg-surface">
      <div className="mx-auto max-w-[1140px] px-4 py-12 sm:px-6 lg:px-8">
        {/* 1. Ask AI About PickMacApps Row */}
        <AskAiSection variant="footer" />

        {/* 2. Weekly Newsletter Bar */}
        <div className="flex flex-col justify-between gap-5 border-b border-line py-8 md:flex-row md:items-center">
          <div>
            <h3 className="text-[16px] font-bold tracking-tight text-ink">
              New Mac apps, every week
            </h3>
            <p className="mt-1 text-[13px] text-muted">
              Curated native utilities, open-source gems, and indie launches.
            </p>
          </div>

          <div className="w-full max-w-md">
            <form onSubmit={handleSubscribe} className="flex items-center gap-2">
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="you@example.com"
                aria-label="Email address"
                className="w-full rounded-full border border-line bg-canvas px-4 py-2.5 text-[13px] text-ink placeholder:text-muted focus:border-accent focus:outline-none"
              />
              <button
                type="submit"
                disabled={status === "loading"}
                className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-accent px-5 py-2.5 text-[13px] font-semibold text-white transition hover:brightness-110 disabled:opacity-60 cursor-pointer"
              >
                <span>{status === "loading" ? "Saving..." : "Subscribe"}</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </button>
            </form>
            {message && (
              <p
                className={`mt-2 flex items-center gap-1.5 text-[12px] ${
                  status === "success" ? "text-emerald-500" : "text-rose-500"
                }`}
              >
                {status === "success" && <CheckCircle2 className="h-3.5 w-3.5" />}
                <span>{message}</span>
              </p>
            )}
          </div>
        </div>

        {/* 3. Main Footer Columns */}
        <div className="grid grid-cols-2 gap-8 py-12 md:grid-cols-4 lg:grid-cols-12">
          <div className="col-span-2 lg:col-span-4">
            <div className="flex items-center gap-2.5 text-[16px] font-bold tracking-tight text-ink">
              <PickMacAppsIcon className="h-6 w-6 shrink-0" />
              <span>PickMacApps</span>
            </div>
            <p className="mt-3 max-w-[30ch] text-[13px] leading-relaxed text-muted">
              A hand-picked directory of native macOS apps, curated by Firoj Alam.
            </p>
            <div className="mt-4 flex flex-wrap items-center gap-2">
              <a
                href="https://x.com/hiii_firoj"
                target="_blank"
                rel="noopener noreferrer"
                className="rounded-full border border-line bg-surface-2 px-3 py-1 text-[12px] font-medium text-body hover:text-ink"
              >
                X @hiii_firoj
              </a>
            </div>
            <div className="mt-5">
              <ThemeSwitcher />
            </div>
          </div>

          <div className="col-span-1 lg:col-span-2">
            <p className="text-[13px] font-semibold text-ink">Discover</p>
            <ul className="mt-3 space-y-2 text-[13px] text-muted">
              <li><Link href="/#featured" className="hover:text-ink">Featured</Link></li>
              <li><Link href="/apps" className="hover:text-ink">Latest apps</Link></li>
              <li><Link href="/categories" className="hover:text-ink">Categories</Link></li>
              <li><Link href="/alternatives" className="hover:text-ink">Alternatives</Link></li>
              <li><Link href="/blog" className="hover:text-ink">Blog</Link></li>
            </ul>
          </div>

          <div className="col-span-1 lg:col-span-2">
            <p className="text-[13px] font-semibold text-ink">Developers</p>
            <ul className="mt-3 space-y-2 text-[13px] text-muted">
              <li><Link href="/submit" className="hover:text-ink">Submit an app</Link></li>
              <li><a href="https://pickmacapps.store/sponsor" className="hover:text-ink">Sponsor & Featured</a></li>
              <li><a href="https://pickmacapps.store/dashboard" className="hover:text-ink">Maker Dashboard</a></li>
              <li><a href="https://pickmacapps.store/how-we-pick" className="hover:text-ink">How we pick</a></li>
            </ul>
          </div>

          <div className="col-span-1 lg:col-span-2">
            <p className="text-[13px] font-semibold text-ink">Resources</p>
            <ul className="mt-3 space-y-2 text-[13px] text-muted">
              <li><a href="https://pickmacapps.store/llms.txt" className="hover:text-ink">llms.txt</a></li>
              <li><a href="https://pickmacapps.store/llms-full.txt" className="hover:text-ink">llms-full.txt</a></li>
              <li><a href="https://pickmacapps.store/ai.txt" className="hover:text-ink">ai.txt</a></li>
              <li><a href="https://pickmacapps.store/sitemap.xml" className="hover:text-ink">sitemap.xml</a></li>
            </ul>
          </div>

          <div className="col-span-1 lg:col-span-2">
            <p className="text-[13px] font-semibold text-ink">More apps from us</p>
            <ul className="mt-3 space-y-2 text-[13px] text-muted">
              {[
                { name: "Hejour", href: "https://pickmacapps.store/app/hejour" },
                { name: "Heed", href: "https://pickmacapps.store/app/heed" },
                { name: "MacWhisper", href: "https://pickmacapps.store/app/macwhisper" },
                { name: "LocalSend", href: "https://pickmacapps.store/app/localsend" },
                { name: "Shottr", href: "https://pickmacapps.store/app/shottr" },
              ].map((item) => (
                <li key={item.name}>
                  <a
                    href={item.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1 hover:text-ink"
                  >
                    <span>{item.name}</span>
                    <ArrowUpRight className="h-3 w-3 text-faint" />
                  </a>
                </li>
              ))}
            </ul>
          </div>
        </div>

        {/* 4. Legal & Subtle Wordmark */}
        <div className="flex flex-col gap-3 border-t border-line pt-6 text-[12px] text-muted sm:flex-row sm:items-end sm:justify-between">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-1.5">
              <span>© 2026</span>
              <a href="https://pickmacapps.store/privacy" className="hover:text-ink">
                Privacy Policy
              </a>
              <span>·</span>
              <a href="https://pickmacapps.store/terms" className="hover:text-ink">
                Terms of Use
              </a>
              <span>·</span>
              <a href="https://pickmacapps.store/refunds" className="hover:text-ink">
                Refund Policy
              </a>
            </div>
            <p className="text-[11.5px] text-faint">
              PickMacApps is not affiliated with Apple. Mac, macOS and Mac App Store are trademarks of Apple Inc.
            </p>
          </div>
          <p className="shrink-0">
            Built with ❤️ by{" "}
            <a
              href="https://x.com/hiii_firoj"
              target="_blank"
              rel="noopener noreferrer"
              className="font-medium text-ink hover:underline"
            >
              Firoj
            </a>{" "}
            and AI
          </p>
        </div>

        <div aria-hidden="true" className="mt-6 overflow-hidden select-none text-center">
          <span className="block bg-gradient-to-b from-accent/18 via-accent/6 to-transparent bg-clip-text text-[clamp(3.2rem,11vw,8.5rem)] font-extrabold leading-none tracking-[-0.05em] text-transparent">
            PickMacApps
          </span>
        </div>
      </div>
    </footer>
  );
}
