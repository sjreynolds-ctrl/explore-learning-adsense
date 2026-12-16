// One ad, in the shape the rest of the app works with.
// Any data source (CSV today, Meta Ad Library API later) must produce this shape.
export type AdStatus = "Active" | "Inactive";
export type AdSource = "meta" | "google" | "tiktok";

export interface Ad {
  id: string;
  advertiser: string;
  launchDate: string; // ISO date, e.g. "2026-04-02"
  endDate: string | null; // null while the ad is still running
  status: AdStatus;
  daysRunning: number;
  format: string; // video | image | carousel | text
  angle: string; // the creative/messaging angle, e.g. "Taste test"
  primaryText: string;
  headline: string;
  cta: string;
  platforms: string[];
  variantCount: number;
  euTotalReach: number;
  landingPage: string;
  creative: string | null; // image file in public/ads/, e.g. "c-1a2b3c4d" → /ads/c-1a2b3c4d.jpg
  source: AdSource; // where the ad ran (and where its data came from)
  adUrl: string | null; // the ad's public page, if not the Meta Ad Library default
  partner: string | null; // Meta partnership ads: the creator whose account ran the ad
}

// A competitor on one channel: one CSV file in data/, e.g. data/myedspace-google.csv → slug "myedspace-google".
export interface Brand {
  slug: string;
  name: string; // e.g. "MyEdSpace · Google"
  advertiser: string;
  source: AdSource;
}

// The same advertiser across channels, shown side by side: Meta plus Google
// and/or TikTok, in that order.
export interface Comparison {
  slug: string;
  name: string; // e.g. "Nous · Meta vs Google vs TikTok"
  channels: Brand[];
}

// One advertiser's Meta ads split into ads from its own page and partnership
// ads run through creators' accounts. Only exists when the CSV has partner ads.
export interface Split {
  slug: string; // the Meta brand's slug
  name: string; // e.g. "Nous · Meta Nous vs partnerships"
  meta: Brand;
}
