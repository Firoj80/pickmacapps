"use client";

import { useRef, type ReactNode } from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { SubmitMascotIcon } from "@/components/submit-mascot-icon";

export function FeaturedCarousel({ children }: { children: ReactNode }) {
  const trackRef = useRef<HTMLDivElement>(null);

  const scrollByCard = (direction: -1 | 1) => {
    const el = trackRef.current;
    if (!el) return;
    const distance = Math.max(260, Math.round(el.clientWidth * 0.8));
    el.scrollBy({ left: direction * distance, behavior: "smooth" });
  };

  return (
    <section id="featured" aria-labelledby="featured-heading" className="py-8">
      <div className="flex items-center justify-between gap-3">
        <h2 id="featured-heading" className="text-[22px] font-bold tracking-tight text-ink">
          Featured
        </h2>

        <div className="flex items-center gap-2">
          <Link
            href="/pricing"
            className="inline-flex items-center gap-1.5 rounded-full border border-line bg-surface px-3 py-1.5 text-[12.5px] font-semibold text-ink transition hover:border-line-2 hover:bg-surface-2"
          >
            <SubmitMascotIcon className="h-3.5 w-3.5 shrink-0" />
            <span>Add yours</span>
          </Link>

          <div className="flex items-center gap-1.5 sm:hidden">
            <button
              type="button"
              onClick={() => scrollByCard(-1)}
              aria-label="Previous featured app"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-ink transition hover:bg-surface-2 cursor-pointer"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => scrollByCard(1)}
              aria-label="Next featured app"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-line bg-surface text-ink transition hover:bg-surface-2 cursor-pointer"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>

      <div
        ref={trackRef}
        className="-mx-4 mt-5 flex gap-3.5 overflow-x-auto px-4 pb-2 snap-x snap-mandatory [scrollbar-width:none] [&::-webkit-scrollbar]:hidden sm:mx-0 sm:grid sm:grid-cols-2 sm:gap-5 sm:overflow-visible sm:px-0 lg:grid-cols-3"
      >
        {children}
      </div>
    </section>
  );
}
