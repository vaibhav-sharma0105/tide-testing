// scripts/lib/image-variants.js
// Smaller WebP copies of the photos the YAML CMS points to, made at build time and checked against
// objective rules (owner decisions 2026-12-12). Used by scripts/imageVariantsPlugin.js (vite build),
// e2e/site/images.spec.js and their tests. The rules, for every photo and every width:
//
//   1. Looks the same:  a copy is kept only if its SSIM against the original (resized to the same
//                       width without compression) is ≥ SSIM_MIN. The build tries the qualities in
//                       QUALITY_LADDER in order and keeps the first that passes.
//   3. Worth it:        a copy is kept only if it is at least GAIN_MIN_RATIO smaller than the original
//                       file, or at least GAIN_MIN_BYTES smaller. A copy that fails this stops the
//                       ladder for that width (higher qualities are only bigger): the original serves.
//   (2. Sharp enough and 4. not oversized are about how pages pick a copy: src/utils/imgSrc.js and
//    src/components/ui/Photo.jsx pick, e2e/site/images.spec.js checks every page.)
//
// What is and isn't touched:
//   - Only local .jpg / .jpeg / .png / .webp files that a YAML value in content/ points to.
//   - Never the Sheet integrations' folders (SYNC_FOLDERS) and never icons / logos (a value under a
//     key whose name contains logo / favicon / icon, e.g. `logo`, `favicon`, `videoLogo`).
//   - The originals in public/ are never changed, moved or deleted; they are still published.
//   - Development (`npm run dev`) and the unit tests keep using the originals.

import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import { load as loadYaml } from 'js-yaml'

export const SYNC_FOLDERS = [
  'assets/images/pramaan-library/',
  'assets/images/publications/',
  'assets/images/partners/',
  'assets/images/social-changemakers/',
  'assets/images/mcc-sessions/',
]
export const ICON_KEYS = /(logo|favicon|icon)/i
const IMAGE_EXT = /\.(jpe?g|png|webp)$/i
// Each step at most 1.5× the one before, so a page can always find a copy close to what it needs.
export const WIDTHS = [320, 480, 640, 960, 1280, 1600, 2000, 2560]
export const MAX_WIDTH = 2560
export const QUALITY_LADDER = [75, 82, 90, 95]
export const SSIM_MIN = 0.97
export const GAIN_MIN_RATIO = 0.2
export const GAIN_MIN_BYTES = 10 * 1024
export const OUT_DIR = 'assets/optimized/' // inside the published site (dist/)
const SETTINGS = `v2|${QUALITY_LADDER}|${SSIM_MIN}|${GAIN_MIN_RATIO}|${GAIN_MIN_BYTES}`

/** "assets/images/x.jpg" for a YAML value that is a local photo (with or without a leading slash), else null. */
export function localImagePath(value) {
  if (typeof value !== 'string') return null
  if (/^(https?:|mailto:|tel:|data:)/i.test(value)) return null
  const rel = value.trim().replace(/^\/+/, '')
  if (!rel.startsWith('assets/') || !IMAGE_EXT.test(rel) || rel.includes('..')) return null
  if (SYNC_FOLDERS.some((f) => rel.startsWith(f))) return null
  return rel
}

/** Every local photo the YAML in `dirs` points to (sorted, no duplicates), leaving out icons/logos. */
export function collectYamlImages(dirs) {
  const found = new Set()
  const walk = (v, key = '') => {
    if (typeof v === 'string') { const rel = localImagePath(v); if (rel && !ICON_KEYS.test(key)) found.add(rel) }
    else if (Array.isArray(v)) v.forEach((x) => walk(x, key))
    else if (v && typeof v === 'object') for (const [k, x] of Object.entries(v)) walk(x, k)
  }
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue
    for (const f of fs.readdirSync(dir)) {
      if (!/\.ya?ml$/i.test(f)) continue
      try { walk(loadYaml(fs.readFileSync(path.join(dir, f), 'utf8'))) } catch { /* content:validate reports bad YAML */ }
    }
  }
  return [...found].sort()
}

/** The widths to make for a photo `original` px wide: the steps below it, plus its own width (capped). */
export function planWidths(original) {
  const top = Math.min(original, MAX_WIDTH)
  return [...WIDTHS.filter((w) => w < top), top]
}

/** Where the copy of `rel` at width `w` is published, relative to the site root. */
export function variantPath(rel, w) {
  return `${OUT_DIR}${rel.replace(/^assets\//, '')}.${w}.webp`
}

/** Rule 3: is a copy of `copyBytes` worth serving instead of the original of `originalBytes`? */
export function worthIt(copyBytes, originalBytes) {
  const saved = originalBytes - copyBytes
  return saved > 0 && (saved >= originalBytes * GAIN_MIN_RATIO || saved >= GAIN_MIN_BYTES)
}

/**
 * SSIM (Wang et al. 2004) of two same-size greyscale (luma) images: 8×8 windows every 4 px, averaged.
 * Summed-area tables make each window O(1). 1 = identical.
 */
