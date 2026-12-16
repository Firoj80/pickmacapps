import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ChevronRight } from "lucide-react";
import { buildAlternativeTargets, getHomepageData } from "@/lib/catalog";
import { AskAiSection } from "@/components/ask-ai";
import { OptimizedImage } from "@/components/optimized-image";

export const metadata: Metadata = {
  title: "Mac app alternatives",
  description:
    "Looking to replace an app you use? Pick it below to see the Mac apps people list as alternatives.",
  alternates: { canonical: "/alternatives" },
  openGraph: {
    title: "Mac app alternatives | PickMacApps",
    description:
      "Looking to replace an app you use? Pick it below to see the Mac apps people list as alternatives.",
    url: "/alternatives",
    images: [{ url: "/api/og?type=alternatives", width: 1200, height: 630, alt: "Mac app alternatives on PickMacApps" }],
  },
  twitter: {
    card: "summary_large_image",
    title: "Mac app alternatives | PickMacApps",
    description:
      "Looking to replace an app you use? Pick it below to see the Mac apps people list as alternatives.",
    images: ["/api/og?type=alternatives"],
  },
};

async function AlternativesContent() {
  const data = await getHomepageData();
  const targets = buildAlternativeTargets(data.apps).filter(
    (item) => item.count > 0,
  );

  return (
    <>
      <h1 className="text-[34px] font-semibold leading-tight tracking-[-0.03em] text-ink sm:text-[42px]">
        Alternatives
      </h1>
      <p className="mt-2 max-w-2xl text-[15px] leading-relaxed text-muted">
        Looking to replace an app you use? Pick it below to see the Mac apps people list as
        alternatives. New pages appear as apps name them.
      </p>

      <div className="mt-4">
        <AskAiSection
          variant="inline"
          prompt="What are the best Mac app alternatives listed on PickMacApps (https://pickmacapps.store/alternatives)?"
          markdownHref="https://pickmacapps.store/alternatives"
        />
      </div>

      <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {targets.map((item) => (
          <Link
            key={item.slug}
            href={`/alternatives/${item.slug}`}
            className="group flex items-center justify-between gap-3 rounded-xl border border-line bg-surface p-3.5 transition hover:border-line-2 hover:bg-surface-2"
          >
            <div className="flex min-w-0 items-center gap-3">
              {item.icon ? (
                <OptimizedImage
                  src={item.icon}
                  alt={item.name}
                  width={40}
                  height={40}
                  className="h-10 w-10 shrink-0 rounded-xl border border-line bg-surface-2 object-cover"
                />
              ) : (
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-line bg-surface-2 text-[15px] font-bold text-ink">
                  {item.name.slice(0, 1).toUpperCase()}
                </span>
              )}
              <div className="min-w-0">
                <p className="truncate text-[14.5px] font-semibold text-ink">
                  {item.name} alternatives
                </p>
                <p className="mt-0.5 truncate text-[12.5px] text-muted">
                  {item.count} {item.count === 1 ? "app" : "apps"} · {item.categoryName}
                </p>
              </div>
            </div>
            <ChevronRight className="h-4 w-4 shrink-0 text-faint transition group-hover:translate-x-0.5 group-hover:text-muted" />
          </Link>
        ))}
      </div>
    </>
  );
}

export default function AlternativesPage() {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-5 pt-10 pb-16 sm:px-6 sm:pt-14 lg:px-8">
      <Suspense fallback={<div className="h-64 animate-pulse rounded-2xl bg-surface" />}>
        <AlternativesContent />
      </Suspense>
    </main>
  );
}
