"use client";
// "use client" because the "Show more" buttons react to clicks.
import { capitalize, type LandingPageStat } from "@/lib/analysis";
import { useShowMore } from "./ShowMore";

// Where the brand's ads send people, grouped by page (tracking parameters removed).
export function LandingPages({ pages }: { pages: LandingPageStat[] }) {
  const { shown, controls } = useShowMore(pages.length, 6, 10);
  if (pages.length === 0) {
    return <p className="text-sm text-muted">No landing pages recorded yet.</p>;
  }

  return (
    <div className="-mx-4 overflow-x-auto sm:mx-0">
      <table className="w-full min-w-[640px] text-left text-sm">
        <thead className="border-b border-line text-xs text-muted">
          <tr>
            <th className="py-2 pl-4 pr-3 font-medium sm:pl-0">Page</th>
            <th className="px-3 py-2 text-right font-medium">Ads</th>
            <th className="px-3 py-2 text-right font-medium">Longest run</th>
            <th className="px-3 py-2 font-medium">Formats</th>
            <th className="py-2 pl-3 pr-4 font-medium sm:pr-0">Angles</th>
          </tr>
        </thead>
        <tbody>
          {pages.slice(0, shown).map((p) => (
            <tr key={p.page} className="border-b border-line last:border-0 align-top">
              <td className="max-w-xs py-3 pl-4 pr-3 sm:pl-0">
                <a
                  href={p.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="break-all font-semibold text-series underline-offset-2 hover:underline"
                >
                  {p.page}
                </a>
                {p.utmSources.length > 0 && (
                  <p className="mt-0.5 text-xs text-muted">utm_source: {p.utmSources.join(", ")}</p>
                )}
              </td>
              <td className="px-3 py-3 text-right tabular-nums">
                {p.adCount}
                <span className="block text-xs text-muted">{p.activeCount} active</span>
              </td>
              <td className="px-3 py-3 text-right tabular-nums">{p.longestDays} days</td>
              <td className="px-3 py-3">{p.formats.map(capitalize).join(", ")}</td>
              <td className="py-3 pl-3 pr-4 sm:pr-0">{p.angles.join(", ")}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <div className="px-4 sm:px-0">{controls}</div>
    </div>
  );
}
