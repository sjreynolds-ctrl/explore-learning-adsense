# Explore Learning paid ads review

A password-protected Next.js site with Explore Learning's ads from the Google Ads Transparency Centre, the Meta Ad
Library and the TikTok Commercial Content Library (UK, last 90 days), next to four competitors: Kumon, Atom Learning,
MyTutor and Third Space Learning.

Pages: `/` (summary), `/explorelearning` (Meta), `/explorelearning-google` (Google), `/explorelearning-tiktok` (TikTok),
`/compare/explorelearning` (channels side by side), `/explorelearning-competitors` (competitor overview). Each
competitor has its own pill and tabs.

## Data

- One CSV per brand and channel (`data/<brand>.csv` for Meta, `data/<brand>-google.csv` for Google, `data/<brand>-tiktok.csv` for TikTok), one row per ad, in the format of `data/_template.csv`.
- `data/_notes.json` holds a caveat shown under each tab's heading.
- `data/_collected.json` records each file's collection date. Update it whenever you re-collect a file.
- Thumbnails are in `public/ads/`, named by each row's `creative` column.

## Running and deploying

- `npm run dev` runs it locally, with no password.
- Vercel needs one environment variable, `SITE_PASSWORD`. Without it, production builds refuse every request.
