// The body of a side-by-side page: an at-a-glance table, findings, angle and
// format mix, new ads per day, longest-running ads and landing pages, for any
// number of columns. Used by /compare (channels) and /partnerships (own page vs creators).
import { adsByDay, capitalize, longestRunning } from "@/lib/analysis";
import {
  channelStats,
  compareInsights,
  listOf,
  pairedPages,
  pairedShares,
  WINDOW_DAYS,
  type ChannelStats,
  type Column,
} from "@/lib/compare";
import { AdsByDayChart } from "./AdsByDayChart";
import { Card } from "./Card";
import { InsightsPanel } from "./InsightsPanel";
import { LongestRunning } from "./LongestRunning";
import { PairedShares } from "./PairedShares";

const pct = (part: number, whole: number) => (whole ? `${Math.round((part / whole) * 100)}%` : "–");

function lastCellClass(i: number, n: number) {
  return i === n - 1 ? "pl-3 pr-4 sm:pr-0" : "px-3";
}

function GlanceTable({ columns, stats }: { columns: Column[]; stats: ChannelStats[] }) {
  const rows: [string, string[]][] = [
    [`New ads, last ${WINDOW_DAYS} days`, stats.map((s) => String(s.launchedInWindow))],
    ["…of which still live", stats.map((s) => `${s.newActive} (${pct(s.newActive, s.launchedInWindow)})`)],
    ["…median days running", stats.map((s) => String(Math.round(s.newMedianDays)))],
    ["Older ads still shown", stats.map((s) => (s.launchedEarlier ? String(s.launchedEarlier) : "None in view"))],
    ["Active now, all ads in view", stats.map((s) => String(s.activeNow))],
    ["Longest-running ad", stats.map((s) => `${s.longestDays} day${s.longestDays === 1 ? "" : "s"}`)],
    ["Main format", stats.map((s) => (s.topFormat ? `${capitalize(s.topFormat.label)} (${pct(s.topFormat.count, s.inView)})` : "–"))],
    ["Main angle", stats.map((s) => (s.topAngle ? `${s.topAngle.label} (${pct(s.topAngle.count, s.inView)})` : "–"))],
  ];
  return (
    <div className="-mx-4 overflow-x-auto sm:mx-0">
      <table className={`w-full ${columns.length > 2 ? "min-w-[640px]" : "min-w-[480px]"} text-left text-sm`}>
        <thead className="border-b border-line text-xs text-muted">
          <tr>
            <th className="py-2 pl-4 pr-3 font-medium sm:pl-0" />
            {columns.map((c, i) => (
              <th key={c.label} className={`py-2 font-medium ${lastCellClass(i, columns.length)}`}>
                {c.label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, values]) => (
            <tr key={label} className="border-b border-line last:border-0">
              <td className="py-2.5 pl-4 pr-3 text-muted sm:pl-0">{label}</td>
              {values.map((v, i) => (
                <td key={columns[i].label} className={`py-2.5 font-medium tabular-nums ${lastCellClass(i, columns.length)}`}>
                  {v}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function ComparisonView({
  columns,
  from,
  to,
  longestSubtitle,
}: {
  columns: Column[];
  from: string; // start of the "new ads" window, ISO date
  to: string; // collection date, ISO date
  longestSubtitle: (column: Column) => string;
}) {
  const stats = columns.map((c) => channelStats(c.ads, from));
  const labels = columns.map((c) => c.label);

  // New launches per day in each column over the same dates and the same vertical scale.
  const days = columns.map((c) => adsByDay(c.ads.filter((ad) => ad.launchDate >= from), from, to));
  const dayMax = Math.max(1, ...days.flat().map((d) => d.count));

  // Pages used by two or more ads; one-off pages are counted, not listed.
  const withPages = columns.filter((c) => c.ads.some((ad) => ad.landingPage));
  const allPages = pairedPages(withPages);
  const pages = allPages.filter((p) => p.counts.reduce((s, n) => s + n, 0) >= 2);
  const oneOffs = allPages.length - pages.length;
  const noPages = columns.filter((c) => !withPages.includes(c)).map((c) => c.label);

  return (
    <>
      <Card title="At a glance">
        <GlanceTable columns={columns} stats={stats} />
      </Card>

      <InsightsPanel insights={compareInsights(columns, from)} />

      <Card title="Angle mix" subtitle="What each column's ads lead with">
        <PairedShares rows={pairedShares(columns, "angle")} label="Angle" columns={labels} />
      </Card>
      <Card title="Format mix">
        <PairedShares rows={pairedShares(columns, "format")} label="Format" columns={labels} />
      </Card>

      <Card title={`New ads per day, last ${WINDOW_DAYS} days`} subtitle="Same dates and same vertical scale in each">
        <div className={`grid gap-6 ${columns.length > 2 ? "lg:grid-cols-3" : "lg:grid-cols-2"}`}>
          {columns.map((c, i) => (
            <div key={c.label}>
              <h3 className="mb-3 text-sm font-medium">
                {c.label} · {stats[i].launchedInWindow} new ads
              </h3>
              <AdsByDayChart days={days[i]} max={dayMax} />
            </div>
          ))}
        </div>
      </Card>

      {columns.map((c) => (
        <Card key={c.label} title={`Longest-running ads: ${c.label}`} subtitle={longestSubtitle(c)}>
          <LongestRunning ads={longestRunning(c.ads)} />
        </Card>
      ))}

      {withPages.length > 0 && (
        <Card
          title="Landing pages"
          subtitle={`Ads pointing at each page.${noPages.length ? ` ${listOf(noPages)} ${noPages.length === 1 ? "doesn't" : "don't"} publish landing pages.` : ""}`}
        >
          <div className="-mx-4 overflow-x-auto sm:mx-0">
            <table className="w-full min-w-[480px] text-left text-sm">
              <thead className="border-b border-line text-xs text-muted">
                <tr>
                  <th className="py-2 pl-4 pr-3 font-medium sm:pl-0">Page</th>
                  {withPages.map((c, i) => (
                    <th key={c.label} className={`py-2 text-right font-medium ${lastCellClass(i, withPages.length)}`}>
                      {c.label} ads
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {pages.map((p) => (
                  <tr key={p.page} className="border-b border-line last:border-0">
                    <td className="py-2.5 pl-4 pr-3 sm:pl-0">
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="break-all text-series underline-offset-2 hover:underline"
                      >
                        {p.page}
                      </a>
                    </td>
                    {p.counts.map((n, i) => (
                      <td key={withPages[i].label} className={`py-2.5 text-right tabular-nums ${lastCellClass(i, withPages.length)}`}>
                        {n || "–"}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {oneOffs > 0 && (
            <p className="mt-3 text-xs text-muted">Plus {oneOffs} pages used by a single ad, listed on each tab.</p>
          )}
        </Card>
      )}
    </>
  );
}

