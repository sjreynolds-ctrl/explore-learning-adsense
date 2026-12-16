import { monthYear, shortDate, type DayCount } from "@/lib/analysis";

// A column chart of ads launched per day (or per week), built from plain divs. One series, so
// no legend: the card title names it. Hovering (or focusing) a column shows the
// date and count; a screen-reader table carries every value.

// Rounds the axis top up to a clean number (5, 10, 20, 25, 50, 100…).
function niceMax(value: number): number {
  if (value <= 5) return 5;
  const magnitude = 10 ** Math.floor(Math.log10(value));
  const step = [1, 2, 2.5, 5, 10].find((s) => s * magnitude >= value)!;
  return step * magnitude;
}

export function AdsByDayChart({
  days,
  unit = "day",
  max,
}: {
  days: DayCount[];
  unit?: "day" | "week"; // each entry is a day, or a week keyed by its Monday
  max?: number; // share one vertical scale across charts that sit side by side
}) {
  if (days.length === 0) return <p className="text-sm text-muted">No ads yet.</p>;

  const top = niceMax(max ?? Math.max(...days.map((d) => d.count)));
  const tip = (d: DayCount) => (unit === "week" ? `w/c ${shortDate(d.date, true)}` : shortDate(d.date));
  const axis = (d: DayCount) => (unit === "week" ? monthYear(d.date) : shortDate(d.date));
  const ticks = [top, top / 2, 0];
  // Label about one date in seven so the axis never crowds.
  const labelEvery = Math.max(1, Math.ceil(days.length / 6));

  return (
    <div>
      <div className="grid grid-cols-[2rem_1fr] gap-2">
        {/* Y axis */}
        <div className="relative h-48 text-right text-xs tabular-nums text-muted">
          {ticks.map((t) => (
            <span key={t} className="absolute right-0 -translate-y-1/2" style={{ top: `${100 - (t / top) * 100}%` }}>
              {t}
            </span>
          ))}
        </div>

        {/* Plot */}
        <div className="relative h-48">
          {ticks.map((t) => (
            <div
              key={t}
              aria-hidden
              className={`absolute inset-x-0 border-t ${t === 0 ? "border-muted/50" : "border-line"}`}
              style={{ top: `${100 - (t / top) * 100}%` }}
            />
          ))}
          <ul className="absolute inset-0 flex items-end gap-0.5" aria-hidden>
            {days.map((d) => (
              <li key={d.date} className="group relative flex h-full flex-1 items-end justify-center">
                {d.count > 0 && (
                  <span
                    className="w-full max-w-6 rounded-t-[4px] bg-series transition-opacity group-hover:opacity-75"
                    style={{ height: `${(d.count / top) * 100}%` }}
                  />
                )}
                <span className="pointer-events-none absolute bottom-full z-10 mb-1 hidden whitespace-nowrap rounded-md border border-line bg-surface px-2 py-1 text-xs text-ink shadow-sm group-hover:block">
                  {tip(d)}: {d.count} ad{d.count === 1 ? "" : "s"}
                </span>
              </li>
            ))}
          </ul>
        </div>

        {/* X axis */}
        <div />
        <div className="flex gap-0.5 text-xs text-muted" aria-hidden>
          {days.map((d, i) => (
            <span key={d.date} className="relative flex-1">
              {i % labelEvery === 0 && (
                <span className="absolute left-1/2 -translate-x-1/2 whitespace-nowrap">{axis(d)}</span>
              )}
            </span>
          ))}
        </div>
      </div>
      <p className="mt-6 text-xs text-muted">
        {unit === "week" ? "Week each ad started running" : "Date each ad started running"}. Vertical axis: number of ads.
      </p>

      <table className="sr-only">
        <caption>Ads added per {unit}</caption>
        <thead>
          <tr>
            <th>{unit === "week" ? "Week starting" : "Date"}</th>
            <th>Ads added</th>
          </tr>
        </thead>
        <tbody>
          {days.map((d) => (
            <tr key={d.date}>
              <td>{tip(d)}</td>
              <td>{d.count}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
