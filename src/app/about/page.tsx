import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "About PickMacApps",
  description:
    "PickMacApps is a hand-picked directory of native macOS apps — free, indie, and pay-once utilities curated for Apple Silicon, with no bloat and no paid placements.",
  alternates: { canonical: "/about" },
};

export default function AboutPage() {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-12 pb-20 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="text-[34px] font-bold tracking-[-0.03em] text-ink sm:text-[40px]">
          About PickMacApps
        </h1>
        <p className="mt-4 text-[15.5px] leading-relaxed text-muted">
          PickMacApps is a small, hand-picked directory of native macOS apps.
          Every listing is curated by a human — free, indie, and pay-once
          utilities that run well on Apple Silicon, without bloat, account
          walls, or paid placements disguised as recommendations.
        </p>
        <p className="mt-4 text-[15.5px] leading-relaxed text-muted">
          Developers can list an app for free, claim an existing listing to
          manage it, and verify their listing with a dofollow badge link from
          their own website. Paid Featured Launches exist, but they never
          change whether an app belongs in the directory — editorial
          inclusion and advertising are kept separate.
        </p>
        <p className="mt-4 text-[15.5px] leading-relaxed text-muted">
          New to this? Start with the{" "}
          <Link href="/how-we-pick" className="font-medium text-ink underline underline-offset-2">
            curation criteria
          </Link>
          , browse the{" "}
          <Link href="/apps" className="font-medium text-ink underline underline-offset-2">
            latest apps
          </Link>
          , or{" "}
          <Link href="/submit" className="font-medium text-ink underline underline-offset-2">
            submit your own
          </Link>
          .
        </p>
        <p className="mt-8 text-[13px] text-faint">
          PickMacApps is not affiliated with Apple. Mac, macOS and Mac App
          Store are trademarks of Apple Inc.
        </p>
      </div>
    </main>
  );
}
