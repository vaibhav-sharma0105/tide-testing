// scripts/lib/image-variants.js
// Smaller WebP copies of the photos the YAML CMS points to, made at build time (owner decision
// 2026-12-12: editors upload any photo, of any size or format; the published site serves a copy
// sized for the screen). Used by scripts/imageVariantsPlugin.js (vite build) and its tests.
//
// What is and isn't touched — by design nothing else changes:
//   - Only local .jpg / .jpeg / .png / .webp files that a YAML value in content/ points to.
//   - Never the Sheet integrations' folders (SYNC_FOLDERS): their sync bots already make sized
//     WebP files, and their snapshots/manifests stay exactly as the bots wrote them.
//   - The originals in public/ are never changed, moved or deleted; they are still published.
//   - A photo the build could not process, or that would not get smaller, keeps its original.
//   - Development (`npm run dev`) and the unit tests keep using the originals.

import fs from 'fs'
import path from 'path'
import crypto from 'crypto'
import yaml from 'js-yaml'

export const SYNC_FOLDERS = [
  'assets/images/pramaan-library/',
  'assets/images/publications/',
  'assets/images/partners/',
  'assets/images/social-changemakers/',
  'assets/images/mcc-sessions/',
]
const IMAGE_EXT = /\.(jpe?g|png|webp)$/i
export const WIDTHS = [320, 480, 640, 960, 1280, 1600, 2000, 2560] // the largest copy is never wider than MAX_WIDTH
export const MAX_WIDTH = 2560
export const QUALITY = 82
export const OUT_DIR = 'assets/optimized/' // inside the published site (dist/)

/** "assets/images/x.jpg" for a YAML value that is a local image (with or without a leading slash), else null. */
export function localImagePath(value) {
  if (typeof value !== 'string') return null
  if (/^(https?:|mailto:|tel:|data:)/i.test(value)) return null
  const rel = value.trim().replace(/^\/+/, '')
  if (!rel.startsWith('assets/') || !IMAGE_EXT.test(rel) || rel.includes('..')) return null
  if (SYNC_FOLDERS.some((f) => rel.startsWith(f))) return null
  return rel
}

/** Every local image the YAML in `dirs` points to (sorted, no duplicates). */
export function collectYamlImages(dirs) {
  const found = new Set()
  const walk = (v) => {
    if (typeof v === 'string') { const rel = localImagePath(v); if (rel) found.add(rel) }
    else if (Array.isArray(v)) v.forEach(walk)
    else if (v && typeof v === 'object') Object.values(v).forEach(walk)
  }
  for (const dir of dirs) {
    if (!fs.existsSync(dir)) continue
    for (const f of fs.readdirSync(dir)) {
      if (!/\.ya?ml$/i.test(f)) continue
      try { walk(yaml.load(fs.readFileSync(path.join(dir, f), 'utf8'))) } catch { /* content:validate reports bad YAML */ }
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

/** Cache key: the file's content + the settings, so a changed photo or setting makes new copies. */
export function cacheKey(buffer, w) {
  return crypto.createHash('sha1').update(buffer).update(`|${w}|${QUALITY}|v1`).digest('hex')
}

/**
 * Makes the copies. Returns { manifest, files }:
 *   manifest[rel] = [originalWidth, ...widths that have a copy]   (inlined into the app)
 *   files = [{ fileName, source }]                                 (written into dist/)
 * A copy is kept only when it is smaller than the original file; problems are returned, never thrown.
 */
export async function buildVariants({ publicDir, contentDirs, cacheDir, sharp, log = () => {} }) {
  const manifest = {}
  const files = []
  const problems = []
  const images = collectYamlImages(contentDirs)
  if (cacheDir) fs.mkdirSync(cacheDir, { recursive: true })
  let made = 0, cached = 0
  for (const rel of images) {
    const abs = path.join(publicDir, rel)
    if (!fs.existsSync(abs)) continue // content:validate warns about missing files
    try {
      const original = fs.readFileSync(abs)
      const meta = await sharp(original).metadata()
      if (!meta.width || (meta.pages && meta.pages > 1)) continue // unknown size or animated: leave as is
      // EXIF orientation 5–8 swaps width and height on screen
      const shownWidth = meta.orientation >= 5 ? meta.height : meta.width
      const widths = []
      for (const w of planWidths(shownWidth)) {
        const key = cacheKey(original, w)
        const cachedFile = cacheDir ? path.join(cacheDir, `${key}.webp`) : null
        let out
        if (cachedFile && fs.existsSync(cachedFile)) { out = fs.readFileSync(cachedFile); cached++ }
        else {
          out = await sharp(original).rotate().resize({ width: w, withoutEnlargement: true }).webp({ quality: QUALITY }).toBuffer()
          if (cachedFile) fs.writeFileSync(cachedFile, out)
          made++
        }
        if (out.length >= original.length) continue // no gain: the original serves this size
        widths.push(w)
        files.push({ fileName: variantPath(rel, w), source: out })
      }
      if (widths.length) manifest[rel] = [shownWidth, ...widths]
    } catch (e) {
      problems.push(`${rel}: ${e.message}`)
    }
  }
  log(`image variants: ${Object.keys(manifest).length} of ${images.length} YAML photos, ${files.length} copies (${made} made, ${cached} from cache)`)
  return { manifest, files, problems }
}
