import type { MetadataRoute } from "next";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://pickmacapps.store").replace(
  /\/+$/,
  "",
);

export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: ["/", "/apps", "/categories", "/alternatives", "/blog", "/pricing", "/badge", "/submit", "/compare"],
      disallow: ["/admin", "/dashboard", "/login", "/onboarding", "/api/"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}