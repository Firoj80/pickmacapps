import { getYouTubeVideoId } from "@/lib/youtube";

export function YouTubeVideo({
  appName,
  url,
}: {
  appName: string;
  url: string;
}) {
  const videoId = getYouTubeVideoId(url);
  if (!videoId) return null;

  return (
    <section aria-label={`${appName} video demo`} className="mt-8">
      <div className="relative aspect-video overflow-hidden rounded-2xl border border-line bg-surface-2">
        <iframe
          src={`https://www.youtube-nocookie.com/embed/${videoId}`}
          title={`${appName} video demo`}
          loading="lazy"
          referrerPolicy="strict-origin-when-cross-origin"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
          allowFullScreen
          className="absolute inset-0 h-full w-full"
        />
      </div>
    </section>
  );
}
