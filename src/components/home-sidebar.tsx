import type { AppItem } from "@/lib/catalog-types";
import { SponsorsCard } from "@/components/sponsors-card";

export function HomeSidebar({
  featuredApps = [],
  weeklyPrice,
}: {
  featuredApps?: AppItem[];
  weeklyPrice?: string;
}) {
  const maxSlots = Math.max(3, Math.min(6, featuredApps.length));
  return (
    <aside aria-label="Sponsors" className="w-full shrink-0 lg:w-[300px] xl:w-[320px]">
      <div id="featured-sidebar">
        <SponsorsCard
          featuredApps={featuredApps}
          plan="week"
          monthlyPrice={weeklyPrice}
          maxSlots={maxSlots}
          title="Sponsors"
        />
      </div>
    </aside>
  );
}
