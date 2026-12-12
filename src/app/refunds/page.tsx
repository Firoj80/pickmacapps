import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Refund Policy",
  description:
    "Refund Policy for PickMacApps Featured Launches — 7-day, 30-day, and 90-day plans billed through Dodo Payments.",
  alternates: { canonical: "/refunds" },
};

export default function RefundsPage() {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-12 pb-20 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="text-[34px] font-bold tracking-[-0.03em] text-ink sm:text-[40px]">
          Refund Policy
        </h1>
        <p className="mt-2 text-[13px] text-faint">Last updated: December 2026</p>

        <div className="mt-6 space-y-6 text-[15px] leading-relaxed text-muted">
          <section>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">What this covers</h2>
            <p className="mt-1.5">
              This policy applies only to paid Featured Launch packages bought
              on PickMacApps: the 7-day plan ($9), the 30-day plan ($19), and
              the 90-day plan ($29). Listings themselves are free, and
              third-party app purchases are governed by the app developer’s
              own policies. Payments are processed by Dodo Payments, our
              merchant of record.
            </p>
          </section>

          <section>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">Before your launch starts</h2>
            <p className="mt-1.5">
              Launches can be scheduled up to 90 days ahead. If your launch
              has not started yet, you can cancel it from your dashboard and
              receive a full refund to your original payment method. If the
              scheduled start passes because the launch was never activated
              on our side, that is likewise a full refund.
            </p>
          </section>

          <section>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">Once your launch has started</h2>
            <p className="mt-1.5">
              Because Featured placement is delivered from the moment the
              launch starts — home-page featuring, first position in lists,
              and the gold mark — started launches are generally not refunded.
              If something goes wrong on our side (for example, your app was
              not featured during the paid window), contact us and we will
              either extend the launch by the affected time or refund the
              unused portion.
            </p>
          </section>

          <section>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">How to request a refund</h2>
            <p className="mt-1.5">
              Cancel a not-yet-started launch from your dashboard, or contact
              us via the X handle linked in the footer with your order
              reference. Approved refunds are issued through Dodo Payments to
              the original payment method; timing after that depends on your
              bank or card issuer.
            </p>
          </section>

          <section>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">Chargebacks</h2>
            <p className="mt-1.5">
              Please contact us before initiating a chargeback so we can fix
              the problem directly. A chargeback filed over a launch that was
              delivered as described may result in the launch being removed
              early.
            </p>
          </section>

          <p className="text-[13px] text-faint">
            See also our{" "}
            <Link href="/terms" className="font-medium text-ink underline underline-offset-2">
              Terms of Service
            </Link>
            .
          </p>
        </div>
      </div>
    </main>
  );
}
