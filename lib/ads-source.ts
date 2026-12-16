// The single place that knows WHERE ad data comes from.
//
// Today: reads one CSV per brand and channel from data/ (e.g. data/myedspace.csv
// for Meta, data/myedspace-google.csv for Google, data/nous-tiktok.csv for TikTok). Files starting with "_" (like
// data/_template.csv) are ignored. Because the pages
// are statically rendered, this runs once at build time (`npm run build`).
//
// To switch to the Meta Ad Library API later, replace the body of getBrands() /
// getAds() with a fetch to https://graph.facebook.com/<version>/ads_archive and
// map each result into the `Ad` shape. Nothing else in the app needs to change.
import { promises as fs } from "node:fs";
import path from "node:path";
import Papa from "papaparse";
import { SOURCE_LABEL } from "./analysis";
import type { Ad, AdSource, AdStatus, Brand, Comparison, Split } from "./types";

const DATA_DIR = path.join(process.cwd(), "data");

export const FORMATS = ["video", "image", "carousel", "text"];
const SOURCES: AdSource[] = ["meta", "google", "tiktok"];

// Column names exactly as they appear in the CSV header.
interface CsvRow {
  ad_id: string;
  advertiser: string;
  launch_date: string;
  end_date: string;
  status: string;
  format: string;
  angle: string;
  primary_text: string;
  headline: string;
  cta: string;
  platforms: string;
  variant_count: string;
  eu_total_reach: string;
  landing_page: string;
  creative?: string; // optional: id of the thumbnail in public/ads/
  source?: string; // optional: meta (default), google or tiktok
  ad_url?: string; // optional: the ad's public page; Meta ads default to the Ad Library
  partner?: string; // optional: Meta partnership ads, the creator account that ran it
}

const DAY_MS = 24 * 60 * 60 * 1000;
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

function parseDate(value: string): Date | null {
  if (!ISO_DATE.test(value)) return null;
  const date = new Date(`${value}T00:00:00Z`);
  return Number.isNaN(date.getTime()) ? null : date;
}

// Today's date at midnight UTC: the "as of" date for active ads' day counts.
export function today(): Date {
  return new Date(`${new Date().toISOString().slice(0, 10)}T00:00:00Z`);
}

// The date a file was collected (data/_collected.json). Active ads stop counting
// here: the library only told us they were live on that day, not afterwards.
// Files without an entry fall back to today, so brand-new data still works.
let collected: Record<string, string> | null = null;
export async function collectedOn(slug: string): Promise<Date> {
  if (!collected) {
    try {
      collected = JSON.parse(await fs.readFile(path.join(DATA_DIR, "_collected.json"), "utf8"));
    } catch {
      collected = {};
    }
  }
  const value = collected?.[slug];
  const date = value ? parseDate(value) : null;
  if (value && !date) throw new Error(`data/_collected.json: "${slug}" date "${value}" is not YYYY-MM-DD`);
  return date ?? today();
}

// A caveat about a file (data/_notes.json), e.g. that it's only a partial sample.
let notes: Record<string, string> | null = null;
export async function noteFor(slug: string): Promise<string | null> {
  if (!notes) {
    try {
      notes = JSON.parse(await fs.readFile(path.join(DATA_DIR, "_notes.json"), "utf8"));
    } catch {
      notes = {};
    }
  }
  return notes?.[slug] ?? null;
}

// Turns one CSV row into an Ad, or returns the list of problems with it.
function toAd(row: CsvRow, asOf: Date): Ad | string[] {
  const problems: string[] = [];
  const required = ["ad_id", "advertiser", "launch_date", "status", "format", "angle"] as const;
  for (const column of required) {
    if (!row[column]?.trim()) problems.push(`${column} is empty`);
  }

  const launch = parseDate(row.launch_date?.trim() ?? "");
  const endText = row.end_date?.trim() ?? "";
  const end = endText ? parseDate(endText) : null;
  const status = row.status?.trim();
  const format = row.format?.trim().toLowerCase();
  const source = (row.source?.trim().toLowerCase() || "meta") as AdSource;

  if (row.launch_date?.trim() && !launch) problems.push(`launch_date "${row.launch_date}" is not YYYY-MM-DD`);
  if (endText && !end) problems.push(`end_date "${endText}" is not YYYY-MM-DD`);
  if (status && status !== "Active" && status !== "Inactive") {
    problems.push(`status "${status}" must be Active or Inactive`);
  }
  if (status === "Inactive" && !endText) problems.push("Inactive ads need an end_date");
  if (format && !FORMATS.includes(format)) {
    problems.push(`format "${row.format}" must be one of ${FORMATS.join(", ")}`);
  }
  for (const column of ["variant_count", "eu_total_reach"] as const) {
    const value = row[column]?.trim();
    if (value && !/^\d+$/.test(value)) problems.push(`${column} "${value}" must be a whole number`);
  }
  if (!SOURCES.includes(source)) problems.push(`source "${row.source}" must be one of ${SOURCES.join(", ")}`);
  if (launch && end && end < launch) problems.push("end_date is before launch_date");
  const creative = row.creative?.trim();
  if (creative && !/^[a-z0-9-]+$/.test(creative)) {
    problems.push(`creative "${creative}" may only contain a-z, 0-9 and -`);
  }

  if (problems.length > 0 || !launch) return problems;

  // Active ads count up to today; inactive ads stop at their end date.
  const stop = status === "Active" ? asOf : end!;
  return {
    id: row.ad_id.trim(),
    advertiser: row.advertiser.trim(),
    launchDate: row.launch_date.trim(),
    endDate: status === "Active" ? null : endText,
    status: status as AdStatus,
    daysRunning: Math.max(0, Math.round((stop.getTime() - launch.getTime()) / DAY_MS)),
    format,
    angle: row.angle.trim(),
    primaryText: row.primary_text?.trim() ?? "",
    headline: row.headline?.trim() ?? "",
    cta: row.cta?.trim() ?? "",
    platforms: (row.platforms ?? "").split(";").map((p) => p.trim()).filter(Boolean),
    variantCount: Number(row.variant_count?.trim() || 1),
    euTotalReach: Number(row.eu_total_reach?.trim() || 0),
    landingPage: row.landing_page?.trim() ?? "",
    creative: row.creative?.trim() || null,
    source,
    adUrl: row.ad_url?.trim() || null,
    partner: row.partner?.trim() || null,
  };
}

