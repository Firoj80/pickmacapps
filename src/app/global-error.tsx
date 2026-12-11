"use client";

import { useEffect, useState } from "react";
import { RefreshCw } from "lucide-react";

export default function GlobalError({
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
    <html lang="en">
      <body className="bg-canvas text-ink">
        <div className="min-h-screen flex items-center justify-center">
          <div className="text-center px-4">
            <h1 className="text-[32px] font-bold tracking-tight sm:text-[40px]">
              Something went wrong
            </h1>
            <p className="mt-4 text-[15px] leading-relaxed text-muted">
              We encountered an unexpected error. Please try refreshing the page.
            </p>

            <button
              onClick={() => {
                reset();
              }}
              className="mt-8 inline-flex items-center gap-2 rounded-full border border-line bg-surface px-5 py-2.5 text-[14px] font-medium transition hover:bg-surface-2"
            >
              <RefreshCw className="h-4 w-4" /> Refresh page
            </button>
          </div>
        </div>
      </body>
    </html>
  );
}