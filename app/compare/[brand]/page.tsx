// One advertiser's channels side by side, e.g. /compare/myedspace (Meta vs Google)
// or /compare/nous (Meta vs Google vs TikTok). Built at build time from the CSVs.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { collectedOn, getAds, noteFor, getBrands, getComparisons, getSplits } from "@/lib/ads-source";
import { LIBRARY_NAME, shortDate, SOURCE_LABEL } from "@/lib/analysis";
import { listOf, WINDOW_DAYS, windowStart, type Column } from "@/lib/compare";
import { BrandNav } from "@/components/BrandNav";
import { ComparisonView } from "@/components/ComparisonView";

type Props = { params: Promise<{ brand: string }> };

export async function generateStaticParams() {
  return (await getComparisons()).map((c) => ({ brand: c.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand } = await params;
  const match = (await getComparisons()).find((c) => c.slug === brand);
  return { title: match ? `${match.name} · Explore Learning Ad Review` : "Explore Learning Ad Review" };
}

export default async function ComparePage({ params }: Props) {
  const { brand } = await params;
  const comparisons = await getComparisons();
  const current = comparisons.find((c) => c.slug === brand);
  if (!current) notFound();

  const [brands, splits] = await Promise.all([getBrands(), getSplits()]);
  const columns: Column[] = await Promise.all(
    current.channels.map(async (c) => ({ label: SOURCE_LABEL[c.source], ads: await getAds(c.slug) })),
  );
  // Channels are collected together; use the latest date if they differ.
  const dates = await Promise.all(current.channels.map((c) => collectedOn(c.slug)));
  const asOf = dates.reduce((a, b) => (a > b ? a : b));
  const from = windowStart(asOf);
  const to = asOf.toISOString().slice(0, 10);

  // The collection window: every file lists ads shown on or after its earliest "last shown" date.
  const since = columns.flatMap((c) => c.ads.map((a) => a.endDate ?? to)).sort()[0] ?? from;
  const counts = listOf(columns.map((c) => `${c.ads.length} on ${c.label}`));
  const notes = (await Promise.all(current.channels.map((c) => noteFor(c.slug)))).filter(Boolean);
  const libraries = listOf(current.channels.map((c) => LIBRARY_NAME[c.source]));

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-10">
      <header className="space-y-4">
        <BrandNav brands={brands} comparisons={comparisons} splits={splits} current={`compare/${brand}`} />
        <div>
          <p className="text-sm text-muted">
            {libraries} · collected {shortDate(to, true)}; live ads counted to that date
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{current.name}</h1>
          <p className="mt-2 max-w-3xl text-sm text-muted">
            UK ads shown since {shortDate(since, true)}: {counts}. Each library lists ads shown in that period
            however long ago they launched, so rows about new ads (last {WINDOW_DAYS} days) are the like-for-like
            comparison.
          </p>
          {notes.map((n) => (
            <p key={n} className="mt-2 max-w-3xl text-sm text-muted">
              {n}
            </p>
          ))}
        </div>
      </header>

      <ComparisonView
        columns={columns}
        from={from}
        to={to}
        longestSubtitle={(c) => {
          const source = current.channels[columns.indexOf(c)].source;
          return `Click to open in the ${LIBRARY_NAME[source]}.`;
        }}
      />
    </main>
  );
}
