import Image from "next/image";
import { capitalize, thumbnailUrl } from "@/lib/analysis";
import type { Ad } from "@/lib/types";

// An ad's saved thumbnail (the image, or a video's opening frame), or a plain
// placeholder naming the format when we haven't saved one.
export function AdThumb({
  ad,
  sizes,
  className = "",
  showBadge = true,
}: {
  ad: Ad;
  sizes: string;
  className?: string;
  showBadge?: boolean; // the "▶ Video" label; off for tiny thumbnails
}) {
  const src = thumbnailUrl(ad);
  return (
    <div className={`relative overflow-hidden rounded-lg bg-track ${className}`}>
      {src ? (
        <Image
          src={src}
          alt={`${capitalize(ad.format)} ad ${ad.id}`}
          fill
          sizes={sizes}
          unoptimized
          // Google ads are mostly wide search-result snippets: show them whole rather than cropped.
          className={ad.source === "google" ? "bg-surface object-contain" : "object-cover"}
        />
      ) : (
        <span className="absolute inset-0 flex items-center justify-center text-xs text-muted">
          {capitalize(ad.format)}
        </span>
      )}
      {showBadge && ad.format === "video" && src && (
        <span
          aria-hidden
          className="absolute bottom-1.5 left-1.5 rounded bg-black/60 px-1.5 py-0.5 text-[10px] font-medium text-white"
        >
          ▶ Video
        </span>
      )}
    </div>
  );
}
