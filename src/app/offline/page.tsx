import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, WifiOff } from "lucide-react";
import { getHomepageData } from "@/lib/catalog";
import { sortAppsByDofollowPriority } from "@/lib/catalog-types";
import { DirectoryAppCard } from "@/components/app-cards";
import { AskAiSection } from "@/components/ask-ai";
import { breadcrumbJsonLd, JsonLdScript } from "@/lib/seo";

export const metadata: Metadata = {
  title: "Offline-First Mac Apps",
  description:
    "Discover macOS apps that work 100% offline without an internet connection or cloud lock-in, curated on PickMacApps.",
  alternates: { canonical: "/offline" },
  openGraph: {
    title: "Offline-First Mac Apps | PickMacApps",
    description:
      "Discover macOS apps that work 100% offline without an internet connection or cloud lock-in.",
    url: "/offline",
    type: "website",
    images: [{ url: "/api/og?type=offline", width: 1200, height: 630, alt: "Offline-First Mac Apps" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Offline-First Mac Apps | PickMacApps",
    description:
      "Discover macOS apps that work 100% offline without an internet connection or cloud lock-in.",
    images: ["/api/og?type=offline"],
  },
};

export const revalidate = 3600;

async function OfflineAppsContent() {
  const data = await getHomepageData();
  const offlineApps = sortAppsByDofollowPriority(
    data.apps.filter((app) => app.isOffline),
  );

  return (
    <>
      <JsonLdScript
        data={breadcrumbJsonLd([
          { name: "Home", path: "/" },
          { name: "Offline-First Mac Apps", path: "/offline" },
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
        <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl border border-line bg-surface text-emerald-500">
          <WifiOff className="h-6 w-6" />
        </span>
        <div>
          <h1 className="text-[32px] font-extrabold tracking-[-0.03em] text-ink sm:text-[40px]">
            Offline-first Mac apps
          </h1>
          <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-muted">
            Native macOS tools that run locally on your Mac and work without an internet connection.
          </p>
          <div className="mt-2 flex flex-wrap items-center gap-3 text-[12.5px] font-medium text-faint">
            <span>
              {offlineApps.length}{" "}
              {offlineApps.length === 1 ? "app" : "apps"} listed
            </span>
            <span>·</span>
            <Link href="/open-source" className="text-muted underline-offset-4 hover:text-ink hover:underline">
              Browse open-source apps
            </Link>
          </div>
        </div>
      </div>

      <div className="mt-5">
        <AskAiSection
          variant="inline"
          prompt="Summarize the best offline-first Mac apps listed on https://pickmacapps.store/offline that work without an internet connection."
          markdownHref="https://pickmacapps.store/llms-full.txt"
        />
      </div>

      {offlineApps.length > 0 ? (
        <div className="mt-9 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {offlineApps.map((app) => (
            <DirectoryAppCard key={app.slug} app={app} />
          ))}
        </div>
      ) : (
        <div className="mt-10 rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
          <p className="text-[15px] font-semibold text-ink">
            No offline apps listed yet.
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

export default function OfflineAppsPage() {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-10 pb-16 sm:px-6 sm:pt-14 lg:px-8">
      <Suspense fallback={<div className="h-72 animate-pulse rounded-2xl bg-surface" />}>
        <OfflineAppsContent />
      </Suspense>
    </main>
  );
}
