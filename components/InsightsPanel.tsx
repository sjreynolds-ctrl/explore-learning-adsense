import type { Insight } from "@/lib/analysis";
import { Card } from "./Card";

export function InsightsPanel({ insights }: { insights: Insight[] }) {
  return (
    <Card
      title="Insights"
      subtitle="Computed from the data. Days running is used as a proxy for performance."
    >
      <ol className="space-y-3">
        {insights.map((insight, i) => (
          <li key={insight.headline} className="flex gap-3">
            <span className="mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full bg-track text-xs font-semibold text-muted">
              {i + 1}
            </span>
            <div>
              <p className="font-medium">{insight.headline}</p>
              <p className="text-sm text-muted">{insight.detail}</p>
            </div>
          </li>
        ))}
      </ol>
    </Card>
  );
}
