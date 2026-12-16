// One dashboard per brand, e.g. /myedspace. This is a server component: it runs
// at build time, reads the brand's CSV, computes everything, and ships finished
// HTML to the browser.
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { collectedOn, getAds, noteFor, getBrands, getComparisons, getSplits } from "@/lib/ads-source";
import {
  adsByDay,
  adsByWeek,
  averageDaysBy,
  computeInsights,
  creatives,
  landingPages,
  LIBRARY_NAME,
  longestRunning,
  shortDate,
  summarize,
} from "@/lib/analysis";
import { AdsByDayChart } from "@/components/AdsByDayChart";
import { AdsTable } from "@/components/AdsTable";
import { BarChart } from "@/components/BarChart";
import { BrandNav } from "@/components/BrandNav";
import { Card } from "@/components/Card";
import { CreativesGrid } from "@/components/CreativesGrid";
import { InsightsPanel } from "@/components/InsightsPanel";
import { LandingPages } from "@/components/LandingPages";
import { LongestRunning } from "@/components/LongestRunning";
import { SummaryTiles } from "@/components/SummaryTiles";
import { BrandLogo } from "@/components/BrandLogo";

type Props = { params: Promise<{ brand: string }> };

// Build one page per CSV in data/; any other URL is a 404.
export async function generateStaticParams() {
  const brands = await getBrands();
  return brands.map((b) => ({ brand: b.slug }));
}
export const dynamicParams = false;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { brand } = await params;
  const match = (await getBrands()).find((b) => b.slug === brand);
  return { title: match ? `${match.name} · Explore Learning Ad Review` : "Explore Learning Ad Review" };
}

export default async function BrandPage({ params }: Props) {
  const { brand } = await params;
  const brands = await getBrands();
  const current = brands.find((b) => b.slug === brand);
  if (!current) notFound();

  const ads = await getAds(brand);
  const comparisons = await getComparisons();
  const splits = await getSplits();
  const collected = await collectedOn(brand);
  const note = await noteFor(brand);
  const asOf = collected.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
  const library = LIBRARY_NAME[current.source];

  // Google lists every ad shown in a period, however old, so launches can span
  // years: switch to weekly columns when daily ones would be too thin to read.
  const daily = adsByDay(ads);
  const weekly = daily.length > 62;
  // The earliest "last shown" date: Google and TikTok ads in the file all ran on or after it.
  const shownSince = ads.map((ad) => ad.endDate ?? collected.toISOString().slice(0, 10)).sort()[0];

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-10">
      <header className="space-y-4">
        {brands.length > 1 && <BrandNav brands={brands} comparisons={comparisons} splits={splits} current={brand} />}
        <div>
          <p className="text-sm text-muted">
            {library} · collected {asOf}; live ads counted to that date
            {current.source !== "meta" &&
              shownSince &&
              ` · UK ads shown since ${shortDate(shownSince, true)}, days run from first to last shown`}
          </p>
          <h1 className="mt-1 flex items-center gap-3 text-2xl font-extrabold tracking-tight sm:text-3xl">
            <BrandLogo advertiser={current.advertiser} size={36} />
            {current.name}
          </h1>
          {note && <p className="mt-2 max-w-3xl text-sm text-muted">{note}</p>}
        </div>
      </header>

      <SummaryTiles summary={summarize(ads)} />

      <InsightsPanel insights={computeInsights(ads)} />

      <div className="grid gap-4 sm:gap-6 lg:grid-cols-2">
        <Card title="Average days running by format" subtitle="Number of ads in brackets">
          <BarChart data={averageDaysBy(ads, "format")} />
        </Card>
        <Card title="Average days running by angle" subtitle="Number of ads in brackets">
          <BarChart data={averageDaysBy(ads, "angle")} />
        </Card>
      </div>
      <p className="-mt-2 text-xs text-muted sm:-mt-4">
        Active ads are still running, so their days (and these averages) will keep growing.
      </p>

      <Card title="Longest-running ads" subtitle={`One per creative. Click to open in the ${library}.`}>
        <LongestRunning ads={longestRunning(ads)} />
      </Card>

      <Card title={weekly ? "Ads added per week" : "Ads added per day"}>
        <AdsByDayChart days={weekly ? adsByWeek(ads) : daily} unit={weekly ? "week" : "day"} />
      </Card>

      <Card
        title="Landing pages"
        subtitle={
          current.source === "google"
            ? "The web address shown in each ad, grouped by page. Google doesn't publish the final URL."
            : current.source === "tiktok"
              ? "TikTok's library doesn't publish landing pages."
              : "Where the ads send people, grouped by page"
        }
      >
        <LandingPages pages={landingPages(ads)} />
      </Card>

      <Card title="Creatives" subtitle="Each distinct image or video, longest-running first">
        <CreativesGrid items={creatives(ads)} />
      </Card>

      <Card title="All ads">
        <AdsTable ads={ads} />
      </Card>
    </main>
  );
}
