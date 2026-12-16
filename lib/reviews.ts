// Extra tabs and groupings for the brand nav.

// Written reviews that get their own tab under a brand in the nav.
// The competitor overview's page is app/explorelearning-competitors/page.tsx.
export const COMPETITORS_REVIEW = { slug: "explorelearning-competitors", label: "Explore Learning · Competitor overview" };

export const REVIEW_TABS = [{ advertiser: "Explore Learning", key: COMPETITORS_REVIEW.slug, label: "Competitor overview" }];

// The brand the site is about: its pill comes first, before the competitors (alphabetical).
export const HOME_BRAND = "Explore Learning";

// Competitors shown under another brand's pill instead of getting their own. None on this site:
// each competitor has its own pill.
export const COMPETITOR_GROUPS: { parent: string; prefix: string; competitors: string[] }[] = [];
