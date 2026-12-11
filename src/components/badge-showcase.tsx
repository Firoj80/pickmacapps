"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";
import { OptimizedImage } from "@/components/optimized-image";

export function BadgeShowcase() {
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [copied, setCopied] = useState(false);

  const svgPath =
    theme === "dark"
      ? "/badge/featured-on-pickmacapps-dark.svg"
      : "/badge/featured-on-pickmacapps.svg";
  const html = `<a href="https://pickmacapps.store/apps/your-app?ref=badge" target="_blank" rel="noopener">\n  <img src="https://pickmacapps.store${svgPath}"\n       alt="Your app is featured on PickMacApps"\n       height="54" style="height:54px;width:auto">\n</a>`;

  return (
    <div className="mt-8 space-y-4">
      <div className="flex items-center gap-2">
        {(["light", "dark"] as const).map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTheme(t)}
            className={`rounded-full px-4 py-1.5 text-[13px] font-medium capitalize transition cursor-pointer ${
              theme === t ? "bg-ink text-canvas" : "bg-surface-2 text-body hover:text-ink"
            }`}
          >
            {t} site
          </button>
        ))}
      </div>

      {/* Badge Preview */}
      <div
        className={`flex items-center justify-center rounded-2xl border p-8 transition ${
          theme === "light"
            ? "border-black/10 bg-white"
            : "border-white/10 bg-[#14161c]"
        }`}
      >
        <OptimizedImage
          src={svgPath}
          alt="Your app is featured on PickMacApps"
          width={220}
          height={54}
          className="h-[54px] w-auto"
        />
      </div>

      {/* Code Block */}
      <div className="overflow-hidden rounded-2xl bg-[#111318] text-white">
        <div className="flex items-center justify-between border-b border-white/10 px-4 py-2 text-[11.5px] text-white/60">
          <span>HTML</span>
          <button
            type="button"
            onClick={async () => {
              await navigator.clipboard.writeText(html);
              setCopied(true);
              setTimeout(() => setCopied(false), 1800);
            }}
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-1 text-[11.5px] font-medium text-white transition hover:bg-white/20 cursor-pointer"
          >
            {copied ? <Check className="h-3.5 w-3.5 text-emerald-400" /> : <Copy className="h-3.5 w-3.5" />}
            {copied ? "Copied" : "Copy code"}
          </button>
        </div>
        <pre className="overflow-x-auto p-4 font-mono text-[12px] leading-relaxed text-white/90">
          {html}
        </pre>
      </div>

      <p className="text-[13px] text-muted">
        This code links to a placeholder page. The code for your own app, linking to its page, is on your listing: open it from your{" "}
        <a href="/dashboard" className="font-medium text-accent hover:underline">
          dashboard
        </a>
        .
      </p>
    </div>
  );
}
