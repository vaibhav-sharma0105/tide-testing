const B = import.meta.env.BASE_URL

/* Sized WebP copies of the YAML CMS photos, made and quality-checked by the build
   (scripts/imageVariantsPlugin.js, rules in scripts/lib/image-variants.js):
   { "assets/images/x.jpg": { w, h, v: [widths with a copy] } }. Only `vite build` defines it; in
   development and the unit tests it is absent, so the originals are used, as before. Photos the
   build doesn't know (the Sheet integrations' folders, icons/logos, external links, new files in dev)
   always keep their original path. */
// eslint-disable-next-line no-undef
const VARIANTS = typeof __IMAGE_VARIANTS__ !== 'undefined' ? __IMAGE_VARIANTS__ : {}

/** Rule 2 (sharp enough): a photo needs twice the CSS pixels it fills on screen. */
export const DENSITY = 2

const relOf = (path) => path.replace(/^\//, '')

/** The build's entry for a local photo path, or null (then the original is always used). */
export function photoEntry(path, variants = VARIANTS) {
  if (!path || /^(https?:|data:)/.test(path)) return null
  return variants[relOf(path)] || null
}

/**
 * The published path ("assets/…") for `rel` when `needPx` image pixels are needed: the smallest of
 * the copies and the original that is at least that wide; if none is, the widest (the original, or
 * its full-size copy when it has one — never less than the original would give).
 */
export function pickVariant(rel, needPx, variants = VARIANTS) {
  const entry = variants[rel]
  if (!entry || !entry.v?.length) return rel
  const candidates = [...entry.v.map((w) => ({ w, copy: true })), { w: entry.w, copy: false }]
    .sort((a, b) => a.w - b.w || (a.copy ? -1 : 1)) // same width: the copy (smaller file) first
  const widest = candidates[candidates.length - 1].w
  const pick = candidates.find((c) => c.w >= needPx) || candidates.find((c) => c.w === widest)
  return pick.copy ? `assets/optimized/${rel.replace(/^assets\//, '')}.${pick.w}.webp` : rel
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
 * `displayWidth` (optional, CSS px): in a built site, the copy for a photo shown that wide (see
 * pickVariant). Without it, the full-size copy or the original. For <img> elements prefer
 * <Photo> (components/ui/Photo.jsx), which measures the photo's box itself.
 */
export function imgSrc(path, displayWidth, variants = VARIANTS) {
  if (!path) return ''
  if (path.startsWith('http://') || path.startsWith('https://') || path.startsWith('data:')) return path
  const need = displayWidth > 0 ? Math.ceil(displayWidth * DENSITY) : Infinity
  return `${B}${pickVariant(relOf(path), need, variants)}`
}

/**
 * CSS pixels of picture a photo element shows, from its box on screen: with object-fit: cover the
 * picture is scaled to fill both sides, so a tall box shows a wider picture than the box itself.
 * 0 when the element is not laid out (hidden): nothing is loaded until it is shown.
 */
export function shownWidth(el, entry) {
  if (!el.getClientRects().length) return 0
  const r = el.getBoundingClientRect()
  if (!r.width) return Infinity // laid out but sized by the picture itself: the full-size one
  const fit = getComputedStyle(el).objectFit
  const aspect = entry.w / entry.h
  return fit === 'cover' ? Math.max(r.width, r.height * aspect)
    : fit === 'contain' ? Math.min(r.width, (r.height || Infinity) * aspect) : r.width
}

/** Image pixels a photo element needs under rule 2 (2 × what it shows). */
export function neededWidth(el, entry) {
  return Math.ceil(shownWidth(el, entry) * DENSITY)
}

/** The srcset of a photo: its quality-checked copies plus the original when it is wider (or has no
    same-width copy). The browser picks from it by the shown width (`sizes`) and the screen's density. */
export function photoSrcset(rel, variants = VARIANTS) {
  const entry = variants[rel]
  if (!entry) return ''
  const optimized = `${B}assets/optimized/${rel.replace(/^assets\//, '')}`
  const list = entry.v.map((w) => `${optimized}.${w}.webp ${w}w`)
  if (!entry.v.includes(entry.w)) list.push(`${B}${rel} ${entry.w}w`)
  return list.join(', ')
}

/* The `sizes` lists the build measured into the prerendered HTML, kept for the first page the app
   renders (main.jsx captures them before the app replaces that HTML): the app's photos reuse them,
   so the browser picks the very file it already started from the HTML — one download, not two. */
const prerendered = { path: null, sizes: new Map() }
export function capturePrerenderedSizes(doc = document) {
  prerendered.path = doc.defaultView?.location.pathname ?? null
  prerendered.sizes.clear()
  doc.querySelectorAll('img[data-photo][sizes]').forEach((el) => {
    const list = prerendered.sizes.get(el.dataset.photo) || []
    list.push(el.getAttribute('sizes'))
    prerendered.sizes.set(el.dataset.photo, list)
  })
}
function takePrerenderedSizes(el, rel) {
  if (!prerendered.sizes.size || el.ownerDocument.defaultView?.location.pathname !== prerendered.path) return null
  const list = prerendered.sizes.get(rel)
  return list?.length ? list.shift() : null
}

/**
 * Gives an <img data-photo> its sizes / srcset / src for its current box (the browser then picks the
 * copy). Returns the shown width it was set for; only ever grows, so a shrinking box never causes a
 * second download. Hidden (0): nothing is set, nothing loads, until it is shown.
 * The prerendered HTML already carries srcset and a `sizes` list measured by the build at many
 * screen widths (scripts/prerender.mjs), so the first page load needs no JavaScript to pick.
 */
export function applyPhoto(el, rel, done = 0, variants = VARIANTS) {
  const entry = variants[rel]
  if (!entry || done === Infinity) return done // Infinity: it has the build's sizes list, which covers every width
  const shown = shownWidth(el, entry)
  if (!shown || shown <= done) return done
  const measured = done === 0 && takePrerenderedSizes(el, rel)
  el.setAttribute('sizes', measured || (Number.isFinite(shown) ? `${Math.ceil(shown)}px` : `${entry.w}px`))
  const set = photoSrcset(rel, variants)
  if (el.getAttribute('srcset') !== set) el.setAttribute('srcset', set)
  const fallback = `${B}${pickVariant(rel, Infinity, variants)}`
  if (el.getAttribute('src') !== fallback) el.setAttribute('src', fallback)
  return measured ? Infinity : shown
}
