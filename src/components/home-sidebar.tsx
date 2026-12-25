import type { AppItem } from "@/lib/catalog-types";
import { SponsorsCard } from "@/components/sponsors-card";

export function HomeSidebar({
  featuredApps = [],
  monthlyPrice,
}: {
  featuredApps?: AppItem[];
  monthlyPrice?: string;
}) {
  return (
    <aside aria-label="Sponsors" className="w-full shrink-0 lg:w-[300px] xl:w-[320px]">
      <div id="featured-sidebar">
        <SponsorsCard featuredApps={featuredApps} monthlyPrice={monthlyPrice} />
      </div>
    </aside>
  );
}
