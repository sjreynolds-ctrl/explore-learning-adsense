// The home page: the Explore Learning paid ads summary, with the brand nav underneath to open each tab.
// Written content, so the figures below are typed in from the collection rather than computed from the CSVs.
import Link from "next/link";
import { getBrands, getComparisons, getSplits } from "@/lib/ads-source";
import { BrandNav } from "@/components/BrandNav";
import { Card } from "@/components/Card";
import { COMPETITORS_REVIEW } from "@/lib/reviews";

// Written from the 15–16 Dec 2026 collection (ads shown in the UK from 16 Sep to 15 Dec 2026).
const tiles: { label: string; value: string; note: string }[] = [
  {
    label: "Explore Learning ads, last 90 days",
    value: "Google 284 · Meta 105 · TikTok 256",
    note: "Live at collection: 65 on Google, 18 Meta ad cards and 6 on TikTok.",
  },
  {
    label: "Current offer",
    value: "Free tuition in December, pay from January",
    note: "Runs on Meta (10 live) and Google search (10 live). No competitor is running a comparable seasonal offer.",
  },
  {
    label: "Competitors' live ads (Google · Meta)",
    value: "MyTutor 257 · 10, Kumon 37 · 136",
    note: "Atom Learning 4 · 0. Third Space Learning has no Google or Meta ads in the UK, and no competitor has UK TikTok ads. Meta counts are ad cards, which can group several similar ads.",
  },
];

const findings: { lead: string; rest: string }[] = [
  {
    lead: "Explore Learning is the only brand active on all three channels.",
    rest: "It ran 284 Google ads, 105 Meta ad cards and 256 TikTok ads in 90 days. Kumon and MyTutor are on Google and Meta only, with no UK TikTok ads; Atom Learning runs a handful of Google search ads; Third Space Learning runs none.",
  },
  {
    lead: "Its December message is a clear, time-bound offer.",
    rest: "“Free maths & English tuition in December” with “start paying in January” leads the live Meta ads, and “Start Paying in January” and “No Joining Fee” appear in live search ads. Most Meta ads back it with a proof point: children average 21 months' progress in a year.",
  },
  {
    lead: "TikTok is being used for rapid testing, not scale.",
    rest: "Of the 256 TikTok ads, the median ran for 1 day and 247 reached fewer than 1,000 people; only 6 were live on 15 Dec. November was the busiest month (116 launches). TikTok's library shows no copy, so the creative can't be compared here.",
  },
  {
    lead: "SEND support is a message only Explore Learning owns.",
    rest: "30 Google ads and 8 Meta ad cards talk about SEND, autism, ADHD or dyslexia, and four of those Meta cards are live. Across Kumon, MyTutor and Atom Learning there is one passing mention.",
  },
  {
    lead: "Competitors split the market by age and price.",
    rest: "MyTutor is almost entirely GCSE and A-level online tutoring on Google, led on price: “40% cheaper than local tuition” (35 live) and tutors from £25 a lesson. Kumon sells the free assessment and “from £2.30 a day”, with emotional Meta video (“Special Kind of Joy”, 77 live cards) copied across local centres. Atom Learning's few ads are GCSE and KS3 revision, not 11+.",
  },
  {
    lead: "11+ is a quieter theme than it was.",
    rest: "60 Google ads mention 11 Plus, but only 10 are live, and just 1 of 12 Meta ad cards on the topic is still running. The 11+ exam season has passed, so this is likely seasonal.",
  },
];

const actions: string[] = [
  "Carry the December offer into a clear January message before it expires, since it's the strongest differentiator in the market right now and no competitor has an equivalent.",
  "Review TikTok results: with most ads running one day at under 1,000 reach, pick the few winners and give them budget and time, or the channel won't produce learnings at this scale.",
  "Lean into SEND. It's a distinct message that competitors don't use; test it on TikTok and in more Google ad groups.",
  "Answer MyTutor on price for older children: its “40% cheaper than local tuition” runs in 35 live search ads and positions in-centre tuition as the expensive option.",
  "Plan the 11+ push early: only 10 of 60 11+ search ads and 1 Meta ad are live, so the topic is currently left to competitors and organic search.",
];

export default async function HomePage() {
  const [brands, comparisons, splits] = await Promise.all([getBrands(), getComparisons(), getSplits()]);

  return (
    <main className="mx-auto max-w-6xl space-y-4 px-4 py-6 sm:space-y-6 sm:px-6 sm:py-10">
      <header className="space-y-4">
        <div>
          <p className="text-sm text-muted">Google, Meta and TikTok ad libraries (UK) · 16 Sep – 15 Dec 2026</p>
          <h1 className="mt-1 text-2xl font-extrabold tracking-tight sm:text-3xl">Explore Learning paid ads review</h1>
          <p className="mt-2 max-w-3xl text-sm text-muted">
            An outside-in view of Explore Learning&apos;s ads on Google, Meta and TikTok over the last 90 days, next to
            Kumon, Atom Learning, MyTutor and Third Space Learning, built from the public ad libraries. Those libraries don&apos;t show spend or results. Pick a tab to see the
            ads or read the{" "}
            <Link href={`/${COMPETITORS_REVIEW.slug}`} className="text-series underline-offset-2 hover:underline">
              competitor overview
            </Link>
            .
          </p>
        </div>
        <BrandNav brands={brands} comparisons={comparisons} splits={splits} />
      </header>

      {tiles.length > 0 && (
      <div className="grid gap-4 sm:gap-6 lg:grid-cols-3">
        {tiles.map((t) => (
          <Card key={t.label}>
            <p className="text-sm font-semibold text-muted">{t.label}</p>
            <p className="mt-1 text-xl font-extrabold text-series">{t.value}</p>
            <p className="mt-2 text-sm text-muted">{t.note}</p>
          </Card>
        ))}
      </div>
      )}

      {findings.length > 0 && (
      <Card title="What stands out">
        <ul className="list-disc space-y-3 pl-5 text-sm">
          {findings.map((c) => (
            <li key={c.lead}>
              <span className="font-medium">{c.lead}</span> {c.rest}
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

      <p className="text-xs text-muted">
        Not produced by or affiliated with Explore Learning or any brand shown. An ad counts as live if the library showed it
        within a day of collection. Ad copy is shown as read from the libraries.
      </p>
    </main>
  );
}
