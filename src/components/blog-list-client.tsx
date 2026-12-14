"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import type { PostItem } from "@/lib/catalog-types";
import { BlogCategoryDot, BlogCover } from "@/components/blog-cover";

const BLOG_CATEGORIES = ["All", "Guides", "Roundups", "Development", "Marketing", "Updates"] as const;

export function BlogListClient({ posts }: { posts: PostItem[] }) {
  const [selected, setSelected] = useState<string>("All");

  const filtered = useMemo(() => {
    if (selected === "All") return posts;
    return posts.filter((p) => (p.category || "Guides") === selected);
  }, [posts, selected]);

  const featured = filtered[0];
  const rest = filtered.slice(1);

  return (
    <>
      {/* Category Filter Pills (edge-to-edge scroll on mobile) */}
      <div className="-mx-5 mt-6 flex items-center gap-2 overflow-x-auto px-5 pb-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:px-0">
        {BLOG_CATEGORIES.map((cat) => {
          const active = selected === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setSelected(cat)}
              className={`inline-flex shrink-0 items-center gap-2 rounded-full border px-3.5 py-1.5 text-[13px] font-medium transition cursor-pointer ${
                active
                  ? "border-ink bg-ink text-canvas"
                  : "border-line bg-surface text-muted hover:border-line-2 hover:text-ink"
              }`}
            >
              {cat !== "All" && <BlogCategoryDot category={cat} />}
              <span>{cat}</span>
            </button>
          );
        })}
      </div>

      {/* Featured Post Hero */}
      {featured ? (
        <Link
          href={`/blog/${featured.slug}`}
          className="group mt-9 grid grid-cols-1 items-center gap-7 md:grid-cols-2 md:gap-9"
        >
          <BlogCover
            title={featured.h1 || featured.title}
            category={featured.category}
            coverImage={featured.coverImage}
            tags={featured.tags}
            priority
          />
          <div>
            <div className="inline-flex items-center gap-2 text-[12.5px] font-medium text-muted">
              <BlogCategoryDot category={featured.category} />
              <span>Featured · {featured.category || "Guides"}</span>
            </div>
            <h2 className="mt-2.5 text-[24px] font-bold leading-tight tracking-[-0.02em] text-ink transition group-hover:text-accent sm:text-[28px]">
              {featured.h1 || featured.title}
            </h2>
            <p className="mt-3 line-clamp-3 text-[15px] leading-relaxed text-muted">
              {featured.excerpt}
            </p>
            <p className="mt-4 text-[12.5px] text-faint">
              {featured.dateLabel} · {featured.minutes} min read
            </p>
          </div>
        </Link>
      ) : (
        <div className="mt-10 rounded-2xl border border-dashed border-line bg-surface p-10 text-center">
          <p className="text-[15px] font-semibold text-ink">No posts in {selected} yet</p>
          <p className="mt-1 text-[13px] text-muted">
            Select All to browse all published Mac app guides and roundups.
          </p>
        </div>
      )}

      {/* 3-Column Borderless Post Grid */}
      {rest.length > 0 && (
        <div className="mt-12 grid grid-cols-1 gap-x-6 gap-y-10 md:grid-cols-2 lg:grid-cols-3">
          {rest.map((post) => (
            <Link key={post.slug} href={`/blog/${post.slug}`} className="group block">
              <BlogCover
                title={post.h1 || post.title}
                category={post.category}
                coverImage={post.coverImage}
                tags={post.tags}
              />
              <div className="mt-3.5 inline-flex items-center gap-2 text-[12.5px] font-medium text-muted">
                <BlogCategoryDot category={post.category} />
                <span>{post.category || "Guides"}</span>
              </div>
              <h3 className="mt-1.5 text-[18px] font-semibold leading-snug tracking-[-0.015em] text-ink transition group-hover:text-accent">
                {post.h1 || post.title}
              </h3>
              <p className="mt-1.5 line-clamp-2 text-[14px] leading-relaxed text-muted">
                {post.excerpt}
              </p>
              <p className="mt-2.5 text-[12px] text-faint">
                {post.dateLabel} · {post.minutes} min read
              </p>
            </Link>
          ))}
        </div>
      )}
    </>
  );
}
