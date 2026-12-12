import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "How we pick apps",
  description:
    "The editorial criteria PickMacApps uses to list a Mac app: native performance on Apple Silicon, honest pricing, no bloat, and a site that backs up its claims.",
  alternates: { canonical: "/how-we-pick" },
};

const CRITERIA = [
  {
    title: "Native and fast on Apple Silicon",
    body: "The app is built for macOS and runs natively on Apple Silicon. Electron wrappers and web views wearing a native costume rarely make the cut.",
  },
  {
    title: "Honest pricing",
    body: "Free means free, freemium says where the paywall is, and paid apps show a real price. Listings with dark patterns — fake discounts, forced accounts, subscription traps — are rejected.",
  },
  {
    title: "No bloat",
    body: "One app, one job, done well. We skip bloated suites that bundle ten features badly when a focused tool does the single job better.",
  },
  {
    title: "A real product with a real site",
    body: "The developer's website must exist, load, and describe the app accurately — supported macOS versions, system requirements, and the current price. If we can't verify the claims, the app doesn't get listed.",
  },
  {
    title: "Maintained",
    body: "Abandonware sinks to the bottom. Apps that haven't shipped in years, or whose sites are gone, lose their place in the directory.",
  },
  {
    title: "Paid placement never buys inclusion",
    body: "Featured Launches are advertising and are labelled as such. Paying for a launch cannot get an app listed that failed these criteria, and editors' picks are chosen by editors.",
  },
];

export default function HowWePickPage() {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-12 pb-20 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="text-[34px] font-bold tracking-[-0.03em] text-ink sm:text-[40px]">
          How we pick
        </h1>
        <p className="mt-4 text-[15.5px] leading-relaxed text-muted">
          PickMacApps is curated by hand. An app earns its listing by meeting
          these criteria — not by paying for one.
        </p>

        <div className="mt-8 space-y-6">
          {CRITERIA.map((item, index) => (
            <section key={item.title}>
              <h2 className="text-[17px] font-semibold tracking-tight text-ink">
                {index + 1}. {item.title}
              </h2>
              <p className="mt-1.5 text-[15px] leading-relaxed text-muted">
                {item.body}
              </p>
            </section>
          ))}
        </div>

        <section className="mt-10">
          <h2 className="text-[17px] font-semibold tracking-tight text-ink">
            Think your app fits?
          </h2>
          <p className="mt-1.5 text-[15px] leading-relaxed text-muted">
            Listing is free.{" "}
            <Link href="/submit" className="font-medium text-ink underline underline-offset-2">
              Submit your Mac app
            </Link>{" "}
            and it will be reviewed against the criteria above, usually
            within a day.
          </p>
        </section>
      </div>
    </main>
  );
}
