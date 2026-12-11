"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { RefreshCw } from "lucide-react";

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const [isMounted, setIsMounted] = useState(false);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  if (!isMounted) {
    return null;
  }

  return (
    <main className="mx-auto w-full max-w-[1140px] flex-1 items-center justify-center px-4 pt-12 pb-20 sm:px-6 lg:px-8">
      <div className="text-center">
        <h1 className="text-[32px] font-bold tracking-tight text-ink sm:text-[40px]">
          Something went wrong
        </h1>
        <p className="mt-4 text-[15px] leading-relaxed text-muted">
          We encountered an unexpected error. Please try refreshing the page.
        </p>

        <button
          onClick={() => {
            reset();
          }}
          className="mt-8 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-5 py-2.5 text-[14px] font-medium text-ink transition hover:bg-surface-2"
        >
          <RefreshCw className="h-4 w-4" /> Refresh page
        </button>

        <p className="mt-8 text-[12px] text-faint">
          Error: {error.message}
        </p>

        <Link
          href="/"
          className="mt-6 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-5 py-2.5 text-[14px] font-medium text-ink transition hover:bg-surface-2"
        >
          ← Back to home
        </Link>
      </div>
    </main>
  );
}