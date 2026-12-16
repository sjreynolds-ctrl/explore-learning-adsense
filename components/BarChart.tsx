import { capitalize, type GroupStat } from "@/lib/analysis";

// A horizontal bar chart built from plain divs. One series, so no legend:
// the card title names what is measured. Each value is printed at the bar tip,
// and hovering a row shows a tooltip with the ad count.
export function BarChart({ data }: { data: GroupStat[] }) {
  const max = Math.max(...data.map((d) => d.avgDays), 1);

  return (
    <ul className="space-y-2.5">
      {data.map((d) => {
        const tooltip = `${capitalize(d.label)}: ${Math.round(d.avgDays)} days on average across ${d.count} ad${d.count === 1 ? "" : "s"}`;
        return (
          <li
            key={d.label}
            className="group relative grid grid-cols-[7.5rem_1fr] items-center gap-3 sm:grid-cols-[9rem_1fr]"
          >
            <span className="truncate text-sm">
              {capitalize(d.label)}
              <span className="ml-1 text-xs text-muted">({d.count})</span>
            </span>
            <span className="flex h-6 items-center gap-2">
              <span
                className="h-full min-w-1 rounded-r-[4px] bg-series transition-opacity group-hover:opacity-80"
                style={{ width: `${(d.avgDays / max) * 85}%` }}
              />
              <span className="text-sm tabular-nums">{Math.round(d.avgDays)}</span>
            </span>
            <span
              role="tooltip"
              className="pointer-events-none absolute -top-9 left-28 z-10 hidden whitespace-nowrap rounded-md border border-line bg-surface px-2 py-1 text-xs shadow-sm group-hover:block sm:left-36"
            >
              {tooltip}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
