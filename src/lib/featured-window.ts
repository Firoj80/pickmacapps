export function isWithinFeaturedWindow(
  start: unknown,
  end: unknown,
  now: number,
): boolean {
  const startsAtMs = start ? Date.parse(String(start)) : Number.NEGATIVE_INFINITY;
  const endsAtMs = end ? Date.parse(String(end)) : Number.POSITIVE_INFINITY;
  return startsAtMs <= now && endsAtMs > now;
}
