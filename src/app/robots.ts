import type { MetadataRoute } from "next";

const SITE_URL = (process.env.NEXT_PUBLIC_SITE_URL || "https://pickmacapps.store").replace(
  /\/+$/,
  "",
);

const DISALLOW = [
  "/api/",
  "/admin/",
  "/sign-in",
  "/login",
  "/dashboard/",
  "/onboarding",
  "/settings",
  "/claim/",
  "/launch",
  "/submit/",
];

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: DISALLOW,
      },
      {
        userAgent: [
          "Googlebot",
          "Bingbot",
          "GPTBot",
          "OAI-SearchBot",
          "ClaudeBot",
          "Claude-SearchBot",
          "PerplexityBot",
          "Applebot",
        ],
        allow: "/",
        disallow: DISALLOW,
      },
    ],
    sitemap: "https://pickmacapps.store/sitemap.xml",
    host: "https://pickmacapps.store",
  };
}