export function ssim(a, b, w, h) {
  const C1 = (0.01 * 255) ** 2, C2 = (0.03 * 255) ** 2
  const W = w + 1, size = W * (h + 1)
  const sa = new Float64Array(size), sb = new Float64Array(size)
  const saa = new Float64Array(size), sbb = new Float64Array(size), sab = new Float64Array(size)
  for (let y = 0; y < h; y++) {
    let ra = 0, rb = 0, raa = 0, rbb = 0, rab = 0
    for (let x = 0; x < w; x++) {
      const va = a[y * w + x], vb = b[y * w + x]
      ra += va; rb += vb; raa += va * va; rbb += vb * vb; rab += va * vb
      const i = (y + 1) * W + x + 1, up = y * W + x + 1
      sa[i] = sa[up] + ra; sb[i] = sb[up] + rb; saa[i] = saa[up] + raa; sbb[i] = sbb[up] + rbb; sab[i] = sab[up] + rab
    }
  }
  const box = (s, x, y) => s[(y + 8) * W + x + 8] - s[y * W + x + 8] - s[(y + 8) * W + x] + s[y * W + x]
  let total = 0, n = 0
  for (let y = 0; y + 8 <= h; y += 4) {
    for (let x = 0; x + 8 <= w; x += 4) {
      const ma = box(sa, x, y) / 64, mb = box(sb, x, y) / 64
      const va = (box(saa, x, y) - 64 * ma * ma) / 63, vb = (box(sbb, x, y) - 64 * mb * mb) / 63
      const cv = (box(sab, x, y) - 64 * ma * mb) / 63
      total += ((2 * ma * mb + C1) * (2 * cv + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2))
      n++
    }
  }
  return n ? total / n : 1
}

async function luma(sharp, input) {
  const { data, info } = await sharp(input).removeAlpha().raw().toBuffer({ resolveWithObject: true })
  const ch = info.channels
  const y = new Float64Array(info.width * info.height)
  for (let i = 0; i < y.length; i++) y[i] = ch >= 3 ? 0.299 * data[ch * i] + 0.587 * data[ch * i + 1] + 0.114 * data[ch * i + 2] : data[ch * i]
  return { y, w: info.width, h: info.height }
}

/**
 * Rules 1 and 3 for one photo at one width: the first quality on the ladder that looks the same,
 * or null when none does or a copy stops being worth it. Returns { buffer, quality, score } | null.
 */
export async function bestCopy(sharp, original, w) {
  const resized = () => sharp(original).rotate().resize({ width: w, withoutEnlargement: true })
  const ref = await luma(sharp, await resized().png().toBuffer())
  for (const quality of QUALITY_LADDER) {
    const buffer = await resized().webp({ quality }).toBuffer()
    if (!worthIt(buffer.length, original.length)) return null
    const got = await luma(sharp, buffer)
    const score = ssim(ref.y, got.y, ref.w, ref.h)
    if (score >= SSIM_MIN) return { buffer, quality, score }
  }
  return null
}

/**
 * Makes the copies. Returns { manifest, files, report, problems }:
 *   manifest[rel] = { w, h, v: [widths that have a copy] }   (inlined into the app; w × h as shown)
 *   files = [{ fileName, source }]                              (written into dist/)
 * Results are cached by file content + settings, so a rebuild only processes new or changed photos.
 * Problems are returned, never thrown: that photo keeps its original.
 */
export async function buildVariants({ publicDir, contentDirs, cacheDir, sharp, log = () => {} }) {
  const manifest = {}
  const files = []
  const problems = []
  const report = { photos: 0, copies: 0, qualities: {}, keptOriginal: 0, made: 0, cached: 0 }
  const images = collectYamlImages(contentDirs)
  if (cacheDir) fs.mkdirSync(cacheDir, { recursive: true })
  for (const rel of images) {
    const abs = path.join(publicDir, rel)
    if (!fs.existsSync(abs)) continue // content:validate warns about missing files
    try {
      const original = fs.readFileSync(abs)
      const meta = await sharp(original).metadata()
      if (!meta.width || !meta.height || (meta.pages && meta.pages > 1)) continue // unknown size or animated
      const swap = meta.orientation >= 5 // EXIF orientation 5–8 swaps width and height on screen
      const shownW = swap ? meta.height : meta.width, shownH = swap ? meta.width : meta.height
      report.photos++
      const widths = []
      for (const w of planWidths(shownW)) {
        const hash = crypto.createHash('sha1').update(original).update(`|${w}|${SETTINGS}`).digest('hex')
        const metaFile = cacheDir && path.join(cacheDir, `${hash}.json`)
        let result
        if (metaFile && fs.existsSync(metaFile)) {
          const m = JSON.parse(fs.readFileSync(metaFile, 'utf8'))
          result = m.quality ? { ...m, buffer: fs.readFileSync(path.join(cacheDir, `${hash}.webp`)) } : null
          report.cached++
        } else {
          result = await bestCopy(sharp, original, w)
          if (metaFile) {
            if (result) fs.writeFileSync(path.join(cacheDir, `${hash}.webp`), result.buffer)
            fs.writeFileSync(metaFile, JSON.stringify(result ? { quality: result.quality, score: result.score } : {}))
          }
          report.made++
        }
        if (!result) { report.keptOriginal++; continue }
        widths.push(w)
        files.push({ fileName: variantPath(rel, w), source: result.buffer })
        report.copies++
        report.qualities[result.quality] = (report.qualities[result.quality] || 0) + 1
      }
      if (widths.length) manifest[rel] = { w: shownW, h: shownH, v: widths }
    } catch (e) {
      problems.push(`${rel}: ${e.message}`)
    }
  }
  const q = Object.entries(report.qualities).map(([k, n]) => `q${k}×${n}`).join(' ')
  log(`image variants: ${report.photos} of ${images.length} YAML photos, ${report.copies} copies passed (SSIM ≥ ${SSIM_MIN}; ${q || 'none'}), ` +
    `${report.keptOriginal} sizes keep the original; ${report.made} checked, ${report.cached} from cache`)
  return { manifest, files, report, problems }
}
