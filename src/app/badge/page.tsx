import type { Metadata } from "next";
import Link from "next/link";
import { BadgeShowcase } from "@/components/badge-showcase";
import { VerifiedRibbonIcon } from "@/components/developer-icons";

export const metadata: Metadata = {
  title: "The PickMacApps badge",
  description:
    "Put it on your app’s website and your app is verified: listed at the top, reviewed first, and gets a check mark and a followed link back.",
  alternates: { canonical: "/badge" },
};

export default function BadgePage() {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-12 pb-20 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <div className="mb-5 inline-flex h-14 w-14 items-center justify-center rounded-2xl border border-[#22C55E]/20 bg-[#22C55E]/15">
          <VerifiedRibbonIcon className="h-7 w-7" />
        </div>
        <h1 className="text-[34px] font-bold tracking-[-0.03em] text-ink sm:text-[40px]">
          The PickMacApps badge
        </h1>
        <p className="mt-2.5 text-[15.5px] leading-relaxed text-muted">
          Put it on your app’s website and your app is verified: it’s listed at the top of the home page and its categories, reviewed first, and gets a check mark and a followed link back to your site.
        </p>
      </div>

      <BadgeShowcase />

      {/* What a verified listing gets */}
      <section className="mt-14 border-t border-line pt-10">
        <h2 className="text-[22px] font-bold tracking-tight text-ink">
          What a verified listing gets
        </h2>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
          {[
            {
              title: "Listed at the top",
              desc: "Verified apps are listed above the others on the home page, in categories, and on alternatives and open-source pages.",
            },
            {
              title: "Reviewed first",
              desc: "Verified listings are reviewed before the others, so they go live sooner.",
            },
            {
              title: "A check mark",
              desc: "On your app’s page and wherever it’s listed: in its category, in search, on the home page.",
            },
            {
              title: "A followed link to your site",
              desc: "Verified listings get a followed link. Other listings use nofollow, while Dodo-verified paid placements use a sponsored link.",
            },
          ].map((card) => (
            <div key={card.title} className="rounded-2xl border border-line bg-surface p-5">
              <h3 className="text-[15.5px] font-semibold text-ink">{card.title}</h3>
              <p className="mt-1.5 text-[13.5px] leading-relaxed text-muted">{card.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="mt-12 border-t border-line pt-10">
        <h2 className="text-[22px] font-bold tracking-tight text-ink">How it works</h2>
        <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-3">
          {[
            {
              step: "1",
              desc: "Copy the code from your listing and put it on your app’s website, on the home page or in the footer.",
            },
            {
              step: "2",
              desc: "Press “Check my site” on your listing. PickMacApps reads the page, finds the link, and marks the listing verified right away.",
            },
            {
              step: "3",
              desc: "Keep it there. PickMacApps checks periodically to keep your verified badge and dofollow backlink active.",
            },
          ].map((s) => (
            <div key={s.step} className="rounded-2xl border border-line bg-surface p-5">
              <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-surface-2 text-[12px] font-bold text-ink">
                {s.step}
              </span>
              <p className="mt-3 text-[13.5px] leading-relaxed text-muted">{s.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Bottom CTAs */}
      <div className="mt-10 flex flex-wrap items-center gap-3">
        <Link
          href="/submit"
          className="rounded-full bg-accent px-5 py-2.5 text-[14px] font-semibold text-white transition hover:bg-accent-hover"
        >
          List your Mac app
        </Link>
        <Link
          href="/dashboard"
          className="rounded-full border border-line bg-surface px-5 py-2.5 text-[14px] font-semibold text-ink transition hover:bg-surface-2"
        >
          Your listings
        </Link>
      </div>
    </main>
  );
}
