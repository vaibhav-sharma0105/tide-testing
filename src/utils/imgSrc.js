const B = import.meta.env.BASE_URL

/* Sized WebP copies of the YAML CMS photos, made by the build (scripts/imageVariantsPlugin.js):
   { "assets/images/x.jpg": [originalWidth, ...widths with a copy] }. Only `vite build` defines it;
   in development and the unit tests it is absent, so the originals are used, as before. Photos the
   build doesn't know (the Sheet integrations' own folders, external links, new files in dev) always
   keep their original path. */
// eslint-disable-next-line no-undef
const VARIANTS = typeof __IMAGE_VARIANTS__ !== 'undefined' ? __IMAGE_VARIANTS__ : {}

/**
 * The published path ("assets/…", no leading slash) for `rel` shown `displayWidth` CSS px wide:
 * the smallest copy at least twice that wide (sharp on 2× screens); with no width, or when no copy
 * is wide enough, the full-size copy — and if the build made none at full size (it would not have
 * been smaller), the original. Never lower resolution than the original would have given.
 */
export function pickVariant(rel, displayWidth, variants = VARIANTS) {
  const entry = variants[rel]
  if (!entry) return rel
  const [original, ...widths] = entry
  if (!widths.length) return rel
  const full = Math.min(original, 2560)
  const need = displayWidth > 0 ? Math.ceil(displayWidth * 2) : Infinity
  const fit = widths.find((w) => w >= need)
  const w = fit ?? (widths[widths.length - 1] === full ? full : null)
  if (!w) return rel
  return `assets/optimized/${rel.replace(/^assets\//, '')}.${w}.webp`
}

/**
 * Resolves a data-sourced image path to an absolute URL that works on
 * any deployment base (dev "/" or GitHub Pages "/tide-testing/").
 *
 * Handles three formats stored in YAML/JSON:
 *   "/assets/images/foo.jpg"  → strips leading slash, prepends BASE_URL
 *   "assets/images/foo.jpg"   → prepends BASE_URL directly
 *   "https://..."             → returned as-is (external URL)
 *   null / undefined / ""     → returns ""
 *
 * `displayWidth` (optional, CSS px): how wide the image is shown, so a built site can serve a
 * smaller copy (see pickVariant). Without it the full-size copy is used.
 */
export function imgSrc(path, displayWidth, variants = VARIANTS) {
  if (!path) return ''
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path
  const rel = path.replace(/^\//, '')
  return `${B}${pickVariant(rel, displayWidth, variants)}`
}
