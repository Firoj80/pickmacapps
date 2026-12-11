import { OptimizedImage } from "@/components/optimized-image";

const CATEGORY_DOTS: Record<string, string> = {
  Guides: "bg-blue-500",
  Roundups: "bg-purple-500",
  Development: "bg-cyan-500",
  Marketing: "bg-rose-500",
  Updates: "bg-emerald-500",
};

const CATEGORY_GRADIENTS: Record<string, string> = {
  Guides: "from-blue-500/20 via-indigo-500/10 to-surface",
  Roundups: "from-purple-500/20 via-fuchsia-500/10 to-surface",
  Development: "from-cyan-500/20 via-sky-500/10 to-surface",
  Marketing: "from-rose-500/20 via-amber-500/10 to-surface",
  Updates: "from-emerald-500/20 via-teal-500/10 to-surface",
};

export function BlogCategoryDot({ category = "Guides" }: { category?: string }) {
  const dot = CATEGORY_DOTS[category] ?? "bg-blue-500";
  return <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${dot}`} />;
}

export function BlogCover({
  title,
  category = "Guides",
  coverImage,
  tags = [],
  priority = false,
}: {
  title: string;
  category?: string;
  coverImage?: string;
  tags?: string[];
  priority?: boolean;
}) {
  if (coverImage) {
    return (
      <div className="relative aspect-[16/10] w-full overflow-hidden rounded-2xl border border-line bg-surface">
        <OptimizedImage
          src={coverImage}
          alt={title}
          fill
          priority={priority}
          sizes="(min-width: 1024px) 768px, (min-width: 768px) 50vw, 100vw"
          className="h-full w-full object-cover transition duration-300 group-hover:scale-[1.02]"
        />
      </div>
    );
  }

  const grad = CATEGORY_GRADIENTS[category] ?? CATEGORY_GRADIENTS.Guides;

  return (
    <div
      className={`relative flex aspect-[16/10] w-full flex-col justify-between overflow-hidden rounded-2xl border border-line bg-gradient-to-br ${grad} p-5 transition duration-300 group-hover:border-line-2`}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="inline-flex items-center gap-1.5 rounded-full border border-line bg-canvas/70 px-2.5 py-1 text-[11px] font-medium text-ink backdrop-blur-xs">
          <BlogCategoryDot category={category} />
          {category}
        </span>
        {tags[0] && (
          <span className="rounded-full border border-line bg-canvas/50 px-2.5 py-0.5 text-[11px] text-muted">
            {tags[0]}
          </span>
        )}
      </div>

      <div className="mt-auto">
        <p className="line-clamp-2 text-[17px] font-bold leading-snug tracking-tight text-ink sm:text-[19px]">
          {title}
        </p>
        <p className="mt-1.5 text-[11.5px] font-medium text-muted">PickMacApps Editorial</p>
      </div>
    </div>
  );
}
