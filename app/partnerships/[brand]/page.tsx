// One advertiser's Meta ads split in two, e.g. /partnerships/nous: ads run from
// the brand's own page against partnership ads run through creators' accounts.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { collectedOn, getAds, getBrands, getComparisons, getSplits } from "@/lib/ads-source";
import { shortDate } from "@/lib/analysis";
import { WINDOW_DAYS, windowStart, type Column } from "@/lib/compare";
import type { Ad } from "@/lib/types";
import { BrandNav } from "@/components/BrandNav";
import { Card } from "@/components/Card";
import { ComparisonView } from "@/components/ComparisonView";

type Props = { params: Promise<{ brand: string }> };

export async function generateStaticParams() {
  return (await getSplits()).map((s) => ({ brand: s.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand } = await params;
  const match = (await getSplits()).find((s) => s.slug === brand);
  return { title: match ? `${match.name} · Explore Learning Ad Review` : "Explore Learning Ad Review" };
}

interface CreatorRow {
  name: string;
  ads: number;
  active: number;
  creatives: number;
  longestDays: number;
  firstLaunch: string;
}

// One row per creator, most ads first.
function byCreator(ads: Ad[]): CreatorRow[] {
  const groups = new Map<string, Ad[]>();
  for (const ad of ads) if (ad.partner) groups.set(ad.partner, [...(groups.get(ad.partner) ?? []), ad]);
  return [...groups.entries()]
    .map(([name, list]) => ({
      name,
      ads: list.length,
      active: list.filter((ad) => ad.status === "Active").length,
      creatives: new Set(list.map((ad) => ad.creative ?? ad.id)).size,
      longestDays: Math.max(...list.map((ad) => ad.daysRunning)),
      firstLaunch: list.map((ad) => ad.launchDate).sort()[0],
    }))
    .sort((a, b) => b.ads - a.ads || b.longestDays - a.longestDays);
}

export default async function PartnershipsPage({ params }: Props) {
  const { brand } = await params;
  const splits = await getSplits();
  const current = splits.find((s) => s.slug === brand);
  if (!current) notFound();

  const [brands, comparisons, ads, asOf] = await Promise.all([
    getBrands(),
    getComparisons(),
    getAds(brand),
    collectedOn(brand),
  ]);
  const advertiser = current.meta.advertiser;
  const own = ads.filter((ad) => !ad.partner);
  const partner = ads.filter((ad) => ad.partner);
  const columns: Column[] = [
    { label: `${advertiser} page`, ads: own },
    { label: "Partnerships", ads: partner },
  ];
  const from = windowStart(asOf);
  const to = asOf.toISOString().slice(0, 10);
  const creators = byCreator(ads);
  const share = Math.round((partner.length / ads.length) * 100);

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-10">
      <header className="space-y-4">
        <BrandNav brands={brands} comparisons={comparisons} splits={splits} current={`partnerships/${brand}`} />
        <div>
          <p className="text-sm text-muted">
            Meta Ad Library · collected {shortDate(to, true)}; live ads counted to that date
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{current.name}</h1>
          <p className="mt-2 max-w-3xl text-sm text-muted">
            All {ads.length} UK Meta ads from the {advertiser} account: {own.length} run from {advertiser}&apos;s own
            page and {partner.length} ({share}%) partnership ads run through {creators.length} creators&apos;
            accounts, shown as &ldquo;Paid partnership with {advertiser}&rdquo;. Rows about new ads (last{" "}
            {WINDOW_DAYS} days) compare like for like.
          </p>
        </div>
      </header>

      <ComparisonView
        columns={columns}
        from={from}
        to={to}
        longestSubtitle={() => "One per creative. Click to open in the Meta Ad Library."}
      />

      <Card title="Partnership ads by creator" subtitle="Each creator account that ran ads for the brand">
        <div className="-mx-4 overflow-x-auto sm:mx-0">
          <table className="w-full min-w-[560px] text-left text-sm">
            <thead className="border-b border-line text-xs text-muted">
              <tr>
                <th className="py-2 pl-4 pr-3 font-medium sm:pl-0">Creator</th>
                <th className="px-3 py-2 text-right font-medium">Ads</th>
                <th className="px-3 py-2 text-right font-medium">Active</th>
                <th className="px-3 py-2 text-right font-medium">Creatives</th>
                <th className="px-3 py-2 text-right font-medium">Longest run</th>
                <th className="py-2 pl-3 pr-4 font-medium sm:pr-0">First launch</th>
              </tr>
            </thead>
            <tbody>
              {creators.map((c) => (
                <tr key={c.name} className="border-b border-line last:border-0">
                  <td className="py-2.5 pl-4 pr-3 font-medium sm:pl-0">{c.name}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{c.ads}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{c.active || "–"}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{c.creatives}</td>
                  <td className="px-3 py-2.5 text-right tabular-nums">{c.longestDays} day{c.longestDays === 1 ? "" : "s"}</td>
                  <td className="py-2.5 pl-3 pr-4 tabular-nums sm:pr-0">{shortDate(c.firstLaunch, true)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </main>
  );
}
