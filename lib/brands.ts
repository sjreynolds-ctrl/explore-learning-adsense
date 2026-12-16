// Each advertiser's website, used for its logo (the site's own icon) next to its name.
export const BRAND_SITES: Record<string, string> = {
  "Explore Learning": "explorelearning.co.uk",
  Kumon: "kumon.co.uk",
  "Atom Learning": "atomlearning.com",
  MyTutor: "mytutor.co.uk",
  "Third Space Learning": "thirdspacelearning.com",
};

// The site icon, served by Google's favicon service at view time (nothing is stored here).
export function logoUrl(advertiser: string, size = 64): string | null {
  const site = BRAND_SITES[advertiser];
  return site ? `https://www.google.com/s2/favicons?domain=${site}&sz=${size}` : null;
}
