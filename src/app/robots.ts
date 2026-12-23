import type { MetadataRoute } from "next";

const DISALLOW = [
  "/api/",
  "/meadmin/",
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
        allow: ["/", "/api/og"],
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
        allow: ["/", "/api/og"],
        disallow: DISALLOW,
      },
    ],
    sitemap: "https://pickmacapps.store/sitemap.xml",
    host: "https://pickmacapps.store",
  };
}
