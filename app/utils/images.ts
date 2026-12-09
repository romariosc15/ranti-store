// Responsive images through Cloudflare Image Transformations: the photos stay
// in Supabase Storage and Cloudflare serves (and caches) each one at the width
// the layout needs, as AVIF or WebP. The allowed sources are set in the
// Cloudflare dashboard (Images → Transformations → Sources).

export interface ResponsiveImage {
  src?: string
  srcset?: string
  sizes?: string
}

/** Widths requested from Cloudflare; few on purpose, each one is cached separately. */
export const IMAGE_WIDTHS = [160, 320, 480, 640, 960, 1280, 1600] as const

export function transformedUrl(src: string, width: number): string {
  return `/cdn-cgi/image/width=${width},quality=80,format=auto,fit=scale-down/${src}`
}

/**
 * src/srcset/sizes for an <img>. `maxWidth` is the widest the image is ever
 * shown (CSS px); 2x screens get up to twice that. Without transformations
 * (local development) it returns the original photo.
 */
export function responsiveImage(src: string | undefined, maxWidth: number, sizes: string, enabled: boolean): ResponsiveImage {
  if (!src || !enabled) return { src }
  // Every width below 2x the displayed size, plus the first one that covers it
  const needed = maxWidth * 2
  const cover = IMAGE_WIDTHS.findIndex(w => w >= needed)
  const candidates = cover === -1 ? [...IMAGE_WIDTHS] : IMAGE_WIDTHS.slice(0, cover + 1)
  return {
    src: transformedUrl(src, candidates.at(-1)!),
    srcset: candidates.map(w => `${transformedUrl(src, w)} ${w}w`).join(', '),
    sizes,
  }
}
