import type { Metadata } from "next";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description:
    "How PickMacApps collects, uses, and protects personal data — account details, listing content, newsletter subscriptions, and analytics.",
  alternates: { canonical: "/privacy" },
};

export default function PrivacyPage() {
  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 px-4 pt-12 pb-20 sm:px-6 lg:px-8">
      <div className="max-w-2xl">
        <h1 className="text-[34px] font-bold tracking-[-0.03em] text-ink sm:text-[40px]">
          Privacy Policy
        </h1>
        <p className="mt-2 text-[13px] text-faint">Last updated: December 2026</p>

        <div className="mt-6 space-y-6 text-[15px] leading-relaxed text-muted">
          <section>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">What we collect</h2>
            <p className="mt-1.5">
              Account data: your email address and the profile details you
              provide (username, name, headline, website, avatar). Listing
              data: the app submissions, drafts, claims, and badge checks you
              create. Newsletter data: your email address if you subscribe.
              Technical data: standard server logs and privacy-respecting,
              cookieless analytics about page views.
            </p>
          </section>

          <section>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">How we use it</h2>
            <p className="mt-1.5">
              To operate your account and developer dashboard, review and
              publish app listings, verify badges, send the weekly newsletter
              you subscribed to, and understand which pages are useful so the
              directory improves. We do not sell personal data, and we do not
              run cross-site advertising trackers.
            </p>
          </section>

          <section>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">Payments</h2>
            <p className="mt-1.5">
              Featured Launch payments are processed by Dodo Payments, which
              acts as merchant of record and receives the billing details you
              provide at checkout. We store the order reference, plan, and
              amount — never your full card details.
            </p>
          </section>

          <section>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">Cookies and local storage</h2>
            <p className="mt-1.5">
              We use essential cookies for sign-in sessions and a local-storage
              preference for your display theme. No advertising cookies.
            </p>
          </section>

          <section>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">Third parties</h2>
            <p className="mt-1.5">
              Hosting and infrastructure run on Cloudflare; the database and
              authentication run on Supabase; payments run on Dodo Payments.
              Each processes only the data needed to provide its service.
            </p>
          </section>

          <section>
            <h2 className="text-[17px] font-semibold tracking-tight text-ink">Your choices</h2>
            <p className="mt-1.5">
              You can update your profile at any time from your account
              settings, unsubscribe from the newsletter with every issue, and
              request deletion of your account and data by contacting us via
              the X handle linked in the footer.
            </p>
          </section>
        </div>
      </div>
    </main>
  );
}
