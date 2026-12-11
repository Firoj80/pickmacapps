import fs from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");
const CATALOG_PATH = path.join(ROOT, "src", "data", "catalog.json");
const IMPORTED_DIR = path.join(ROOT, "public", "imported");

const CATEGORY_SLUGS = [
  "ai-chat-assistants",
  "ai-agents",
  "coding-agents",
  "local-ai-llms",
  "dictation",
  "transcription",
  "meeting-notes",
  "text-to-speech",
  "image-video-generation",
  "menu-bar-notch",
  "window-management",
  "clipboard",
  "launchers-search",
  "screenshots",
  "screen-recording",
  "system-monitoring",
  "cleanup-storage",
  "file-management",
  "backup-sync",
  "keyboard-mouse",
  "customization",
  "productivity",
  "notes-knowledge",
  "tasks-calendar",
  "focus-breaks",
  "messaging-social",
  "browsers",
  "network-vpn",
  "security-privacy",
  "developer-tools",
  "design-graphics",
  "photography",
  "video-editing",
  "music-audio",
  "writing",
  "books-reference",
  "news-rss",
  "education",
  "business",
  "finance",
  "health-fitness",
  "lifestyle",
  "travel",
  "weather",
  "sports",
  "entertainment",
  "games",
  "kids-family",
  "email",
];

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

async function fetchText(url, retries = 2) {
  for (let i = 0; i <= retries; i++) {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": "PickMacApps-Importer/1.0" },
        signal: AbortSignal.timeout(15000),
      });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.text();
    } catch (err) {
      if (i === retries) throw err;
      await sleep(300 * (i + 1));
    }
  }
  return "";
}

async function downloadFile(url, destPath) {
  try {
    await fs.access(destPath);
    return true; // already downloaded
  } catch {
    // continue
  }
  for (let i = 0; i < 2; i++) {
    try {
      const res = await fetch(url, {
        headers: { "user-agent": "PickMacApps-Importer/1.0" },
        signal: AbortSignal.timeout(20000),
      });
      if (!res.ok) return false;
      const buf = Buffer.from(await res.arrayBuffer());
      if (buf.length < 100) return false;
      await fs.mkdir(path.dirname(destPath), { recursive: true });
      await fs.writeFile(destPath, buf);
      return true;
    } catch {
      await sleep(250);
    }
  }
  return false;
}

function parseCategoryMd(md) {
  const candidates = [];
  const lineRe = /^- \[([^\]]+)\]\(https:\/\/macbase\.app\/apps\/([^)]+)\):\s*(.+)$/gm;
  let match;
  while ((match = lineRe.exec(md)) !== null) {
    const [, name, slug, rest] = match;
    if (candidates.some((c) => c.slug === slug)) continue;
    const lower = rest.toLowerCase();
    const isOffline = lower.includes("works offline");
    const isSubscription = /\/mo\b|\/yr\b|\/month|\/year|subscription/i.test(lower);
    const isFree = /\(\s*free\b|\bfree,\s*with paid/i.test(lower);
    const isOneTime = !isSubscription && (/^\$\d|\(\$\d/.test(rest) || /\$\d/.test(lower) || isFree);
    const isOpenSource = lower.includes("open source");
    const isVerified = lower.includes("verified");

    let score = 0;
    if (isOffline) score += 4;
    if (isOneTime || isFree) score += 4;
    if (!isSubscription) score += 2;
    if (isOpenSource) score += 1;
    if (isVerified) score += 1;

    const dealMatch = rest.match(/((?:Flat\s+\$\d+|\d+%\s*off|\$\d+(?:\.\d+)?\s*first year)[^,)]*)/i);

    candidates.push({
      name: name.trim(),
      slug: slug.trim(),
      score,
      isOffline,
      isOneTime,
      dealBadge: dealMatch ? dealMatch[1].replace(/\s+for MacBase members/i, "").trim() : undefined,
    });
  }
  return candidates.sort((a, b) => b.score - a.score);
}

function parsePricing(priceStr) {
  const clean = (priceStr || "Free").trim();
  const lower = clean.toLowerCase();
  let pricing = "paid";
  if (lower === "free" || lower.startsWith("free ") || lower === "free, open source") {
    pricing = "free";
  } else if (lower.includes("free")) {
    pricing = "freemium";
  }
  return { pricing, priceLabel: clean };
}

