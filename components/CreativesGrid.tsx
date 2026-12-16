"use client";
// "use client" because the "Show all" button reacts to clicks.
import { useState } from "react";
import { adLibraryUrl, capitalize, type CreativeStat } from "@/lib/analysis";
import { AdThumb } from "./AdThumb";

const INITIAL = 15;

// Every distinct creative, longest-running first, with how many ads used it.
export function CreativesGrid({ items }: { items: CreativeStat[] }) {
  const [showAll, setShowAll] = useState(false);
  if (items.length === 0) return <p className="text-sm text-muted">No ad images saved yet.</p>;

  const visible = showAll ? items : items.slice(0, INITIAL);
  return (
    <div>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {visible.map((c) => (
          <li key={c.key}>
            <a href={adLibraryUrl(c.example)} target="_blank" rel="noopener noreferrer" className="group block">
              <AdThumb ad={c.example} sizes="(min-width: 1024px) 20vw, (min-width: 640px) 33vw, 50vw" className="aspect-[4/5] group-hover:opacity-90" />
              <p className="mt-2 text-sm font-medium">
                {capitalize(c.example.format)} · {c.longestDays} day{c.longestDays === 1 ? "" : "s"}
              </p>
              <p className="text-xs text-muted">{c.angles.join(", ")}</p>
              <p className="text-xs text-muted">
                {c.adCount} ad{c.adCount === 1 ? "" : "s"}
                {c.activeCount > 0 && ` · ${c.activeCount} active`}
              </p>
            </a>
          </li>
        ))}
      </ul>
      {items.length > INITIAL && (
        <button
          onClick={() => setShowAll(!showAll)}
          className="mt-4 text-sm text-series underline-offset-2 hover:underline"
        >
          {showAll ? "Show fewer" : `Show all ${items.length} creatives`}
        </button>
      )}
    </div>
  );
}
