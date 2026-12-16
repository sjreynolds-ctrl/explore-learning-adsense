import { adLibraryUrl, capitalize } from "@/lib/analysis";
import type { Ad } from "@/lib/types";
import { AdThumb } from "./AdThumb";

// One row of the longest-running ads. On phones the row scrolls sideways.
export function LongestRunning({ ads }: { ads: Ad[] }) {
  return (
    <ul className="-mx-4 flex snap-x gap-3 overflow-x-auto px-4 pb-1 sm:mx-0 sm:grid sm:grid-cols-5 sm:overflow-visible sm:px-0">
      {ads.map((ad) => (
        <li key={ad.id} className="w-[42%] shrink-0 snap-start sm:w-auto">
          <a href={adLibraryUrl(ad)} target="_blank" rel="noopener noreferrer" className="group block">
            <div className="relative">
              <AdThumb ad={ad} sizes="(min-width: 640px) 20vw, 42vw" className="aspect-[4/5] group-hover:opacity-90" />
              <span className="absolute right-1.5 top-1.5 rounded bg-surface/90 px-1.5 py-0.5 text-xs font-medium tabular-nums">
                {ad.daysRunning} day{ad.daysRunning === 1 ? "" : "s"}
              </span>
            </div>
            <p className="mt-2 text-sm font-medium">{capitalize(ad.format)}</p>
            <p className="text-xs text-muted">{ad.angle}</p>
          </a>
        </li>
      ))}
    </ul>
  );
}
