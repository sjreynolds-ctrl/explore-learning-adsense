import Link from "next/link";
import { BrandLogo } from "./BrandLogo";

// The navy band across the top of every page, with Explore Learning's colour stripe underneath.
export function SiteHeader() {
  return (
    <header className="bg-navy text-white">
      <div className="mx-auto flex max-w-6xl items-center gap-3 px-4 py-3 sm:px-6">
        <Link href="/" className="flex items-center gap-3">
          <BrandLogo advertiser="Explore Learning" size={32} className="ring-0" />
          <span className="leading-tight">
            <span className="block text-base font-extrabold tracking-tight">Ad Lens · Explore Learning</span>
            <span className="block text-xs text-white/70">Paid ads review · Google, Meta and TikTok · UK</span>
          </span>
        </Link>
        <span className="ml-auto hidden rounded-full bg-white/10 px-3 py-1 text-xs text-white/80 sm:inline">
          16 Sep – 15 Dec 2026
        </span>
      </div>
      <div aria-hidden className="flex h-1">
        <span className="flex-[3] bg-series" />
        <span className="flex-[2] bg-mint" />
        <span className="flex-1 bg-pink" />
      </div>
    </header>
  );
}
