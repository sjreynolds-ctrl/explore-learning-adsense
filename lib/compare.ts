// Pure functions that compare groups of one advertiser's ads side by side: its
// channels (Meta, Google, TikTok), or its own Meta page against partnership ads.
// Like analysis.ts: no file or network access, just numbers and findings.
import {
  capitalize,
  landingPages,
  median,
  shareBy,
  WINNER_DAYS,
  type Insight,
  type Share,
} from "./analysis";
import type { Ad } from "./types";

export const WINDOW_DAYS = 30; // "new" means launched in the last 30 days, in every column

// One column of a comparison: a label ("Meta", "Partnerships") and its ads.
export interface Column {
  label: string;
  ads: Ad[];
}

export interface ChannelStats {
  inView: number; // every ad in the column
  launchedInWindow: number;
  launchedEarlier: number; // in view but launched before the window
  activeNow: number;
  newActive: number; // launched in the window and still running
  newMedianDays: number; // launched in the window: the like-for-like longevity measure
  longestDays: number;
  winners: number; // ran WINNER_DAYS or more
  topFormat: Share | null;
  topAngle: Share | null;
}

// ISO date `days` before asOf.
export function windowStart(asOf: Date, days = WINDOW_DAYS): string {
  const d = new Date(asOf);
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

export function channelStats(ads: Ad[], from: string): ChannelStats {
  const fresh = ads.filter((ad) => ad.launchDate >= from);
  return {
    inView: ads.length,
    launchedInWindow: fresh.length,
    launchedEarlier: ads.length - fresh.length,
    activeNow: ads.filter((ad) => ad.status === "Active").length,
    newActive: fresh.filter((ad) => ad.status === "Active").length,
    newMedianDays: median(fresh.map((ad) => ad.daysRunning)),
    longestDays: Math.max(0, ...ads.map((ad) => ad.daysRunning)),
    winners: ads.filter((ad) => ad.daysRunning >= WINNER_DAYS).length,
    topFormat: shareBy(ads, "format")[0] ?? null,
    topAngle: shareBy(ads, "angle")[0] ?? null,
  };
}

export interface PairedShare {
  label: string;
  shares: (Share | null)[]; // one per column, null where the column never uses it
}

// Every format or angle used in any column, with its share in each, biggest overall first.
export function pairedShares(columns: Column[], key: "format" | "angle"): PairedShare[] {
  const perColumn = columns.map((c) => shareBy(c.ads, key));
  const labels = [...new Set(perColumn.flat().map((s) => s.label))];
  const total = (r: PairedShare) => r.shares.reduce((sum, s) => sum + (s?.share ?? 0), 0);
  return labels
    .map((label) => ({ label, shares: perColumn.map((shares) => shares.find((s) => s.label === label) ?? null) }))
    .sort((a, b) => total(b) - total(a));
}

export interface PairedPage {
  page: string;
  url: string;
  counts: number[]; // ads pointing at the page, one per column
}

// Landing pages across all columns, with how many ads in each point at them.
export function pairedPages(columns: Column[]): PairedPage[] {
  const perColumn = columns.map((c) => landingPages(c.ads));
  const pages = [...new Set(perColumn.flat().map((p) => p.page))];
  return pages
    .map((page) => {
      const found = perColumn.map((list) => list.find((p) => p.page === page));
      return { page, url: found.find(Boolean)!.url, counts: found.map((p) => p?.adCount ?? 0) };
    })
    .sort((a, b) => b.counts.reduce((s, n) => s + n, 0) - a.counts.reduce((s, n) => s + n, 0));
}

const pct = (share: number) => `${Math.round(share * 100)}%`;
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function listOf(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

// "Meta, Google and TikTok" style lists of "<value> on <label>".
const perColumnList = (columns: Column[], values: (string | number)[]) =>
  listOf(columns.map((c, i) => `${values[i]} on ${c.label}`));

// Findings computed from every column. Each is skipped when the data doesn't support it.
export function compareInsights(columns: Column[], from: string): Insight[] {
  const stats = columns.map((c) => channelStats(c.ads, from));
  const out: Insight[] = [];
  const two = columns.length === 2;

  // 1. Where new creative is being launched.
  const launched = stats.map((s) => s.launchedInWindow);
  if (launched.some((n) => n > 0)) {
    const order = columns.map((_, i) => i).sort((a, b) => launched[b] - launched[a]);
    const [busy, next] = [order[0], order[1]];
    const ratio = launched[next] > 0 ? Math.round(launched[busy] / launched[next]) : 0;
    // Only say a column "mostly runs older ads" when most of its ads in view really are older.
    const quiet = order.slice(1).filter((i) => stats[i].launchedEarlier > stats[i].launchedInWindow).map((i) => columns[i].label);
    const quietNote = quiet.length ? ` ${listOf(quiet)} ${quiet.length === 1 ? "mostly runs" : "mostly run"} ads that were already live.` : "";
    out.push({
      headline: `${columns[busy].label} is where new ads are launched`,
      detail: `${perColumnList(columns, launched.map((n) => plural(n, "new ad")))} in the last ${WINDOW_DAYS} days${ratio > 1 ? `, about ${ratio}× more on ${columns[busy].label} than ${columns[next].label}` : ""}.${quietNote}`,
    });
  }

  // 2. How long new ads stay on: only ads launched in the window are compared,
  // because columns differ in how far back they list older ads.
  if (stats.every((s) => s.launchedInWindow > 0)) {
    const kept = stats.map((s) => s.newActive / s.launchedInWindow);
    const best = kept.indexOf(Math.max(...kept));
    const older = columns
      .map((c, i) => (stats[i].launchedEarlier > 0 ? `${c.label} also still shows ${plural(stats[i].launchedEarlier, "older ad")}, the longest running ${stats[i].longestDays} days (${stats[i].winners} at ${WINNER_DAYS}+ days)` : null))
      .filter(Boolean);
    out.push({
      headline: `${columns[best].label} keeps more of its new ads running`,
      detail: `Of ads launched in the last ${WINDOW_DAYS} days, ${perColumnList(columns, kept.map(pct))} are still live.${older.length ? ` ${older.join("; ")}.` : ""}`,
    });
  }

  // 3. Format.
  if (stats.every((s) => s.topFormat)) {
    const formats = stats.map((s) => s.topFormat!);
    out.push({
      headline: two
        ? `${capitalize(formats[0].label)}-led on ${columns[0].label}, ${formats[1].label}-led on ${columns[1].label}`
        : `Lead formats: ${perColumnList(columns, formats.map((f) => f.label))}`,
      detail: `${listOf(columns.map((c, i) => `${pct(formats[i].share)} of ${c.label} ads are ${formats[i].label}`))}.`,
    });
  }

  // 4. Messaging: what each column leans on, and what only one uses.
  const angles = pairedShares(columns, "angle");
  if (stats.every((s) => s.topAngle)) {
    const tops = stats.map((s) => s.topAngle!);
    const named = angles.filter((a) => !a.label.startsWith("Unknown"));
    const shared = named.filter((a) => a.shares.every(Boolean)).map((a) => a.label);
    const only = columns
      .map((c, i) => {
        const mine = named.filter((a) => a.shares[i] && a.shares.filter(Boolean).length === 1).map((a) => a.label);
        return mine.length ? `Only on ${c.label}: ${listOf(mine)}.` : "";
      })
      .filter(Boolean);
    const same = tops.every((t) => t.label === tops[0].label);
    out.push({
      headline: same
        ? `Same lead message everywhere: ${tops[0].label}`
        : `Different lead messages: ${perColumnList(columns, tops.map((t) => t.label))}`,
      detail: `${listOf(columns.map((c, i) => `${tops[i].label} is ${pct(tops[i].share)} of ${c.label} ads`))}. ${[shared.length ? `${columns.length === 2 ? "Both" : "All"} use ${listOf(shared)}.` : "", ...only].filter(Boolean).join(" ")}`,
    });
  }

  // 5. Landing pages, for columns that publish them (TikTok doesn't).
  const pages = columns.map((c) => landingPages(c.ads));
  const withPages = columns.map((_, i) => i).filter((i) => pages[i].length > 0);
  if (withPages.length >= 2) {
    const [a, b] = withPages;
    const top = pages[a][0];
    const overlap = pages[a].filter((p) => pages[b].some((q) => q.page === p.page)).length;
    const googleNote = columns.some((c) => c.ads[0]?.source === "google")
      ? " Google only publishes the path shown in the ad, so the real destinations may overlap more."
      : "";
    out.push({
      headline: `${columns[a].label} funnels to ${plural(pages[a].length, "page")}; ${columns[b].label} uses ${plural(pages[b].length, "page")}`,
      detail: `${pct(top.adCount / columns[a].ads.length)} of ${columns[a].label} ads go to ${top.page}, and ${overlap === 0 ? "none" : overlap} of its pages ${overlap === 1 ? "is" : "are"} also used on ${columns[b].label}.${googleNote}`,
    });
  }

  return out;
}
