import IMAGES from "@/lib/site-images.json";

export type SiteImage = keyof typeof IMAGES;

/**
 * A processed section image (scripts/prep-images.mjs): AVIF with a WebP
 * fallback, two widths, intrinsic size for zero layout shift, lazy by default.
 */
export default function Picture({
  name,
  alt,
  sizes = "100vw",
  className = "",
  imgClassName = "",
  eager = false,
  style,
}: {
  name: SiteImage;
  alt: string;
  sizes?: string;
  className?: string;
  imgClassName?: string;
  eager?: boolean;
  style?: React.CSSProperties;
}) {
  const meta = IMAGES[name];
  const set = (ext: string) =>
    meta.widths.map((w) => `/site/${name}-${w}.${ext} ${Math.min(w, meta.w)}w`).join(", ");
  return (
    <picture className={className} style={{ backgroundColor: meta.bg, ...style }}>
      <source type="image/avif" srcSet={set("avif")} sizes={sizes} />
      <source type="image/webp" srcSet={set("webp")} sizes={sizes} />
      <img
        src={`/site/${name}-1200.webp`}
        alt={alt}
        width={meta.w}
        height={meta.h}
        loading={eager ? "eager" : "lazy"}
        decoding="async"
        draggable={false}
        className={imgClassName}
      />
    </picture>
  );
}
