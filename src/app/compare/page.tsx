import type { Metadata } from "next";
import type { AppItem } from "@/lib/catalog-types";
import { CompareContent } from "./CompareContent";

export const metadata: Metadata = {
  title: "Compare Mac Apps · PickMacApps",
  description: "Compare Mac apps side by side — features, pricing, platforms, and more.",
};

export default async function ComparePage() {
  const { getHomepageData } = await import("@/lib/catalog");
  const data = await getHomepageData();

  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-10 pb-16 sm:px-6 sm:pt-14 lg:px-8">
      <CompareContent apps={data.apps} />
    </main>
  );
}
