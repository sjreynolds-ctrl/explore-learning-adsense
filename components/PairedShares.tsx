import { capitalize } from "@/lib/analysis";
import type { PairedShare } from "@/lib/compare";

// One row per format or angle with a share bar for each column. Each column is a
// single series named by its header, so all use the same colour and need no legend.
function ShareBar({ share, count }: { share: number; count: number }) {
  return (
    <div className="flex items-center gap-2">
      <div className="h-2 flex-1 overflow-hidden rounded-full bg-track" aria-hidden>
        {count > 0 && <div className="h-full rounded-full bg-series" style={{ width: `${Math.max(share * 100, 1)}%` }} />}
      </div>
      <span className="w-20 shrink-0 text-right text-xs tabular-nums text-muted">
        {count > 0 ? `${Math.round(share * 100)}% (${count})` : "–"}
      </span>
    </div>
  );
}

export function PairedShares({ rows, label, columns }: { rows: PairedShare[]; label: string; columns: string[] }) {
  const width = columns.length > 2 ? "w-[24%]" : "w-[35%]";
  return (
    <div className="-mx-4 overflow-x-auto sm:mx-0">
      <table className={`w-full ${columns.length > 2 ? "min-w-[720px]" : "min-w-[520px]"} text-left text-sm`}>
        <thead className="border-b border-line text-xs text-muted">
          <tr>
            <th className="py-2 pl-4 pr-3 font-medium sm:pl-0">{label}</th>
            {columns.map((c, i) => (
              <th key={c} className={`${width} py-2 font-medium ${i === columns.length - 1 ? "pl-3 pr-4 sm:pr-0" : "px-3"}`}>
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.label} className="border-b border-line last:border-0">
              <td className="py-2.5 pl-4 pr-3 sm:pl-0">{capitalize(r.label)}</td>
              {r.shares.map((s, i) => (
                <td key={columns[i]} className={`py-2.5 ${i === columns.length - 1 ? "pl-3 pr-4 sm:pr-0" : "px-3"}`}>
                  <ShareBar share={s?.share ?? 0} count={s?.count ?? 0} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-3 px-4 text-xs text-muted sm:px-0">Share of each column&apos;s ads, number of ads in brackets.</p>
    </div>
  );
}
