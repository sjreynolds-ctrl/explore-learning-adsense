"use client";
// Shared "Show more / Show all / Show fewer" controls for long lists.
import { useState } from "react";

export function useShowMore(total: number, initial: number, step: number) {
  const [count, setCount] = useState(initial);
  const shown = Math.min(count, total);
  return {
    shown,
    controls:
      total > initial ? (
        <div className="mt-4 flex flex-wrap items-center gap-2 text-sm">
          <span className="text-muted">
            Showing {shown} of {total}
          </span>
          {shown < total && (
            <>
              <button
                type="button"
                onClick={() => setCount(shown + step)}
                className="rounded-full bg-series px-3 py-1 font-semibold text-white hover:opacity-90"
              >
                Show {Math.min(step, total - shown)} more
              </button>
              <button
                type="button"
                onClick={() => setCount(total)}
                className="rounded-full border border-line px-3 py-1 font-semibold text-series hover:border-series"
              >
                Show all
              </button>
            </>
          )}
          {shown > initial && (
            <button
              type="button"
              onClick={() => setCount(initial)}
              className="rounded-full px-3 py-1 font-semibold text-muted hover:text-ink"
            >
              Show fewer
            </button>
          )}
        </div>
      ) : null,
  };
}
