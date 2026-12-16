// Pure functions that turn a list of ads into numbers and findings.
// No file or network access here, so these are easy to test and reuse.
import type { Ad, AdSource } from "./types";

export const SOURCE_LABEL: Record<AdSource, string> = { meta: "Meta", google: "Google", tiktok: "TikTok" };

// Where each channel's ads can be looked up, for headings and link text.
export const LIBRARY_NAME: Record<AdSource, string> = {
  meta: "Meta Ad Library",
  google: "Google Ads Transparency Centre",
  tiktok: "TikTok Commercial Content Library",
};

// days_running is our proxy for performance: advertisers keep winning ads on.
export const WINNER_DAYS = 90; // ran this long → likely a winner
export const QUICK_KILL_DAYS = 14; // switched off this fast → likely a loser
export const NEW_AD_DAYS = 30; // active but younger than this → too early to judge

export function median(values: number[]): number {
  if (values.length === 0) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
}

export interface GroupStat {
  label: string;
  count: number;
  avgDays: number;
}

// Average days running per group (e.g. per format), longest first.
export function averageDaysBy(ads: Ad[], key: "format" | "angle"): GroupStat[] {
  const groups = new Map<string, number[]>();
  for (const ad of ads) {
    const days = groups.get(ad[key]) ?? [];
    days.push(ad.daysRunning);
    groups.set(ad[key], days);
  }
  return [...groups.entries()]
    .map(([label, days]) => ({
      label,
      count: days.length,
      avgDays: days.reduce((sum, d) => sum + d, 0) / days.length,
    }))
    .sort((a, b) => b.avgDays - a.avgDays);
}

export interface Summary {
  totalAds: number;
  activeAds: number;
  medianDays: number;
  topFormat: { label: string; count: number } | null;
}

export function summarize(ads: Ad[]): Summary {
  const formats = averageDaysBy(ads, "format").sort((a, b) => b.count - a.count);
  return {
    totalAds: ads.length,
    activeAds: ads.filter((ad) => ad.status === "Active").length,
    medianDays: median(ads.map((ad) => ad.daysRunning)),
    topFormat: formats[0] ? { label: formats[0].label, count: formats[0].count } : null,
  };
}

export interface Insight {
  headline: string;
  detail: string;
}

const isWinner = (ad: Ad) => ad.daysRunning >= WINNER_DAYS;
const isQuickKill = (ad: Ad) => ad.status === "Inactive" && ad.daysRunning <= QUICK_KILL_DAYS;

const days = (n: number) => `${Math.round(n)} day${Math.round(n) === 1 ? "" : "s"}`;
const pct = (part: number, whole: number) => `${Math.round((part / whole) * 100)}%`;

