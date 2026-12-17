const KNOWN_IMAGE_HOSTS = [
  "pub-968cb7ecf0ad40af808b269794f2bfba.r2.dev",
  "pub-621eb870dc3341c586576c494fa43fdc.r2.dev",
  "statics.macbase.app",
  "meetribbon.app",
  "happykeywords.com",
  "micronapp.com",
  "www.photsy.app",
  "isayushsingh.github.io",
  "www.spacewisemac.in",
  "herdbell.com",
  "hoply.dev",
  "halo-mac.com",
  "getpeekaboo.app",
  "playsonari.com",
  "agentcenter.sh",
  "notchnook.pro",
  "iknowmymac.com",
  "getafterword.me",
  "gotemail.net",
  "notchy.dev",
  "polar-public-files.s3.amazonaws.com",
  "munyala.pro",
  "glyphformac.com",
  "langbro.steeppancake16.chatgpt.site",
  "maceverything.app",
  "kare.dmparis.fr",
  "genjux.app",
  "metrix.bar",
  "scanmydisk.com",
  "www.scanmydisk.com",
] as const;

function getSupabaseImageHost(): string | null {
  const projectUrl = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim();
  if (!projectUrl) return null;

  try {
    const url = new URL(projectUrl);
    return url.protocol === "https:" ? url.hostname : null;
  } catch {
    return null;
  }
}

export const OPTIMIZED_IMAGE_HOSTS = Array.from(
  new Set([...KNOWN_IMAGE_HOSTS, getSupabaseImageHost()].filter(
    (hostname): hostname is string => Boolean(hostname),
  )),
);

const optimizedHostSet = new Set(OPTIMIZED_IMAGE_HOSTS);

export function canOptimizeImageSource(src: string): boolean {
  if (/\.(svg|gif|mp4|webm)$/i.test(src.split(/[?#]/, 1)[0])) return false;
  if (src.startsWith("/") && !src.startsWith("//")) return true;

  try {
    const url = new URL(src);
    return (
      url.protocol === "https:" &&
      optimizedHostSet.has(url.hostname)
    );
  } catch {
    return false;
  }
}
