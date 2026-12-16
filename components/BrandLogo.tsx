import { logoUrl } from "@/lib/brands";

// A brand's site icon in a small rounded tile, or its initials if we don't know the site.
export function BrandLogo({ advertiser, size = 20, className = "" }: { advertiser: string; size?: number; className?: string }) {
  const src = logoUrl(advertiser, size >= 32 ? 128 : 64);
  const box = { width: size, height: size };
  if (!src) {
    const initials = advertiser.split(/\s+/).map((w) => w[0]).join("").slice(0, 2).toUpperCase();
    return (
      <span
        aria-hidden
        style={{ ...box, fontSize: size * 0.42 }}
        className={`inline-flex shrink-0 items-center justify-center rounded-md bg-track font-bold text-series ${className}`}
      >
        {initials}
      </span>
    );
  }
  return (
    // A tiny remote icon: a plain img avoids configuring next/image for another host.
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={src}
      alt=""
      aria-hidden
      width={size}
      height={size}
      loading="lazy"
      style={box}
      className={`inline-block shrink-0 rounded-md bg-white object-contain p-px ring-1 ring-line ${className}`}
    />
  );
}
