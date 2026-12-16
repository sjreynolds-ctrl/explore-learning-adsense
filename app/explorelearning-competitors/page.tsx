// Competitor overview: Explore Learning next to the tutoring brands it competes with for the same
// parents. The table is computed from the CSVs at build time; the findings are written from the collection.
import type { Metadata } from "next";
import Link from "next/link";
import { getAds, getBrands, getComparisons, getSplits } from "@/lib/ads-source";
import { BrandNav } from "@/components/BrandNav";
import { Card } from "@/components/Card";
import { BrandLogo } from "@/components/BrandLogo";
import { COMPETITORS_REVIEW } from "@/lib/reviews";
import type { Ad, Brand } from "@/lib/types";

export const metadata: Metadata = { title: `${COMPETITORS_REVIEW.label} · Explore Learning Ad Review` };

// Explore Learning first as the baseline, then the competitors.
const ROSTER: { advertiser: string; site: string; role: string; group?: string }[] = [
  { advertiser: "Explore Learning", site: "explorelearning.co.uk", role: "Maths and English tuition centres, ages 4–14" },
  { advertiser: "Kumon", site: "kumon.co.uk", role: "Maths and English study centres, worksheet method" },
  { advertiser: "Atom Learning", site: "atomlearning.com", role: "Online 11+ and KS2 learning platform" },
  { advertiser: "MyTutor", site: "mytutor.co.uk", role: "Online one-to-one tutoring" },
];

// Brands checked with no ads in either UK library.
const NO_ADS: { name: string; site: string; note: string }[] = [
  {
    name: "Third Space Learning",
    site: "thirdspacelearning.com",
    note: "No ads in the UK Google, Meta or TikTok libraries between 16 Sep and 15 Dec 2026. It sells mainly to schools rather than parents.",
  },
];

// Written from the 15–16 Dec 2026 collection.
const findings: [string, string][] = [
  [
    "Explore Learning is the broadest advertiser.",
    "It is the only brand on Google, Meta and TikTok (no competitor has UK TikTok ads in the window), and its live ads carry a seasonal offer: free tuition in December, paying from January. Its themes span local centres (including Google Maps listing ads for individual centres), SEND, 11+ and online 1:1 tuition.",
  ],
  [
    "MyTutor owns secondary-age search, on price.",
    "257 of its 280 Google ads are live, almost all GCSE and A-level online tutoring. It leads on price — “40% cheaper than local tuition” and tutors from £25 a lesson — and runs a 2026 brand video in several lengths on YouTube. Its Meta presence is small: 10 ad cards, all live since August or September.",
  ],
  [
    "Kumon is centre-led, emotional and assessment-driven.",
    "About 3,300 Meta ads in 90 days, mostly the same few videos (“Special Kind of Joy”, “One small success”) copied for each local study centre. Google sells the free assessment and “from £2.30 a day”, and a separate set of ads recruits franchisees (“Fancy a new career?”, up to £25,000 in support).",
  ],
  [
    "Atom Learning is barely advertising in paid search.",
    "Only 10 Google search ads in the window, 4 live, all for GCSE and KS3 revision (“Start revising for free”). None for 11+, its core product, and no Meta ads.",
  ],
  [
    "Nobody else talks about SEND.",
    "Explore Learning runs SEND, autism and ADHD messages on Google and Meta. Competitors mention it once between them.",
  ],
];

const actions: string[] = [
  "Defend primary-age search against Kumon's free assessment and £2.30-a-day price point with Explore Learning's own offer and the 21-months'-progress proof point.",
  "Don't chase MyTutor on GCSE price; compete on the in-centre experience and SEND support, which it doesn't offer.",
  "Watch Atom Learning: its low paid activity leaves 11+ search open now, but it could return quickly before exam season.",
];