function parseAppMd(md, fallbackSlug) {
  const titleMatch = md.match(/^#\s+(.+?)(?:\s+for Mac)?\s*$/m);
  const name = titleMatch ? titleMatch[1].trim() : fallbackSlug;

  const taglineMatch = md.match(/^>\s+(.+)$/m);
  const tagline = taglineMatch ? taglineMatch[1].trim() : "";

  const bullet = (label) => {
    const re = new RegExp(`^-\\s+${label}:\\s*(.+)$`, "mi");
    const m = md.match(re);
    return m ? m[1].trim() : "";
  };

  const rawPrice = bullet("Price");
  const { pricing, priceLabel } = parsePricing(rawPrice);
  const macosVersion = bullet("Requires") || "macOS 14 or later";
  const appleSiliconRaw = bullet("Apple silicon");
  const appleSilicon = !/intel only/i.test(appleSiliconRaw);
  const isOffline = /yes/i.test(bullet("Works offline"));

  const osRaw = bullet("Open source");
  const isOpenSource = /^yes/i.test(osRaw);
  const ghUrlMatch = osRaw.match(/https:\/\/github\.com\/[^\s,)]+/i);
  const ghStarsMatch = osRaw.match(/([\d,]+)\s+GitHub stars/i);
  const githubUrl = ghUrlMatch ? ghUrlMatch[0] : undefined;
  const githubStars = ghStarsMatch ? Number(ghStarsMatch[1].replace(/,/g, "")) : undefined;

  const developerName = bullet("Developer") || undefined;

  const catsRaw = bullet("Categories");
  const categorySlugs = [...catsRaw.matchAll(/https:\/\/macbase\.app\/categories\/([a-z0-9-]+)/gi)].map(
    (m) => m[1],
  );
  const categoryNames = [...catsRaw.matchAll(/\[([^\]]+)\]\(https:\/\/macbase\.app\/categories\/[a-z0-9-]+\)/gi)].map(
    (m) => m[1],
  );

  const aboutMatch = md.match(/## About\s*\n+([\s\S]*?)(?=\n##\s|$)/i);
  const description = aboutMatch ? aboutMatch[1].trim() : tagline;

  const altMatch = md.match(/## An alternative to\s*\n+([\s\S]*?)(?=\n##\s|$)/i);
  const alternatives = [];
  if (altMatch) {
    for (const m of altMatch[1].matchAll(/^- \[([^\]]+)\]/gm)) {
      alternatives.push(m[1].trim());
    }
  }

  const websiteMatch = md.match(/^- Website:\s*(https?:\/\/\S+)/mi);
  const sourceMatch = md.match(/^- Source:\s*(https?:\/\/\S+)/mi);
  const website = websiteMatch ? websiteMatch[1].trim() : `https://pickmacapps.store/apps/${fallbackSlug}`;

  return {
    name,
    tagline,
    description,
    pricing,
    priceLabel,
    macosVersion,
    appleSilicon,
    isOffline,
    isOpenSource,
    githubUrl: githubUrl || (sourceMatch ? sourceMatch[1].trim() : undefined),
    githubStars,
    developerName,
    categorySlugs,
    categoryNames,
    alternatives,
    website,
  };
}

