import { BadgeCheck, ExternalLink } from "lucide-react";

export interface AdminClaimedAppItem {
  id: string;
  slug: string;
  name: string;
  tagline: string;
  icon: string;
  ownerName: string;
  ownerUsername: string;
  ownerEmail: string;
}

export function AdminClaimedAppsList({
  items,
  remainingCount,
  claimedCount,
}: {
  items: AdminClaimedAppItem[];
  remainingCount: number;
  claimedCount: number;
}) {
  return (
    <div className="space-y-3">
      <p className="text-sm text-zinc-500 dark:text-zinc-400">
        <span className="font-semibold text-zinc-900 dark:text-zinc-100">{claimedCount}</span>{" "}
        claimed ·{" "}
        <span className="font-semibold text-zinc-900 dark:text-zinc-100">{remainingCount}</span>{" "}
        remaining to claim
        {items.length < claimedCount && (
          <span> (showing latest {items.length})</span>
        )}
      </p>

      {items.length === 0 ? (
        <div className="rounded-3xl border border-zinc-200 bg-white p-10 text-center text-sm text-zinc-500 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-400">
          No apps have been claimed yet. {remainingCount} apps are still available to claim.
        </div>
      ) : (
        items.map((item) => (
          <div
            key={item.id}
            className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-zinc-200 bg-white p-4 dark:border-zinc-800 dark:bg-zinc-900"
          >
            <div className="flex min-w-0 flex-1 items-center gap-3.5">
              {item.icon ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img
                  src={item.icon}
                  alt={item.name}
                  width={44}
                  height={44}
                  className="h-11 w-11 shrink-0 rounded-xl border border-zinc-200 object-cover dark:border-zinc-800"
                />
              ) : (
                <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-zinc-100 font-bold text-zinc-900 dark:bg-zinc-800 dark:text-zinc-100">
                  {(item.name[0] || "A").toUpperCase()}
                </div>
              )}
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[15px] font-semibold text-zinc-900 dark:text-zinc-100">
                    {item.name}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[11px] font-semibold text-emerald-600 dark:text-emerald-400">
                    <BadgeCheck className="h-3 w-3" />
                    Claimed
                  </span>
                  {item.slug && (
                    <a
                      href={`/apps/${item.slug}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:underline dark:text-indigo-400"
                    >
                      /apps/{item.slug} <ExternalLink className="h-3 w-3" />
                    </a>
                  )}
                </div>
                {item.tagline && (
                  <p className="mt-0.5 truncate text-[13px] text-zinc-500 dark:text-zinc-400">
                    {item.tagline}
                  </p>
                )}
                <p className="mt-1 text-[12px] text-zinc-500 dark:text-zinc-400">
                  Owner:{" "}
                  <span className="font-medium text-zinc-800 dark:text-zinc-200">
                    {item.ownerName || item.ownerEmail || "Unknown user"}
                  </span>
                  {item.ownerUsername ? ` (@${item.ownerUsername})` : ""}
                  {item.ownerEmail && item.ownerName ? ` · ${item.ownerEmail}` : ""}
                </p>
              </div>
            </div>
          </div>
        ))
      )}
    </div>
  );
}
