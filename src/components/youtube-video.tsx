"use client";

import { useState } from "react";
import { Play } from "lucide-react";
import { getYouTubeVideoId } from "@/lib/youtube";

export function YouTubeVideo({
  appName,
  url,
}: {
  appName: string;
  url: string;
}) {
  const [playing, setPlaying] = useState(false);
  const videoId = getYouTubeVideoId(url);
  const [thumbSrc, setThumbSrc] = useState(
    videoId ? `https://i.ytimg.com/vi/${videoId}/maxresdefault.jpg` : "",
  );

  if (!videoId) return null;

  return (
    <section aria-label={`${appName} video demo`} className="w-full">
      <div className="overflow-hidden rounded-[22px] border border-line bg-surface p-2">
        <div className="relative aspect-video w-full overflow-hidden rounded-[16px] border border-line bg-black">
          {playing ? (
            <iframe
              src={`https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&rel=0`}
              title={`${appName} video demo`}
              referrerPolicy="strict-origin-when-cross-origin"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="absolute inset-0 block h-full w-full border-0"
            />
          ) : (
            <button
              type="button"
              onClick={() => setPlaying(true)}
              aria-label={`Play ${appName} demo video`}
              className="group relative block h-full w-full cursor-pointer"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={thumbSrc}
                alt={`${appName} video preview`}
                onError={() => setThumbSrc(`https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`)}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-black/20 transition group-hover:bg-black/30">
                <span className="flex h-14 w-14 items-center justify-center rounded-full bg-red-600 text-white shadow-xl transition duration-200 group-hover:scale-110 sm:h-16 sm:w-16">
                  <Play className="ml-0.5 h-6 w-6 fill-current sm:h-7 sm:w-7" />
                </span>
              </span>
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
