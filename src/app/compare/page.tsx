import type { Metadata } from "next";
import { CompareContent } from "./CompareContent";

export const metadata: Metadata = {
  title: "Compare Mac Apps",
  description: "Compare Mac apps side by side — features, pricing, platforms, and more.",
  alternates: { canonical: "/compare" },
};

export default async function ComparePage({
  searchParams,
}: {
  searchParams: Promise<{ apps?: string }>;
}) {
  const { getHomepageData } = await import("@/lib/catalog");
  const data = await getHomepageData();
  const { apps: appsParam } = await searchParams;
  const initialSlugs = (appsParam ?? "")
    .split(",")
    .map((slug) => slug.trim())
    .filter(Boolean);

  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-10 pb-16 sm:px-6 sm:pt-14 lg:px-8">
      <CompareContent apps={data.apps} initialSlugs={initialSlugs} />
    </main>
  );
}