function listOf(items: string[]): string {
  if (items.length <= 1) return items.join("");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

function unique(values: string[]): string[] {
  return [...new Set(values)];
}

// Most common value in a list, with how often it appears.
function mostCommon(values: string[]): { value: string; count: number } {
  const counts = new Map<string, number>();
  for (const v of values) counts.set(v, (counts.get(v) ?? 0) + 1);
  const [value, count] = [...counts.entries()].sort((a, b) => b[1] - a[1])[0];
  return { value, count };
}

// Each finding is computed from the data and returns null when it doesn't apply,
// so the panel only shows statements the current data actually supports.

function formatGap(ads: Ad[]): Insight | null {
  const formats = averageDaysBy(ads, "format").filter((g) => g.count >= 2);
  if (formats.length < 2) return null;
  const best = formats[0];
  const worst = formats[formats.length - 1];
  const ratio = best.avgDays / Math.max(worst.avgDays, 1);
  return {
    headline: `${capitalize(best.label)} ads run longest`,
    detail: `${capitalize(best.label)} ads have run ${days(best.avgDays)} on average across ${best.count} ads, ${ratio.toFixed(1)}× longer than ${worst.label} ads (${days(worst.avgDays)}).`,
  };
}

function winners(ads: Ad[]): Insight | null {
  const won = ads.filter(isWinner);
  if (won.length === 0) return null;
  const format = mostCommon(won.map((ad) => ad.format));
  const stillActive = won.filter((ad) => ad.status === "Active").length;
  return {
    headline: `${won.length} likely winner${won.length === 1 ? "" : "s"} (${WINNER_DAYS}+ days)`,
    detail: `${format.count} of ${won.length} are ${format.value}, and ${stillActive === won.length ? "all" : stillActive} are still active. Winning angles: ${listOf(unique(won.map((ad) => ad.angle)))}.`,
  };
}

function reachConcentration(ads: Ad[]): Insight | null {
  const won = ads.filter(isWinner);
  const total = ads.reduce((sum, ad) => sum + ad.euTotalReach, 0);
  if (won.length === 0 || total === 0) return null;
  const wonReach = won.reduce((sum, ad) => sum + ad.euTotalReach, 0);
  return {
    headline: `Winners drive ${pct(wonReach, total)} of EU reach`,
    detail: `The ${won.length} ads running ${WINNER_DAYS}+ days are ${pct(won.length, ads.length)} of all ads but account for ${pct(wonReach, total)} of total EU reach, so budget appears concentrated behind them.`,
  };
}

function quickKills(ads: Ad[]): Insight | null {
  const killed = ads.filter(isQuickKill);
  if (killed.length === 0) return null;
  // A format where every ad was killed fast is a stronger signal than a single angle.
  const deadFormats = averageDaysBy(ads, "format")
    .filter((g) => g.count >= 2)
    .filter((g) => ads.filter((ad) => ad.format === g.label).every(isQuickKill))
    .map((g) => g.label);
  const formatNote = deadFormats.length
    ? ` Every ${listOf(deadFormats)} ad ended this way.`
    : "";
  return {
    headline: `${killed.length} ad${killed.length === 1 ? " was" : "s were"} switched off within ${QUICK_KILL_DAYS} days`,
    detail: `Angles tested and dropped: ${listOf(unique(killed.map((ad) => ad.angle)))}.${formatNote}`,
  };
}

function newTests(ads: Ad[]): Insight | null {
  const fresh = ads.filter((ad) => ad.status === "Active" && ad.daysRunning < NEW_AD_DAYS);
  if (fresh.length === 0) return null;
  const provenAngles = new Set(ads.filter(isWinner).map((ad) => ad.angle));
  const reusing = fresh.filter((ad) => provenAngles.has(ad.angle)).length;
  const freshAngles = listOf(unique(fresh.map((ad) => ad.angle)));
  const angleNote =
    provenAngles.size === 0
      ? `no angle has a ${WINNER_DAYS}+ day winner yet. Angles in test: ${freshAngles}`
      : reusing === fresh.length
        ? `all reuse an angle that already has a long-running winner (${freshAngles})`
        : `${reusing} of ${fresh.length} reuse an angle that already has a long-running winner (${freshAngles})`;
  return {
    headline: `${fresh.length} new ad${fresh.length === 1 ? "" : "s"} still being tested`,
    detail: `${fresh.length === 1 ? "It is" : "They are"} under ${NEW_AD_DAYS} days old, so it's too early to judge, and ${angleNote}.`,
  };
}

export function computeInsights(ads: Ad[]): Insight[] {
  return [formatGap, winners, reachConcentration, quickKills, newTests]
    .map((fn) => fn(ads))
    .filter((i): i is Insight => i !== null)
    .slice(0, 5);
}

export function capitalize(s: string): string {
  return s.charAt(0).toUpperCase() + s.slice(1);
}

export interface LandingPageStat {
  page: string; // host + path, without tracking parameters
  url: string; // one full example URL, for the link
  adCount: number;
  activeCount: number;
  longestDays: number;
  formats: string[];
  angles: string[];
  utmSources: string[]; // utm_source values seen on links to this page
}

// Splits a landing page URL into the page itself and its utm_source, if any.
// Tracking parameters differ per ad, so we group on host + path only.
function parseLandingPage(raw: string): { page: string; utmSource: string | null } | null {
  try {
    const url = new URL(raw);
    const pathname = url.pathname.replace(/\/+$/, "");
    return {
      page: `${url.hostname.replace(/^www\./, "")}${pathname}`,
      utmSource: url.searchParams.get("utm_source"),
    };
  } catch {
    return null;
  }
}

// One row per landing page, most-used first.
export function landingPages(ads: Ad[]): LandingPageStat[] {
  const groups = new Map<string, { url: string; ads: Ad[]; utm: string[] }>();
  for (const ad of ads) {
    const parsed = parseLandingPage(ad.landingPage);
    if (!parsed) continue;
    const group = groups.get(parsed.page) ?? { url: ad.landingPage, ads: [], utm: [] };
    group.ads.push(ad);
    if (parsed.utmSource) group.utm.push(parsed.utmSource);
    groups.set(parsed.page, group);
  }
  return [...groups.entries()]
    .map(([page, g]) => ({
      page,
      url: g.url,
      adCount: g.ads.length,
      activeCount: g.ads.filter((ad) => ad.status === "Active").length,
      longestDays: Math.max(...g.ads.map((ad) => ad.daysRunning)),
      formats: unique(g.ads.map((ad) => ad.format)).sort(),
      angles: unique(g.ads.map((ad) => ad.angle)).sort(),
      utmSources: unique(g.utm).sort(),
    }))
    .sort((a, b) => b.adCount - a.adCount || b.longestDays - a.longestDays);
}

// Public URL of an ad's thumbnail, or null if we haven't saved one.
export function thumbnailUrl(ad: Ad): string | null {
  return ad.creative ? `/ads/${ad.creative}.jpg` : null;
}

// The ad's own public page (plays videos, shows all versions): its ad_url if the
// CSV gives one (Google), otherwise the Meta Ad Library page for its id.
export function adLibraryUrl(ad: Ad): string {
  return ad.adUrl ?? `https://www.facebook.com/ads/library/?id=${ad.id}`;
}

// The longest-running ads, one per creative so the same image doesn't repeat.
export function longestRunning(ads: Ad[], count = 5): Ad[] {
  const seen = new Set<string>();
  const picked: Ad[] = [];
  const sorted = [...ads].sort(
    (a, b) => b.daysRunning - a.daysRunning || a.launchDate.localeCompare(b.launchDate),
  );
  for (const ad of sorted) {
    const key = ad.creative ?? ad.id;
    if (seen.has(key)) continue;
    seen.add(key);
    picked.push(ad);
    if (picked.length === count) break;
  }
  return picked;
}

export interface DayCount {
  date: string; // ISO date
  count: number;
}

// Ads launched per day, including empty days. By default runs from the first
// launch to the last; pass from/to (ISO dates) to fix the range, e.g. to line up two channels.
export function adsByDay(ads: Ad[], from?: string, to?: string): DayCount[] {
  const counts = new Map<string, number>();
  for (const ad of ads) counts.set(ad.launchDate, (counts.get(ad.launchDate) ?? 0) + 1);
  const dates = [...counts.keys()].sort();
  const start = from ?? dates[0];
  const end = to ?? dates[dates.length - 1];
  if (!start || !end) return [];
  const days: DayCount[] = [];
  const day = new Date(`${start}T00:00:00Z`);
  const last = new Date(`${end}T00:00:00Z`);
  for (; day <= last; day.setUTCDate(day.getUTCDate() + 1)) {
    const iso = day.toISOString().slice(0, 10);
    days.push({ date: iso, count: counts.get(iso) ?? 0 });
  }
  return days;
}

// Same as adsByDay but summed per week (keyed by the Monday), for launches spread
// over months, where daily columns would be too thin to read.
export function adsByWeek(ads: Ad[]): DayCount[] {
  const weeks = new Map<string, number>();
  for (const d of adsByDay(ads)) {
    const date = new Date(`${d.date}T00:00:00Z`);
    date.setUTCDate(date.getUTCDate() - ((date.getUTCDay() + 6) % 7));
    const monday = date.toISOString().slice(0, 10);
    weeks.set(monday, (weeks.get(monday) ?? 0) + d.count);
  }
  return [...weeks.entries()].map(([date, count]) => ({ date, count }));
}

export interface Share {
  label: string;
  count: number;
  share: number; // 0–1 of all ads
}

// How the ads split across formats or angles, biggest first.
export function shareBy(ads: Ad[], key: "format" | "angle"): Share[] {
  return averageDaysBy(ads, key)
    .map((g) => ({ label: g.label, count: g.count, share: ads.length ? g.count / ads.length : 0 }))
    .sort((a, b) => b.count - a.count);
}

export interface CreativeStat {
  key: string;
  example: Ad; // the longest-running ad using this creative
  adCount: number;
  activeCount: number;
  longestDays: number;
  angles: string[];
}

// One entry per distinct creative, longest-running first.
export function creatives(ads: Ad[]): CreativeStat[] {
  const groups = new Map<string, Ad[]>();
  for (const ad of ads) {
    if (!ad.creative) continue;
    groups.set(ad.creative, [...(groups.get(ad.creative) ?? []), ad]);
  }
  return [...groups.entries()]
    .map(([key, group]) => {
      const example = longestRunning(group, 1)[0];
      return {
        key,
        example,
        adCount: group.length,
        activeCount: group.filter((ad) => ad.status === "Active").length,
        longestDays: example.daysRunning,
        angles: unique(group.map((ad) => ad.angle)).sort(),
      };
    })
    .sort((a, b) => b.longestDays - a.longestDays || b.adCount - a.adCount);
}

// "2026-10-21" → "21 Oct", or "21 Oct 2026" with withYear
export function shortDate(iso: string, withYear = false): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: withYear ? "numeric" : undefined,
    timeZone: "UTC",
  });
}

// "2026-10-21" → "Oct 2026", for axes that span months
export function monthYear(iso: string): string {
  return new Date(`${iso}T00:00:00Z`).toLocaleDateString("en-GB", {
    month: "short",
    year: "numeric",
    timeZone: "UTC",
  });
}
