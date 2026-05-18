"use client";

import { useEffect } from "react";

/**
 * Next.js App Router error boundary.
 * Catches runtime errors in any route segment and renders a recovery UI
 * instead of a blank/broken screen. The `reset` function re-renders the
 * segment — useful for transient errors (e.g. localStorage quota exceeded).
 *
 * P1-07 remediation: errors are logged to the console here so they appear
 * in Vercel's function logs and any connected monitoring tool (e.g. Sentry).
 */
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surfaces the error in Vercel logs and any connected monitoring tool.
    console.error("[HeadcountPortal] Unhandled error:", error);
  }, [error]);

  return (
    <div className="flex min-h-[400px] flex-col items-center justify-center px-6 text-center">
      <div className="rounded-lg border border-red-200 bg-red-50 p-8 max-w-md w-full">
        <h2 className="text-lg font-semibold text-red-800 mb-2">
          Something went wrong
        </h2>
        <p className="text-sm text-red-700 mb-1">
          An unexpected error occurred in the Headcount Portal.
        </p>
        <p className="text-xs text-red-500 mb-6">
          If this keeps happening, contact{" "}
          <a
            href="mailto:chuck.amos@vomela.com"
            className="underline hover:text-red-700"
          >
            chuck.amos@vomela.com
          </a>
          .
        </p>
        <button
          onClick={reset}
          className="rounded-md bg-red-700 px-5 py-2 text-sm font-medium text-white hover:bg-red-800 transition-colors"
        >
          Try again
        </button>
      </div>
    </div>
  );
}
