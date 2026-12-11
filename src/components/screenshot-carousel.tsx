"use client";

import { useEffect, useRef, useState } from "react";
import { ChevronLeft, ChevronRight, X } from "lucide-react";
import { OptimizedImage } from "@/components/optimized-image";

export function ScreenshotCarousel({
  appName,
  images,
}: {
  appName: string;
  images: string[];
}) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [lightboxIdx, setLightboxIdx] = useState<number | null>(null);

  useEffect(() => {
    if (lightboxIdx === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightboxIdx(null);
      if (e.key === "ArrowRight") setLightboxIdx((i) => (i === null ? null : (i + 1) % images.length));
      if (e.key === "ArrowLeft")
        setLightboxIdx((i) => (i === null ? null : (i - 1 + images.length) % images.length));
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [lightboxIdx, images.length]);

  if (images.length === 0) return null;

  const scrollBy = (dir: -1 | 1) => {
    if (!trackRef.current) return;
    trackRef.current.scrollBy({ left: dir * 460, behavior: "smooth" });
  };

  return (
    <>
      <section aria-label="Screenshots" className="relative mt-8">
        {images.length > 1 && (
          <>
            <button
              type="button"
              onClick={() => scrollBy(-1)}
              aria-label="Previous screenshot"
              className="absolute left-3 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md transition hover:bg-black/80 sm:inline-flex cursor-pointer"
            >
              <ChevronLeft className="h-4.5 w-4.5" />
            </button>
            <button
              type="button"
              onClick={() => scrollBy(1)}
              aria-label="Next screenshot"
              className="absolute right-3 top-1/2 z-10 hidden h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full border border-white/15 bg-black/60 text-white backdrop-blur-md transition hover:bg-black/80 sm:inline-flex cursor-pointer"
            >
              <ChevronRight className="h-4.5 w-4.5" />
            </button>
          </>
        )}

        <div
          ref={trackRef}
          className="flex gap-4 overflow-x-auto pb-2 [scrollbar-width:none] snap-x snap-mandatory"
        >
          {images.map((src, idx) => (
            <button
              key={`${src}-${idx}`}
              type="button"
              onClick={() => setLightboxIdx(idx)}
              aria-label={`Open screenshot ${idx + 1} of ${images.length}`}
              className={`group relative shrink-0 snap-start overflow-hidden rounded-2xl border border-line bg-surface-2 transition hover:border-line-2 cursor-zoom-in ${
                images.length === 1
                  ? "aspect-16/9 w-full max-w-2xl"
                  : "aspect-16/10 w-[85%] sm:w-[480px]"
              }`}
            >
              <OptimizedImage
                src={src}
                alt={`${appName} screenshot ${idx + 1}`}
                fill
                sizes={images.length === 1 ? "(min-width: 1024px) 768px, 100vw" : "(min-width: 640px) 480px, 85vw"}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.015]"
              />
            </button>
          ))}
        </div>
      </section>

      {/* Lightbox Modal */}
      {lightboxIdx !== null && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${appName} screenshot preview`}
          className="fixed inset-0 z-[100] flex items-center justify-center bg-black/85 p-4 backdrop-blur-md"
          onClick={() => setLightboxIdx(null)}
        >
          <button
            type="button"
            onClick={() => setLightboxIdx(null)}
            aria-label="Close preview"
            className="absolute right-5 top-5 inline-flex h-10 w-10 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>

          {images.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx - 1 + images.length) % images.length);
                }}
                aria-label="Previous"
                className="absolute left-5 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
              >
                <ChevronLeft className="h-5 w-5" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setLightboxIdx((lightboxIdx + 1) % images.length);
                }}
                aria-label="Next"
                className="absolute right-5 top-1/2 inline-flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/10 text-white transition hover:bg-white/20 cursor-pointer"
              >
                <ChevronRight className="h-5 w-5" />
              </button>
            </>
          )}

          <OptimizedImage
            src={images[lightboxIdx]}
            alt={`${appName} screenshot ${lightboxIdx + 1}`}
            width={1600}
            height={1000}
            onClick={(e) => e.stopPropagation()}
            className="max-h-[85vh] max-w-[92vw] rounded-2xl border border-white/15 object-contain shadow-2xl"
          />
        </div>
      )}
    </>
  );
}
