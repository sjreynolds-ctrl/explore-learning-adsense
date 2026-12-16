import { capitalize, type Summary } from "@/lib/analysis";

export function SummaryTiles({ summary }: { summary: Summary }) {
  const tiles = [
    { label: "Total ads", value: String(summary.totalAds) },
    {
      label: "Active ads",
      value: String(summary.activeAds),
      note: `${summary.totalAds - summary.activeAds} inactive`,
    },
    { label: "Median days running", value: String(summary.medianDays) },
    {
      label: "Most-used format",
      value: summary.topFormat ? capitalize(summary.topFormat.label) : "–",
      note: summary.topFormat ? `${summary.topFormat.count} ads` : undefined,
    },
  ];

  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {tiles.map((tile) => (
        <div key={tile.label} className="rounded-2xl border border-line bg-surface p-4 shadow-[0_1px_2px_rgba(33,49,60,0.04)]">
          <p className="text-sm font-semibold text-muted">{tile.label}</p>
          <p className="mt-1 text-2xl font-extrabold text-series sm:text-3xl">{tile.value}</p>
          {tile.note && <p className="mt-0.5 text-xs text-muted">{tile.note}</p>}
        </div>
      ))}
    </div>
  );
}
