import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Terms of Service",
  description:
    "Terms of Service for PickMacApps — directory listings, developer accounts, claims, badges, and Featured Launches.",
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-12 pb-20 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="text-[34px] font-bold tracking-[-0.03em] text-ink sm:text-[40px]">
          Terms of Service
        </h1>
        <p className="mt-2 text-[13px] text-faint">Last updated: December 2026</p>

        <div className="mt-6 space-y-6 text-[15px] leading-relaxed text-muted">
          <section>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">The service</h2>
            <p className="mt-1.5">
              PickMacApps is a curated directory of macOS applications.
              Browsing listings is open to everyone; submitting and managing
              listings requires an account. Listing is free, and every
              submission is reviewed at our discretion against our{" "}
              <Link href="/how-we-pick" className="font-medium text-ink underline underline-offset-2">
                curation criteria
              </Link>
              .
            </p>
          </section>

          <section>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">Your listings</h2>
            <p className="mt-1.5">
              You are responsible for the accuracy of app names, descriptions,
              prices, links, and media in listings you submit or claim. By
              submitting, you grant PickMacApps a licence to display that
              content in the directory. Misleading pricing, impersonation of
              another developer’s app, and broken or deceptive links can be
              removed without notice.
            </p>
          </section>

          <section>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">Claims and ownership</h2>
            <p className="mt-1.5">
              Claiming an existing listing requires proof of control (such as
              the verification badge on your app’s website). Approved claims
              transfer management of the listing to your account. Fraudulent
              claims are revoked and the associated account may be closed.
            </p>
          </section>

          <section>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">The badge</h2>
            <p className="mt-1.5">
              The PickMacApps badge is provided to link from your app’s
              website. Verification is re-checked automatically; removing the
              badge link, cloaking it with nofollow or equivalent attributes,
              or serving it deceptively will revoke verified status and its
              ranking benefits.
            </p>
          </section>

          <section>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">Featured Launches</h2>
            <p className="mt-1.5">
              Paid Featured Launches are advertising placements sold through
              Dodo Payments under the plans and prices shown on the{" "}
              <Link href="/pricing" className="font-medium text-ink underline underline-offset-2">
                pricing page
              </Link>
              . A launch does not guarantee inclusion in the directory, sales,
              or any particular result. Refunds are governed by our{" "}
              <Link href="/refunds" className="font-medium text-ink underline underline-offset-2">
                Refund Policy
              </Link>
              .
            </p>
          </section>

          <section>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">No warranty</h2>
            <p className="mt-1.5">
              The directory is provided as-is. Listings describe third-party
              products we do not control; always confirm prices, system
              requirements, and licensing on the developer’s own site before
              buying. PickMacApps is not affiliated with Apple Inc.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
