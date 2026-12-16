"use client";
// "use client" makes this component run in the browser too, which it needs
// because sorting and filtering react to clicks. The rest of the page stays server-only.
import { useMemo, useState } from "react";
import { adLibraryUrl, capitalize } from "@/lib/analysis";
import type { Ad } from "@/lib/types";
import { AdThumb } from "./AdThumb";
import { useShowMore } from "./ShowMore";

type SortDir = "desc" | "asc";

const ALL = "all";

function options(ads: Ad[], key: "format" | "angle" | "status"): string[] {
  return [...new Set(ads.map((ad) => ad[key]))].sort();
}

function Select({
  label,
  value,
  onChange,
  values,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  values: string[];
}) {
  return (
    <label className="flex flex-col gap-1 text-xs text-muted">
      {label}
      <select
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className="rounded-lg border border-line bg-surface px-2.5 py-1.5 text-sm text-ink focus:border-series focus:outline-none"
      >
        <option value={ALL}>All</option>
        {values.map((v) => (
          <option key={v} value={v}>
            {capitalize(v)}
          </option>
        ))}
      </select>
    </label>
  );
}

export function AdsTable({ ads }: { ads: Ad[] }) {
  const [format, setFormat] = useState(ALL);
  const [angle, setAngle] = useState(ALL);
  const [status, setStatus] = useState(ALL);
  const [sortDir, setSortDir] = useState<SortDir>("desc");

  const rows = useMemo(() => {
    return ads
      .filter((ad) => format === ALL || ad.format === format)
      .filter((ad) => angle === ALL || ad.angle === angle)
      .filter((ad) => status === ALL || ad.status === status)
      .sort((a, b) =>
        sortDir === "desc" ? b.daysRunning - a.daysRunning : a.daysRunning - b.daysRunning,
      );
  }, [ads, format, angle, status, sortDir]);

  // Long lists start short; filters reset nothing, so "Show more" carries on from where you were.
  const { shown, controls } = useShowMore(rows.length, 20, 25);

  // Reach is only published for EU-delivered Meta ads; hide the column when we have none.
  const showReach = ads.some((ad) => ad.euTotalReach > 0);
  const filtered = format !== ALL || angle !== ALL || status !== ALL;

  return (
    <div>
      <div className="flex flex-wrap items-end gap-3">
        <Select label="Format" value={format} onChange={setFormat} values={options(ads, "format")} />
        <Select label="Angle" value={angle} onChange={setAngle} values={options(ads, "angle")} />
        <Select label="Status" value={status} onChange={setStatus} values={options(ads, "status")} />
        {filtered && (
          <button
            onClick={() => {
              setFormat(ALL);
              setAngle(ALL);
              setStatus(ALL);
            }}
            className="px-1 py-1.5 text-sm text-series underline-offset-2 hover:underline"
          >
            Clear filters
          </button>
        )}
        <p className="ml-auto text-sm text-muted">
          {rows.length} of {ads.length} ads
        </p>
      </div>

      {/* On narrow screens the table scrolls sideways instead of squashing. */}
      <div className="-mx-4 mt-4 overflow-x-auto sm:mx-0">
        <table className="w-full min-w-[640px] text-left text-sm">
          <thead className="border-b border-line text-xs text-muted">
            <tr>
              <th className="py-2 pl-4 pr-3 font-medium sm:pl-0">Ad</th>
              <th className="px-3 py-2 font-medium">Format</th>
              <th className="px-3 py-2 font-medium">Angle</th>
              <th className="px-3 py-2 font-medium">Status</th>
              <th className="px-3 py-2 text-right font-medium" aria-sort={sortDir === "desc" ? "descending" : "ascending"}>
                <button
                  onClick={() => setSortDir(sortDir === "desc" ? "asc" : "desc")}
                  className="inline-flex items-center gap-1 font-medium hover:text-ink"
                >
                  Days running <span aria-hidden>{sortDir === "desc" ? "↓" : "↑"}</span>
                </button>
              </th>
              {showReach && <th className="py-2 pl-3 pr-4 text-right font-medium sm:pr-0">EU reach</th>}
            </tr>
          </thead>
          <tbody>
            {rows.slice(0, shown).map((ad) => (
              <tr key={ad.id} className="border-b border-line last:border-0 align-top">
                <td className="max-w-md py-3 pl-4 pr-3 sm:pl-0">
                  <div className="flex gap-3">
                    <AdThumb ad={ad} sizes="56px" showBadge={false} className="aspect-[4/5] w-14 shrink-0" />
                    <div className="min-w-0">
                      {ad.headline && <p className="font-bold">{ad.headline}</p>}
                      <p className="mt-0.5 line-clamp-2 text-muted">{ad.primaryText}</p>
                      <p className="mt-1 text-xs text-muted">
                        {[ad.partner && `Partnership via ${ad.partner}`, ad.id, ad.cta, `launched ${ad.launchDate}`]
                          .filter(Boolean)
                          .join(" · ")}{" "}
                        ·{" "}
                        <a
                          href={adLibraryUrl(ad)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-series underline-offset-2 hover:underline"
                        >
                          {ad.source === "google"
                            ? "View in Transparency Centre ↗"
                            : ad.source === "tiktok"
                              ? "View in TikTok library ↗"
                              : "View in Ad Library ↗"}
                        </a>
                      </p>
                    </div>
                  </div>
                </td>
                <td className="px-3 py-3">{capitalize(ad.format)}</td>
                <td className="px-3 py-3">{ad.angle}</td>
                <td className="px-3 py-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span
                      className={`rounded-full px-2 py-0.5 text-xs font-semibold ${
                        ad.status === "Active" ? "bg-active/15 text-active" : "bg-track text-muted"
                      }`}
                    >
                      {ad.status === "Active" ? "Live" : "Inactive"}
                    </span>
                  </span>
                </td>
                <td className="px-3 py-3 text-right tabular-nums">{ad.daysRunning}</td>
                {showReach && (
                  <td className="py-3 pl-3 pr-4 text-right tabular-nums sm:pr-0">
                    {/* 0 means not collected (e.g. UK ads), so show a dash rather than a false zero */}
                    {ad.euTotalReach > 0 ? ad.euTotalReach.toLocaleString("en-GB") : "–"}
                  </td>
                )}
              </tr>
            ))}
            {rows.length === 0 && (
              <tr>
                <td colSpan={showReach ? 6 : 5} className="py-8 text-center text-muted">
                  No ads match these filters.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {controls}
    </div>
  );
}
