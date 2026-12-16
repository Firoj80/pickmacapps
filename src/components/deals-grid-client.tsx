"use client";

import { useEffect, useState } from "react";
import type { AppItem } from "@/lib/catalog-types";
import { DealCard } from "@/components/deal-card";

export function DealsGridClient({ apps }: { apps: AppItem[] }) {
  const [codes, setCodes] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(apps.length > 0);

  useEffect(() => {
    if (apps.length === 0) return;
    let cancelled = false;

    fetch("/api/deals/code", { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data: { authenticated?: boolean; codes?: Record<string, string> } | null) => {
        if (!cancelled && data?.authenticated && data.codes) {
          setCodes(data.codes);
        }
      })
      .catch(() => undefined)
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [apps.length]);

  return (
    <div className="mt-9 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
      {apps.map((app) => (
        <DealCard
          key={app.slug}
          app={app}
          code={codes[app.slug]}
          codeLoading={loading}
          loginHref="/login?next=%2Fdeals"
        />
      ))}
    </div>
  );
}
