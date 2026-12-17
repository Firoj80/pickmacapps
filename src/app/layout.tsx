import { Suspense } from "react";
import type { Metadata } from "next";
import { Geist, Geist_Mono } from "next/font/google";
import { GlobalHeader } from "@/components/global-header";
import { MinilyticsIntegration } from "@/components/minilytics-integration";
import { SiteFooter } from "@/components/site-footer";
import { getHomepageData } from "@/lib/catalog";
import { ToastProvider } from "@/components/toast";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
});

export const metadata: Metadata = {
  metadataBase: new URL("https://pickmacapps.store"),
  title: {
    default: "Best Hand-Picked Mac Apps (Free & Indie) | PickMacApps",
    template: "%s | PickMacApps",
  },
  description:
    "Discover the best hand-picked Mac apps for macOS. Curated free, indie, and pay-once utilities tested for Apple Silicon—no bloat, no paid placements.",
  openGraph: {
    type: "website",
    siteName: "PickMacApps",
    url: "https://pickmacapps.store",
    title: "Best Hand-Picked Mac Apps (Free & Indie) | PickMacApps",
    description:
      "Discover the best hand-picked Mac apps for macOS. Curated free, indie, and pay-once utilities tested for Apple Silicon—no bloat, no paid placements.",
    images: [
      {
        url: "/og-v3.jpg",
        width: 1200,
        height: 630,
        alt: "PickMacApps - Best Hand-Picked Mac Apps",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Best Hand-Picked Mac Apps (Free & Indie) | PickMacApps",
    description:
      "Discover the best hand-picked Mac apps for macOS. Curated free, indie, and pay-once utilities tested for Apple Silicon—no bloat, no paid placements.",
    images: ["/og-v3.jpg"],
  },
};

const THEME_INIT_SCRIPT = `(function(){try{var m=localStorage.getItem("pma_theme")||"system";var d=window.matchMedia("(prefers-color-scheme: dark)").matches;var r=m==="system"?(d?"dark":"light"):m;document.documentElement.dataset.theme=r;document.documentElement.classList.toggle("dark",r==="dark");}catch(e){}})();`;

async function SiteFooterWithData() {
  const data = await getHomepageData().catch(() => null);
  const featuredApps = (data?.featuredApps ?? []).map((app) => ({
    name: app.name,
    slug: app.slug,
    icon: app.icon,
  }));
  return <SiteFooter featuredApps={featuredApps} />;
}

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      suppressHydrationWarning
      className={`${geistSans.variable} ${geistMono.variable} h-full antialiased`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
        <link rel="manifest" href="/manifest.json" />
      </head>
      <body className="min-h-screen flex flex-col bg-canvas text-ink">
        <MinilyticsIntegration />
        <ToastProvider>
          <div data-site-chrome className="contents">
            <Suspense fallback={<header className="sticky top-0 z-40 h-16 border-b border-line bg-canvas/85 backdrop-blur-xl" />}>
              <GlobalHeader />
            </Suspense>
          </div>
          <div className="flex-1 flex flex-col">{children}</div>
          <div data-site-chrome className="contents">
            <Suspense fallback={<SiteFooter />}>
              <SiteFooterWithData />
            </Suspense>
          </div>
        </ToastProvider>
      </body>
    </html>
  );
}
