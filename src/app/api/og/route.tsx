import { ImageResponse } from "next/og";
import { NextResponse } from "next/server";
import {
  buildAlternativeTargets,
  getHomepageData,
  mapCatalogPosts,
} from "@/lib/catalog";
import { CATEGORY_MAP } from "@/lib/categories-data";
import { pricingText } from "@/lib/catalog-types";
import { getPublicMakerByUsername } from "@/lib/maker-profiles";

const WIDTH = 1200;
const HEIGHT = 630;

function resolveAbsoluteUrl(raw: string | null | undefined, origin: string): string | null {
  const val = (raw ?? "").trim();
  if (!val) return null;
  if (/\.svg($|\?)/i.test(val)) return null;
  if (val.startsWith("/")) return `${origin}${val}`;
  if (/^https?:\/\//i.test(val)) return val;
  return null;
}

async function fetchPngOrJpegDataUrl(url: string): Promise<string | null> {
  try {
    const res = await fetch(url, {
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type") || "";
    if (!/^image\/(png|jpe?g|gif)/i.test(contentType)) return null;
    const buf = await res.arrayBuffer();
    if (buf.byteLength === 0 || buf.byteLength > 2_000_000) return null;
    const b64 = Buffer.from(buf).toString("base64");
    const mime = contentType.split(";")[0].trim();
    return `data:${mime};base64,${b64}`;
  } catch {
    return null;
  }
}

async function fetchSafeDataUrl(
  raw: string | null | undefined,
  origin: string,
): Promise<string | null> {
  const url = resolveAbsoluteUrl(raw, origin);
  if (!url) return null;

  // satori / ImageResponse only decodes PNG, JPEG, and GIF (not WebP).
  // If the image is .webp on a public HTTPS URL, transcode to PNG via wsrv.nl.
  if (/\.webp($|\?)/i.test(url) && /^https:\/\//i.test(url)) {
    const pngUrl = `https://wsrv.nl/?url=${encodeURIComponent(url)}&output=png&w=192&h=192&fit=cover`;
    const converted = await fetchPngOrJpegDataUrl(pngUrl);
    if (converted) return converted;
  }

  const direct = await fetchPngOrJpegDataUrl(url);
  if (direct) return direct;

  if (/^https:\/\//i.test(url)) {
    const pngUrl = `https://wsrv.nl/?url=${encodeURIComponent(url)}&output=png&w=192&h=192&fit=cover`;
    return fetchPngOrJpegDataUrl(pngUrl);
  }
  return null;
}

function PickMacAppsMark() {
  return (
    <div
      style={{
        display: "flex",
        alignItems: "center",
        gap: "14px",
      }}
    >
      <svg
        width="44"
        height="44"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect
          x="0.75"
          y="0.75"
          width="30.5"
          height="30.5"
          rx="8.5"
          fill="#15161b"
          stroke="rgba(255,255,255,0.22)"
          strokeWidth="1.2"
        />
        <path
          d="M 9.5 12.5 Q 12.5 8 15 12.5"
          stroke="#FFFFFF"
          strokeWidth="1.85"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 17 12.5 Q 19.5 8 22.5 12.5"
          stroke="#FFFFFF"
          strokeWidth="1.85"
          strokeLinecap="round"
          fill="none"
        />
        <path
          d="M 9.5 17 Q 16 24 22.5 17"
          stroke="#FFFFFF"
          strokeWidth="2"
          strokeLinecap="round"
          fill="none"
        />
      </svg>
      <span
        style={{
          fontSize: "26px",
          fontWeight: 700,
          color: "#ffffff",
          letterSpacing: "-0.02em",
        }}
      >
        PickMacApps
      </span>
    </div>
  );
}

function renderSectionOg({
  badge,
  badgeColor,
  title,
  subtitle,
  statLabel,
  accentGradient,
  chips = [],
}: {
  badge: string;
  badgeColor: string;
  title: string;
  subtitle: string;
  statLabel: string;
  accentGradient: string;
  chips?: string[];
}) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          background: "#09090b",
          padding: "56px 64px",
          color: "#ffffff",
          position: "relative",
        }}
      >
        {/* Subtle top-right glow */}
        <div
          style={{
            position: "absolute",
            top: "-120px",
            right: "-80px",
            width: "520px",
            height: "520px",
            borderRadius: "9999px",
            background: accentGradient,
            opacity: 0.25,
          }}
        />

        {/* Top Bar */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
          }}
        >
          <PickMacAppsMark />
          <div
            style={{
              display: "flex",
              alignItems: "center",
              borderRadius: "9999px",
              border: "1px solid rgba(255,255,255,0.14)",
              background: "rgba(255,255,255,0.06)",
              padding: "10px 20px",
              fontSize: "18px",
              fontWeight: 600,
              color: "#d4d4d8",
            }}
          >
            {statLabel}
          </div>
        </div>

        {/* Center Content */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            gap: "20px",
            maxWidth: "960px",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              alignSelf: "flex-start",
              borderRadius: "9999px",
              background: badgeColor,
              padding: "8px 18px",
              fontSize: "18px",
              fontWeight: 700,
              color: "#ffffff",
            }}
          >
            {badge}
          </div>

          <div
            style={{
              display: "flex",
              fontSize: title.length > 34 ? "54px" : "64px",
              fontWeight: 800,
              lineHeight: 1.1,
              letterSpacing: "-0.03em",
              color: "#ffffff",
            }}
          >
            {title}
          </div>

          <div
            style={{
              display: "flex",
              fontSize: "26px",
              lineHeight: 1.4,
              color: "#a1a1aa",
              maxWidth: "880px",
            }}
          >
            {subtitle}
          </div>
        </div>

        {/* Bottom Chips / URL */}
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            width: "100%",
            borderTop: "1px solid rgba(255,255,255,0.1)",
            paddingTop: "24px",
          }}
        >
          <div style={{ display: "flex", alignItems: "center", gap: "12px" }}>
            {chips.slice(0, 4).map((chip) => (
              <div
                key={chip}
                style={{
                  display: "flex",
                  borderRadius: "9999px",
                  border: "1px solid rgba(255,255,255,0.12)",
                  background: "rgba(255,255,255,0.05)",
                  padding: "8px 16px",
                  fontSize: "17px",
                  fontWeight: 600,
                  color: "#e4e4e7",
                }}
              >
                {chip}
              </div>
            ))}
          </div>
          <span
            style={{
              fontSize: "20px",
              fontWeight: 600,
              color: "#71717a",
            }}
          >
            pickmacapps.store
          </span>
        </div>
      </div>
    ),
    {
      width: WIDTH,
      height: HEIGHT,
      headers: {
        "Cache-Control": "public, max-age=300, s-maxage=86400",
      },
    },
  );
}

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const type = (searchParams.get("type") || "apps").toLowerCase();
  const slug = (searchParams.get("slug") || "").trim();
  const username = (searchParams.get("username") || "").trim();

  if (type === "maker" && username) {
    const maker = await getPublicMakerByUsername(username);
    if (!maker) {
      return NextResponse.json({ error: "Maker not found" }, { status: 404 });
    }

    const { profile, apps } = maker;
    const topApps = apps.slice(0, 3);
    const [avatarDataUrl, ...appIcons] = await Promise.all([
      fetchSafeDataUrl(profile.avatarUrl, origin),
      ...topApps.map((app) => fetchSafeDataUrl(app.icon, origin)),
    ]);

    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            background: "#09090b",
            padding: "44px 52px",
            color: "#ffffff",
          }}
        >
          {/* Top bar */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            <PickMacAppsMark />
            <span
              style={{
                fontSize: "18px",
                fontWeight: 600,
                color: "#71717a",
              }}
            >
              pickmacapps.store/u/{profile.username}
            </span>
          </div>

          {/* Maker Profile Card (matching screenshot) */}
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              borderRadius: "28px",
              border: "1px solid rgba(255,255,255,0.12)",
              background: "#131316",
              padding: "28px 32px",
            }}
          >
            <div style={{ display: "flex", alignItems: "center", gap: "24px" }}>
              {avatarDataUrl ? (
                <img
                  src={avatarDataUrl}
                  alt={profile.name}
                  width={96}
                  height={96}
                  style={{
                    width: "96px",
                    height: "96px",
                    borderRadius: "22px",
                    objectFit: "cover",
                    border: "1px solid rgba(255,255,255,0.15)",
                  }}
                />
              ) : (
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                    width: "96px",
                    height: "96px",
                    borderRadius: "22px",
                    background: "rgba(41, 151, 255, 0.16)",
                    color: "#2997ff",
                    fontSize: "40px",
                    fontWeight: 800,
                  }}
                >
                  {(profile.name.trim()[0] || "@").toUpperCase()}
                </div>
              )}

              <div style={{ display: "flex", flexDirection: "column", gap: "6px" }}>
                <div
                  style={{
                    display: "flex",
                    fontSize: "38px",
                    fontWeight: 800,
                    letterSpacing: "-0.02em",
                    color: "#ffffff",
                  }}
                >
                  {profile.name}
                </div>
                <div
                  style={{
                    display: "flex",
                    fontSize: "20px",
                    fontWeight: 500,
                    color: "#a1a1aa",
                  }}
                >
                  @{profile.username}
                </div>
                {profile.headline && (
                  <div
                    style={{
                      display: "flex",
                      fontSize: "20px",
                      color: "#d4d4d8",
                      marginTop: "4px",
                      maxWidth: "660px",
                    }}
                  >
                    {profile.headline.slice(0, 90)}
                  </div>
                )}
              </div>
            </div>

            <div
              style={{
                display: "flex",
                alignItems: "center",
                borderRadius: "9999px",
                border: "1px solid rgba(255,255,255,0.14)",
                background: "#1c1c21",
                padding: "12px 22px",
                fontSize: "19px",
                fontWeight: 700,
                color: "#ffffff",
              }}
            >
              {apps.length} {apps.length === 1 ? "app listed" : "apps listed"}
            </div>
          </div>

          {/* Mac apps by Maker */}
          <div style={{ display: "flex", flexDirection: "column", gap: "14px" }}>
            <div
              style={{
                display: "flex",
                fontSize: "22px",
                fontWeight: 700,
                color: "#e4e4e7",
              }}
            >
              Mac apps by {profile.name}
            </div>

            <div style={{ display: "flex", gap: "16px", width: "100%" }}>
              {topApps.map((app, idx) => (
                <div
                  key={app.slug}
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    justifyContent: "space-between",
                    flex: 1,
                    borderRadius: "20px",
                    border: "1px solid rgba(255,255,255,0.1)",
                    background: "#131316",
                    padding: "18px 20px",
                    minHeight: "142px",
                  }}
                >
                  <div style={{ display: "flex", alignItems: "center", gap: "14px" }}>
                    {appIcons[idx] ? (
                      <img
                        src={appIcons[idx]!}
                        alt={app.name}
                        width={46}
                        height={46}
                        style={{
                          width: "46px",
                          height: "46px",
                          borderRadius: "12px",
                          objectFit: "cover",
                        }}
                      />
                    ) : (
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          width: "46px",
                          height: "46px",
                          borderRadius: "12px",
                          background: "#27272a",
                          color: "#ffffff",
                          fontSize: "20px",
                          fontWeight: 700,
                        }}
                      >
                        {(app.name[0] || "A").toUpperCase()}
                      </div>
                    )}
                    <div style={{ display: "flex", flexDirection: "column", gap: "2px" }}>
                      <span
                        style={{
                          fontSize: "20px",
                          fontWeight: 700,
                          color: "#ffffff",
                        }}
                      >
                        {app.name.slice(0, 22)}
                      </span>
                      <span
                        style={{
                          fontSize: "15px",
                          color: "#a1a1aa",
                        }}
                      >
                        {app.categoryName} · {pricingText(app)}
                      </span>
                    </div>
                  </div>

                  <div
                    style={{
                      display: "flex",
                      fontSize: "15px",
                      lineHeight: 1.35,
                      color: "#a1a1aa",
                      marginTop: "10px",
                    }}
                  >
                    {(app.tagline || "").slice(0, 68)}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      ),
      {
        width: WIDTH,
        height: HEIGHT,
        headers: {
          "Cache-Control": "public, max-age=300, s-maxage=3600",
        },
      },
    );
  }

  const data = await getHomepageData();

  if (type === "categories") {
    const cat = slug ? CATEGORY_MAP.get(slug) : undefined;
    if (cat) {
      const catCount = data.categories.find((c) => c.slug === cat.slug)?.count ?? 0;
      return renderSectionOg({
        badge: "Category",
        badgeColor: "#2997ff",
        title: `${cat.name} Mac Apps`,
        subtitle: cat.description,
        statLabel: `${catCount} ${catCount === 1 ? "app" : "apps"} listed`,
        accentGradient: "radial-gradient(circle, #2997ff, transparent 70%)",
        chips: ["macOS", "Apple Silicon", "Curated"],
      });
    }
    const populated = data.categories.filter((c) => c.count > 0);
    const topCats = populated.slice(0, 8);
    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            background: "#09090b",
            padding: "48px 56px",
            color: "#ffffff",
          }}
        >
          <div
            style={{
              display: "flex",
              alignItems: "center",
              justifyContent: "space-between",
              width: "100%",
            }}
          >
            <PickMacAppsMark />
            <div
              style={{
                display: "flex",
                borderRadius: "9999px",
                border: "1px solid rgba(255,255,255,0.16)",
                background: "rgba(255,255,255,0.06)",
                padding: "10px 20px",
                fontSize: "19px",
                fontWeight: 600,
                color: "#e4e4e7",
              }}
            >
              {populated.length} categories · {data.apps.length} apps
            </div>
          </div>

          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <div
              style={{
                display: "flex",
                fontSize: "48px",
                fontWeight: 800,
                letterSpacing: "-0.03em",
                color: "#ffffff",
              }}
            >
              Browse Mac Apps by Category
            </div>
            <div
              style={{
                display: "flex",
                fontSize: "22px",
                color: "#a1a1aa",
              }}
            >
              Curated native macOS utilities organized across every workflow.
            </div>
          </div>

          <div
            style={{
              display: "flex",
              flexWrap: "wrap",
              gap: "14px",
              width: "100%",
            }}
          >
            {topCats.map((cat) => (
              <div
                key={cat.slug}
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  width: "260px",
                  borderRadius: "16px",
                  border: "1px solid rgba(255,255,255,0.12)",
                  background: "#131316",
                  padding: "16px 20px",
                }}
              >
                <span
                  style={{
                    fontSize: "19px",
                    fontWeight: 700,
                    color: "#ffffff",
                  }}
                >
                  {cat.name.slice(0, 18)}
                </span>
                <span
                  style={{
                    fontSize: "17px",
                    fontWeight: 600,
                    color: "#2997ff",
                  }}
                >
                  {cat.count}
                </span>
              </div>
            ))}
          </div>
        </div>
      ),
      {
        width: WIDTH,
        height: HEIGHT,
        headers: {
          "Cache-Control": "public, max-age=300, s-maxage=3600",
        },
      },
    );
  }

  if (type === "alternatives") {
    const targets = buildAlternativeTargets(data.apps);
    const target = slug ? targets.find((t) => t.slug === slug) : undefined;
    if (target) {
      return renderSectionOg({
        badge: "Mac Alternatives",
        badgeColor: "#8b5cf6",
        title: `Best ${target.name} Alternatives for Mac`,
        subtitle: `Compare ${target.count} native macOS alternatives to ${target.name}, curated on PickMacApps.`,
        statLabel: `${target.count} ${target.count === 1 ? "alternative" : "alternatives"}`,
        accentGradient: "radial-gradient(circle, #8b5cf6, transparent 70%)",
        chips: ["Native macOS", "One-time & Free", "Apple Silicon"],
      });
    }
    return renderSectionOg({
      badge: "Alternatives",
      badgeColor: "#8b5cf6",
      title: "Find Better Mac App Alternatives",
      subtitle:
        "Looking to replace a bloated or subscription-heavy app? Explore native macOS alternatives.",
      statLabel: `${targets.filter((t) => t.count > 0).length} app comparisons`,
      accentGradient: "radial-gradient(circle, #8b5cf6, transparent 70%)",
      chips: ["Raycast", "Notion", "1Password", "CleanMyMac"],
    });
  }

  if (type === "deals") {
    return renderSectionOg({
      badge: "Member Deals",
      badgeColor: "#10b981",
      title: "Exclusive Mac App Deals & Coupons",
      subtitle:
        "Member-only discounts and launch offers directly from indie Mac app makers.",
      statLabel: `${data.totalDealsCount} active deals`,
      accentGradient: "radial-gradient(circle, #10b981, transparent 70%)",
      chips: ["Up to 50% off", "Verified codes", "Members only"],
    });
  }

  if (type === "blog") {
    const posts = mapCatalogPosts();
    const post = slug ? posts.find((p) => p.slug === slug) : undefined;
    if (post) {
      return renderSectionOg({
        badge: post.tags[0] || "Blog",
        badgeColor: "#f59e0b",
        title: post.title.replace(/\s*\|\s*PickMacApps$/i, ""),
        subtitle: post.excerpt,
        statLabel: `${post.minutes} min read`,
        accentGradient: "radial-gradient(circle, #f59e0b, transparent 70%)",
        chips: post.tags.slice(0, 3),
      });
    }
    return renderSectionOg({
      badge: "Blog",
      badgeColor: "#f59e0b",
      title: "The PickMacApps Blog",
      subtitle:
        "Honest Mac app roundups, indie maker guides, and macOS workflow tips.",
      statLabel: `${posts.length} articles`,
      accentGradient: "radial-gradient(circle, #f59e0b, transparent 70%)",
      chips: ["Reviews", "Guides", "Indie Makers"],
    });
  }

  if (type === "pricing") {
    return renderSectionOg({
      badge: "Pricing & Featured",
      badgeColor: "#f59e0b",
      title: "Feature Your Mac App on PickMacApps",
      subtitle:
        "Free community listing, or get top placement with the Gold mark across categories and alternatives.",
      statLabel: "From $7/week · Instant approval",
      accentGradient: "radial-gradient(circle, #f59e0b, transparent 70%)",
      chips: ["Gold Mark", "Top Placement", "DoFollow Link"],
    });
  }

  if (type === "open-source") {
    const count = data.apps.filter((a) => a.isOpenSource).length;
    return renderSectionOg({
      badge: "Open Source",
      badgeColor: "#10b981",
      title: "Open-Source Mac Apps",
      subtitle:
        "Curated macOS apps with public source code and GitHub repositories.",
      statLabel: `${count} open-source apps`,
      accentGradient: "radial-gradient(circle, #10b981, transparent 70%)",
      chips: ["GitHub", "Inspectable", "Community"],
    });
  }

  if (type === "offline") {
    const count = data.apps.filter((a) => a.isOffline).length;
    return renderSectionOg({
      badge: "Offline-First",
      badgeColor: "#10b981",
      title: "Offline-First Mac Apps",
      subtitle:
        "Native macOS tools that run locally on your Mac without an internet connection.",
      statLabel: `${count} offline apps`,
      accentGradient: "radial-gradient(circle, #10b981, transparent 70%)",
      chips: ["Local-first", "Private", "No cloud lock-in"],
    });
  }

  // Default: type=apps
  return renderSectionOg({
    badge: "Directory",
    badgeColor: "#2997ff",
    title: "Hand-Picked Mac Apps",
    subtitle:
      "Every curated macOS app on PickMacApps — native, fast, and tested for Apple Silicon.",
    statLabel: `${data.apps.length} Mac apps listed`,
    accentGradient: "radial-gradient(circle, #2997ff, transparent 70%)",
    chips: ["Free & Indie", "One-time purchase", "Apple Silicon"],
  });
}
