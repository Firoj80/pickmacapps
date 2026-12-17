import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, Code2 } from "lucide-react";
import { getHomepageData } from "@/lib/catalog";
import { sortAppsByDofollowPriority } from "@/lib/catalog-types";
import { DirectoryAppCard } from "@/components/app-cards";
import { AskAiSection } from "@/components/ask-ai";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Open Source Mac Apps",
  description:
    "Browse curated open-source macOS apps with public source code, GitHub repositories, and native Apple Silicon builds on PickMacApps.",
  alternates: { canonical: "/open-source" },
  openGraph: {
    title: "Open Source Mac Apps | PickMacApps",
    description:
      "Browse curated open-source macOS apps with public source code, GitHub repositories, and native Apple Silicon builds.",
    url: "/open-source",
    type: "website",
    images: [{ url: "/api/og?type=open-source", width: 1200, height: 630, alt: "Open Source Mac Apps" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Open Source Mac Apps | PickMacApps",
    description:
      "Browse curated open-source macOS apps with public source code, GitHub repositories, and native Apple Silicon builds.",
    images: ["/api/og?type=open-source"],
  },
};

export const revalidate = 3600;

async function OpenSourceContent() {
  const data = await getHomepageData();
  const openSourceApps = sortAppsByDofollowPriority(
    data.apps.filter((app) => app.isOpenSource),
  );

  return (
    <>
      <JsonLdScript
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Open Source Mac Apps", path: "/open-source" },
        ])}
      />

      <Link
        href="/apps"
        className="inline-flex items-center gap-1.5 text-[13px] font-medium text-muted transition hover:text-ink"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        <span>All Mac apps</span>
      </Link>

      <div className="mt-5 flex items-start gap-4">
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface text-accent">
          <Code2 className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-[32px] font-extrabold tracking-[-0.03em] text-ink sm:text-[40px]">
            Open source Mac apps
          </h1>
          <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-muted">
            macOS apps with public source code and GitHub repositories you can inspect, fork, or build yourself.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-[12.5px] font-medium text-faint">
            <span>
              {openSourceApps.length}{" "}
              {openSourceApps.length === 1 ? "app" : "apps"} listed
            </span>
            <span>·</span>
            <Link href="/offline" className="text-muted underline-offset-4 hover:text-ink hover:underline">
              Browse offline-first apps
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-5">
        <AskAiSection
          variant="inline"
          prompt="Summarize the best open-source Mac apps listed on https://pickmacapps.store/open-source and highlight standout tools by category."
          markdownHref="https://pickmacapps.store/llms-full.txt"
        />
      </div>

      {openSourceApps.length > 0 ? (
        <div className="mt-9 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {openSourceApps.map((app) => (
            <DirectoryAppCard key={app.slug} app={app} />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
          <p className="text-[15px] font-semibold text-ink">
            No open-source apps listed yet.
          </p>
          <Link
            href="/submit"
            className="mt-4 inline-flex rounded-full bg-accent px-4 py-2 text-[13px] font-semibold text-white hover:bg-accent-hover"
          >
            Submit an app
          </Link>
        </div>
      )}
    </>
  );
}

export default function OpenSourcePage() {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-10 pb-16 sm:px-6 sm:pt-14 lg:px-8">
      <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-surface" />}>
        <OpenSourceContent />
      </Suspense>
    </main>
  );
}