async function readBrandFile(slug: string, asOf: Date): Promise<Ad[]> {
  const file = path.join(DATA_DIR, `${slug}.csv`);
  const csv = await fs.readFile(file, "utf8");
  const { data, errors } = Papa.parse<CsvRow>(csv, {
    header: true,
    skipEmptyLines: true,
    transformHeader: (h) => h.trim(),
  });

  // Collect every problem in the file so you can fix them all in one go.
  // Row numbers match what a spreadsheet shows (the header is row 1).
  const problems = errors.map((e) => `row ${(e.row ?? 0) + 2}: ${e.message}`);
  const ads: Ad[] = [];
  data.forEach((row, i) => {
    const result = toAd(row, asOf);
    if (Array.isArray(result)) {
      problems.push(...result.map((p) => `row ${i + 2}: ${p}`));
    } else {
      ads.push(result);
    }
  });

  if (problems.length > 0) {
    throw new Error(`Problems in data/${slug}.csv:\n  ${problems.join("\n  ")}`);
  }
  return ads;
}

// Every CSV in data/ as a brand-and-channel, e.g. "MyEdSpace · Meta", grouped by advertiser.
export async function getBrands(): Promise<Brand[]> {
  const files = (await fs.readdir(DATA_DIR))
    .filter((f) => f.endsWith(".csv") && !f.startsWith("_"))
    .sort();
  const brands = await Promise.all(
    files.map(async (file) => {
      const slug = file.replace(/\.csv$/, "");
      const ads = await readBrandFile(slug, await collectedOn(slug));
      const advertiser = ads[0]?.advertiser ?? slug;
      const source = ads[0]?.source ?? "meta";
      return { slug, advertiser, source, name: `${advertiser} · ${SOURCE_LABEL[source]}` };
    }),
  );
  return brands.sort((a, b) => a.advertiser.localeCompare(b.advertiser) || SOURCES.indexOf(a.source) - SOURCES.indexOf(b.source));
}

// Advertisers tracked on Meta and at least one other channel get a side-by-side
// page at /compare/<meta slug>, e.g. "MyEdSpace · Meta vs Google".
export async function getComparisons(): Promise<Comparison[]> {
  const brands = await getBrands();
  return brands
    .filter((b) => b.source === "meta")
    .flatMap((meta) => {
      const others = SOURCES.slice(1).flatMap(
        (source) => brands.find((b) => b.source === source && b.advertiser === meta.advertiser) ?? [],
      );
      if (others.length === 0) return [];
      const channels = [meta, ...others];
      const name = `${meta.advertiser} · ${channels.map((c) => SOURCE_LABEL[c.source]).join(" vs ")}`;
      return [{ slug: meta.slug, name, channels }];
    });
}

// Meta brands with partnership ads get a page at /partnerships/<slug> comparing
// the brand's own page with ads run through creators.
export async function getSplits(): Promise<Split[]> {
  const brands = await getBrands();
  const metas = brands.filter((b) => b.source === "meta");
  const withPartners = await Promise.all(metas.map(async (b) => (await getAds(b.slug)).some((ad) => ad.partner)));
  return metas
    .filter((_, i) => withPartners[i])
    .map((meta) => ({ slug: meta.slug, name: `${meta.advertiser} · Meta ${meta.advertiser} vs partnerships`, meta }));
}

export async function getAds(slug: string): Promise<Ad[]> {
  return readBrandFile(slug, await collectedOn(slug));
}
