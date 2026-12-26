/**
 * Badge verification shared by the single-app checker and the admin bulk
 * verifier.
 *
 * The blue badge on PickMacApps means exactly one thing: the app's own
 * website currently carries a dofollow link to pickmacapps.store (the
 * "Featured on PickMacApps" badge). Golden/featured badges are separate
 * and never touched here.
 */

export interface BadgeCheckResult {
  /** The site responded with HTML we could inspect. */
  reachable: boolean;
  /** A dofollow anchor to pickmacapps.store was found. */
  found: boolean;
}

const NON_DOFOLLOW_TOKENS = new Set(["nofollow", "ugc", "sponsored"]);

function hrefPointsToPickmacapps(href: string): boolean {
  const value = href.trim().toLowerCase();
  const match =
    value.match(/^(?:[a-z][a-z0-9+.-]*:)?\/\/([^/?#]+)/) ||
    value.match(/^([^/?#]+)/);
  if (!match) return false;
  const host = match[1].split("@").pop()?.split(":")[0] ?? "";
  return host === "pickmacapps.store" || host.endsWith(".pickmacapps.store");
}

function attrValue(tag: string, name: string): string {
  const match = tag.match(
    new RegExp(`\\b${name}\\s*=\\s*(?:"([^"]*)"|'([^']*)'|([^\\s>]+))`, "i"),
  );
  return (match?.[1] ?? match?.[2] ?? match?.[3] ?? "").trim();
}

function relTokens(tag: string): string[] {
  return attrValue(tag, "rel").toLowerCase().split(/\s+/).filter(Boolean);
}

/**
 * Finds badge image URLs inside dofollow anchors to pickmacapps.store.
 *
 * A real badge is an anchor to this site (rel without
 * nofollow/ugc/sponsored) wrapping a badge <img> served from
 * pickmacapps.store whose alt text or URL identifies it as the
 * PickMacApps badge. Plain text links and unrelated images do not count.
 */
export function findBadgeImageUrls(html: string): string[] {
  const urls: string[] = [];
  const anchorPattern = /<a\b[^>]*>([\s\S]*?)<\/a\s*>/gi;
  let match: RegExpExecArray | null;
  while ((match = anchorPattern.exec(html)) !== null) {
    const full = match[0];
    const openingTag = full.slice(0, full.indexOf(">") + 1);
    const href = attrValue(openingTag, "href");
    if (!href || !hrefPointsToPickmacapps(href)) continue;
    const tokens = relTokens(openingTag);
    if (tokens.some((token) => NON_DOFOLLOW_TOKENS.has(token))) continue;

    const inner = match[1] ?? "";
    for (const imgTag of inner.match(/<img\b[^>]*>/gi) ?? []) {
      const src = attrValue(imgTag, "src");
      if (!src || !hrefPointsToPickmacapps(src)) continue;
      const alt = attrValue(imgTag, "alt").toLowerCase();
      if (!alt.includes("pickmacapps") && !src.toLowerCase().includes("badge")) continue;
      if (!urls.includes(src)) urls.push(src);
    }
  }
  return urls;
}

/**
 * True when the HTML contains a dofollow pickmacapps.store anchor
 * wrapping a PickMacApps badge image (the embed code from the editor).
 */
export function hasDofollowBadgeLink(html: string): boolean {
  return findBadgeImageUrls(html).length > 0;
}

async function badgeImageLoads(imageUrl: string): Promise<boolean> {
  try {
    const res = await fetch(imageUrl, {
      headers: {
        "User-Agent": "PickMacAppsBadgeChecker/1.0 (+https://pickmacapps.store)",
      },
      signal: AbortSignal.timeout(5000),
    });
    const ok = res.ok;
    await res.body?.cancel().catch(() => undefined);
    return ok;
  } catch {
    return false;
  }
}

/**
 * Fetches an app website and checks for the dofollow badge link.
 * `reachable: false` means "unknown" (network error, non-2xx, or a page
 * with no anchors at all, e.g. a JS app shell) — callers must not change
 * badge state in that case.
 */
export async function checkBadgeOnWebsite(website: string): Promise<BadgeCheckResult> {
  const targetUrl = website.trim();
  if (!targetUrl) {
    return { reachable: false, found: false };
  }

  try {
    const res = await fetch(targetUrl, {
      headers: {
        "User-Agent": "PickMacAppsBadgeChecker/1.0 (+https://pickmacapps.store)",
        Accept: "text/html,application/xhtml+xml",
      },
      signal: AbortSignal.timeout(7000),
    });

    if (!res.ok) {
      return { reachable: false, found: false };
    }

    const html = (await res.text()).slice(0, 2_000_000);
    if (!/<a\b/i.test(html)) {
      // No links at all in the served HTML (JS-rendered shell) — unknown,
      // not evidence the badge is missing.
      return { reachable: false, found: false };
    }

    const imageUrls = findBadgeImageUrls(html);
    if (imageUrls.length === 0) {
      return { reachable: true, found: false };
    }

    // Strong check: the badge image itself must actually load.
    let found = false;
    for (const imageUrl of imageUrls.slice(0, 3)) {
      if (await badgeImageLoads(imageUrl)) {
        found = true;
        break;
      }
    }
    return { reachable: true, found };
  } catch {
    return { reachable: false, found: false };
  }
}