function extractMediaFromHtml(html) {
  const urls = [...html.matchAll(/https:\/\/statics\.macbase\.app\/apps\/[^"'\s)]+\.(?:webp|png|jpg|jpeg)/gi)].map(
    (m) => m[0],
  );
  const uniq = [...new Set(urls)];
  const iconUrl = uniq.find((u) => /\/icon-/i.test(u)) || uniq[0] || "";
  const screenshots = uniq.filter((u) => /\/screenshot-/i.test(u));
  return { iconUrl, screenshots };
}

async function importApp(candidate, primaryCategorySlug, primaryCategoryName) {
  const { slug } = candidate;
  const [md, html] = await Promise.all([
    fetchText(`https://macbase.app/apps/${slug}.md`),
    fetchText(`https://macbase.app/apps/${slug}`),
  ]);

  const parsed = parseAppMd(md, slug);
  const { iconUrl, screenshots } = extractMediaFromHtml(html);

  const appDir = path.join(IMPORTED_DIR, slug);
  let localIcon = "/site-favicon.svg";
  if (iconUrl) {
    const ext = path.extname(new URL(iconUrl).pathname) || ".webp";
    const dest = path.join(appDir, `icon${ext}`);
    if (await downloadFile(iconUrl, dest)) {
      localIcon = `/imported/${slug}/icon${ext}`;
    } else {
      localIcon = iconUrl;
    }
  }

  const localScreenshots = [];
  for (let i = 0; i < Math.min(screenshots.length, 6); i++) {
    const sUrl = screenshots[i];
    const ext = path.extname(new URL(sUrl).pathname) || ".webp";
    const dest = path.join(appDir, `screenshot-${i + 1}${ext}`);
    if (await downloadFile(sUrl, dest)) {
      localScreenshots.push(`/imported/${slug}/screenshot-${i + 1}${ext}`);
    } else {
      localScreenshots.push(sUrl);
    }
  }

  return {
    id: slug,
    name: parsed.name,
    slug,
    tagline: parsed.tagline,
    description: parsed.description,
    icon: localIcon,
    demo: localScreenshots[0] || "",
    galleryImages: localScreenshots,
    website: parsed.website,
    pricing: parsed.pricing,
    priceLabel: parsed.priceLabel,
    category: primaryCategorySlug,
    categoryName: primaryCategoryName,
    secondaryCategories: parsed.categorySlugs.filter((s) => s !== primaryCategorySlug),
    alternatives: parsed.alternatives,
    developerName: parsed.developerName,
    macosVersion: parsed.macosVersion,
    appleSilicon: parsed.appleSilicon,
    isOffline: parsed.isOffline || candidate.isOffline,
    isOpenSource: parsed.isOpenSource,
    githubUrl: parsed.githubUrl,
    githubStars: parsed.githubStars,
    isVerified: true,
    dealBadge: candidate.dealBadge,
    featured: false,
    createdAt: new Date().toISOString(),
    related: [],
  };
}

async function main() {
  const existingCatalog = JSON.parse(await fs.readFile(CATALOG_PATH, "utf8"));
  const existingApps = Array.isArray(existingCatalog.apps) ? existingCatalog.apps : [];
  const seenSlugs = new Set();
  const importedApps = [];

  const prettyName = (slug) =>
    slug
      .split("-")
      .map((w) =>
        w === "ai" ? "AI" : w === "llms" ? "LLMs" : w === "rss" ? "RSS" : w === "vpn" ? "VPN" : w[0].toUpperCase() + w.slice(1),
      )
      .join(" ")
      .replace("And", "&");

  for (let idx = 0; idx < CATEGORY_SLUGS.length; idx++) {
    const catSlug = CATEGORY_SLUGS[idx];
    const catName = prettyName(catSlug);
    try {
      const catMd = await fetchText(`https://macbase.app/categories/${catSlug}.md`);
      const candidates = parseCategoryMd(catMd);

      // Prefer unseen slugs first; if a tiny category only has already-imported apps, allow fallback
      const unseen = candidates.filter((c) => !seenSlugs.has(c.slug));
      const pool = unseen.length >= 5 ? unseen : [...unseen, ...candidates.filter((c) => seenSlugs.has(c.slug))];
      const chosen = pool.slice(0, 5);

      const batchResults = await Promise.all(
        chosen.map(async (cand) => {
          if (seenSlugs.has(cand.slug)) {
            // Link as secondary category on the existing imported app
            const existing = importedApps.find((a) => a.slug === cand.slug);
            if (existing && !existing.secondaryCategories.includes(catSlug)) {
              existing.secondaryCategories.push(catSlug);
            }
            return null;
          }
          seenSlugs.add(cand.slug);
          try {
            return await importApp(cand, catSlug, catName);
          } catch (err) {
            console.warn(`  [warn] failed app ${cand.slug}:`, err.message);
            return null;
          }
        }),
      );

      const valid = batchResults.filter(Boolean);
      importedApps.push(...valid);
      const offlineCount = valid.filter((a) => a.isOffline).length;
      const oneTimeCount = valid.filter((a) => !/\/mo|\/yr/i.test(a.priceLabel || "")).length;
      console.log(
        `[${idx + 1}/${CATEGORY_SLUGS.length}] ${catSlug}: +${valid.length} apps (${offlineCount} offline, ${oneTimeCount} one-time/free)`,
      );
    } catch (err) {
      console.warn(`[${idx + 1}/${CATEGORY_SLUGS.length}] ${catSlug} failed:`, err.message);
    }
    await sleep(150);
  }

  // Merge starter apps that weren't imported so nothing existing is lost
  const merged = [...importedApps];
  for (const app of existingApps) {
    if (!seenSlugs.has(app.slug)) {
      seenSlugs.add(app.slug);
      merged.push(app);
    }
  }

  existingCatalog.apps = merged;
  await fs.writeFile(CATALOG_PATH, JSON.stringify(existingCatalog, null, 2));
  console.log(`\nDone! Saved ${merged.length} total apps (${importedApps.length} newly imported) to catalog.json.`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