const nice = (s: string) =>
  new Date(`${s}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

function top(values: string[], n: number): string {
  const counts = new Map<string, number>();
  for (const v of values) if (!v.startsWith("Unknown")) counts.set(v, (counts.get(v) ?? 0) + 1);
  return [...counts.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([v]) => v)
    .join(", ");
}

function channelStats(ads: Ad[] | null) {
  if (!ads) return null;
  const live = ads.filter((a) => a.status === "Active");
  const newest = ads.map((a) => a.launchDate).sort().at(-1) ?? null;
  return { total: ads.length, live: live.length, newest, angles: top(live.map((a) => a.angle), 2) };
}

async function adsFor(brands: Brand[], advertiser: string, source: Brand["source"]) {
  const b = brands.find((x) => x.advertiser === advertiser && x.source === source);
  return b ? { slug: b.slug, ads: await getAds(b.slug) } : null;
}

export default async function CompetitorsPage() {
  const [brands, comparisons, splits] = await Promise.all([getBrands(), getComparisons(), getSplits()]);
  const rows = await Promise.all(
    ROSTER.map(async (r) => {
      const [g, m, t] = await Promise.all([
        adsFor(brands, r.advertiser, "google"),
        adsFor(brands, r.advertiser, "meta"),
        adsFor(brands, r.advertiser, "tiktok"),
      ]);
      return {
        ...r,
        g,
        m,
        t,
        gs: channelStats(g?.ads ?? null),
        ms: channelStats(m?.ads ?? null),
        ts: channelStats(t?.ads ?? null),
      };
    }),
  );

  const cell = (s: ReturnType<typeof channelStats>, slug: string | undefined) =>
    s && slug ? (
      <Link href={`/${slug}`} className="font-semibold text-series underline-offset-2 hover:underline">
        {s.live} live of {s.total}
      </Link>
    ) : (
      <span className="text-muted">None</span>
    );

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-10">
      <header className="space-y-4">
        <BrandNav brands={brands} comparisons={comparisons} splits={splits} current={COMPETITORS_REVIEW.slug} />
        <div>
          <p className="text-sm text-muted">
            Google Ads Transparency Centre, Meta Ad Library and TikTok Commercial Content Library (UK)
          </p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">{COMPETITORS_REVIEW.label}</h1>
          <p className="mt-2 max-w-3xl text-sm text-muted">
            Explore Learning next to four brands selling tutoring to the same UK parents, and what each runs in paid
            media over the last 90 days. Each competitor with ads has its own tabs.
          </p>
        </div>
      </header>

      <Card title="Who's advertising" subtitle="Live means shown within a day of collection. Click a count to open that tab.">
        <div className="-mx-4 overflow-x-auto px-4">
          <table className="w-full min-w-[820px] text-left text-sm">
            <thead className="text-muted">
              <tr className="border-b border-line">
                <th className="py-2 pr-4 font-normal">Advertiser</th>
                <th className="py-2 pr-4 font-normal">Google ads</th>
                <th className="py-2 pr-4 font-normal">Newest Google ad</th>
                <th className="py-2 pr-4 font-normal">Main live angles (Google)</th>
                <th className="py-2 pr-4 font-normal">Meta ads</th>
                <th className="py-2 pr-4 font-normal">TikTok ads</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((r) => [
                r.group && (
                  <tr key={r.group}>
                    <td colSpan={6} className="pt-4 pb-1 text-xs font-medium uppercase tracking-wide text-muted">
                      {r.group}
                    </td>
                  </tr>
                ),
                <tr key={r.advertiser} className="border-b border-line align-top last:border-0">
                  <td className="py-2 pr-4">
                    <span className="flex items-start gap-2.5">
                      <BrandLogo advertiser={r.advertiser} size={28} className="mt-0.5" />
                      <span>
                        <span className="font-bold">{r.advertiser}</span>
                        <span className="block text-xs text-muted">
                          {r.site} · {r.role}
                        </span>
                      </span>
                    </span>
                  </td>
                  <td className="py-2 pr-4">{cell(r.gs, r.g?.slug)}</td>
                  <td className="py-2 pr-4">{r.gs?.newest ? nice(r.gs.newest) : "–"}</td>
                  <td className="py-2 pr-4">{r.gs?.angles || "–"}</td>
                  <td className="py-2 pr-4">{cell(r.ms, r.m?.slug)}</td>
                  <td className="py-2 pr-4">{cell(r.ts, r.t?.slug)}</td>
                </tr>,
              ])}
              {NO_ADS.length > 0 && (
              <tr>
                <td colSpan={6} className="pt-4 pb-1 text-xs font-medium uppercase tracking-wide text-muted">
                  No customer ads found
                </td>
              </tr>
              )}
              {NO_ADS.map((n) => (
                <tr key={n.name} className="border-b border-line align-top last:border-0">
                  <td className="py-2 pr-4">
                    <span className="flex items-start gap-2.5">
                      <BrandLogo advertiser={n.name} size={28} className="mt-0.5" />
                      <span>
                        <span className="font-bold">{n.name}</span>
                        <span className="block text-xs text-muted">{n.site}</span>
                      </span>
                    </span>
                  </td>
                  <td className="py-2 pr-4 text-muted" colSpan={5}>
                    {n.note}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>

      {findings.length > 0 && (
      <Card title="What stands out">
        <ul className="list-disc space-y-3 pl-5 text-sm">
          {findings.map(([lead, rest]) => (
            <li key={lead}>
              <span className="font-medium">{lead}</span> {rest}
            </li>
          ))}
        </ul>
      </Card>
      )}

      {actions.length > 0 && (
      <Card title="Worth acting on">
        <ol className="list-decimal space-y-2 pl-5 text-sm">
          {actions.map((a) => (
            <li key={a}>{a}</li>
          ))}
        </ol>
      </Card>
      )}

      <Card title="How this was collected">
        <ul className="list-disc space-y-2 pl-5 text-sm text-muted">
          <li>Google: every UK creative shown in the last 90 days for each advertiser account behind the domain. Days run are first to last shown.</li>
          <li>Meta: each brand&apos;s main UK Facebook page, ads shown in the last 90 days, active and inactive.</li>
          <li>TikTok: ads shown in the UK in the last 90 days. TikTok&apos;s library holds fewer details than Meta&apos;s, and has no landing pages.</li>
          <li>Live means shown within a day of collection; everything else is marked inactive with its last shown date. Collected 15–16 Dec 2026.</li>
          <li>Angles are assigned by keyword rules from each ad&apos;s headline, then its text. Spend and results aren&apos;t public.</li>
        </ul>
      </Card>
    </main>
  );
}
