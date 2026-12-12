// Every YAML photo on every page, at a phone and a desktop size, is checked against the photo rules
// (owner decisions 2026-12-12; copies made and quality-checked by scripts/lib/image-variants.js):
//
//   needed  = 2 × the width the picture fills on screen (object-fit: cover scales it to the box's
//             height too, so a tall box needs a wider picture)
//   offered = the photo's verified copies + the original
//   FAIL  oversized:  it downloaded a wider file than the smallest offered one that is wide enough
//                     (with TOLERANCE for motion that scales a photo a little, e.g. a 1.14 parallax)
//   FAIL  too small:  it downloaded less than needed while a wider offered file exists
//   WARN  photo too small: even the widest offered file (the original) is narrower than needed —
//                     the page is right, the uploaded photo is small; reported, never failing.
//                     Not for a photo shown below FAINT opacity (its own × its parents', e.g. the
//                     6 % banner texture): its sharpness can't be seen (owner decision 2026-12-12).
//                     The two failures still apply to it.
// Both failures can only come from code (a photo shown through a plain <img> instead of <Photo>, or
// the wrong size picked), never from an editor's upload; the message says so.
import fs from 'fs'
import path from 'path'
import sharp from 'sharp'
import { test, expect, go } from './fixtures.js'
import { PRIMARY_ROUTES } from '../../src/config/siteRoutes.js'
import { collectYamlImages } from '../../scripts/lib/image-variants.js'

const TOLERANCE = 1.15
const FAINT = 0.5
const VIEWPORTS = [{ name: 'phone', width: 390, height: 844 }, { name: 'desktop', width: 1440, height: 900 }]
const ROOT = process.cwd()
const OPT = path.join(ROOT, 'dist/assets/optimized')

// What the build offered for each YAML photo: its copies (from dist/) and its original.
const photos = new Map()
test.beforeAll(async () => {
  if (photos.size) return
  const copies = new Map()
  const walk = (dir) => {
    if (!fs.existsSync(dir)) return
    for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
      const p = path.join(dir, e.name)
      if (e.isDirectory()) walk(p)
      else {
        const m = /^(.*)\.(\d+)\.webp$/.exec(path.relative(OPT, p).split(path.sep).join('/'))
        if (m) copies.set(`assets/${m[1]}`, [...(copies.get(`assets/${m[1]}`) || []), Number(m[2])])
      }
    }
  }
  walk(OPT)
  for (const rel of collectYamlImages([path.join(ROOT, 'content/pages'), path.join(ROOT, 'content/shared')])) {
    const file = path.join(ROOT, 'public', rel)
    if (!fs.existsSync(file)) continue
    const m = await sharp(file).metadata()
    const swap = m.orientation >= 5
    const w = swap ? m.height : m.width, h = swap ? m.width : m.height
    photos.set(rel, { w, h, offered: [...new Set([...(copies.get(rel) || []), w])].sort((a, b) => a - b) })
  }
})

async function scrollThrough(page) {
  await page.evaluate(async () => {
    const pause = (ms) => new Promise((r) => setTimeout(r, ms))
    for (let y = 0; y < document.documentElement.scrollHeight; y += Math.round(window.innerHeight * 0.6)) {
      window.scrollTo(0, y)
      await pause(120)
    }
  })
  // Wait for the photos themselves (not "network idle": a page with a looping animation or an embed
  // never gets there). Images still loading after 10 s are left out of the check below.
  await page.waitForFunction(() => [...document.images].every((i) => !i.getAttribute('src') || i.complete
    || i.loading === 'lazy' || !i.getClientRects().length), null, { timeout: 10_000 }).catch(() => {})
}

for (const vp of VIEWPORTS) {
  test.describe(`photos are sized right (${vp.name} ${vp.width}×${vp.height})`, () => {
    // A 2× screen: the browser picks from srcset by density, so this makes it pick for rule 2 (2 × shown).
    test.use({ viewport: { width: vp.width, height: vp.height }, deviceScaleFactor: 2 })
    for (const { path: route } of PRIMARY_ROUTES) {
      test(route, async ({ page }, testInfo) => {
        await go(page, route)
        await scrollThrough(page)
        const shown = await page.locator('img').evaluateAll((imgs) => imgs.map((i) => {
          const r = i.getBoundingClientRect()
          let opacity = 1
          for (let e = i; e; e = e.parentElement) opacity *= Number(getComputedStyle(e).opacity)
          return {
            opacity,
            url: i.currentSrc, complete: i.complete, natural: i.naturalWidth, laidOut: i.getClientRects().length > 0,
            w: r.width, h: r.height, fit: getComputedStyle(i).objectFit,
          }
        }))
        const errors = [], warnings = []
        for (const s of shown) {
          if (!s.url || !s.complete || !s.natural || !s.laidOut || !s.w) continue
          const p = new URL(s.url).pathname
          const copy = /\/assets\/optimized\/(.+)\.(\d+)\.webp$/.exec(p)
          const rel = copy ? `assets/${copy[1]}` : (/\/(assets\/images\/.+)$/.exec(p) || [])[1]
          const photo = rel && photos.get(decodeURIComponent(rel))
          if (!photo) continue // not a YAML photo (Sheet images, icons, logos)
          const served = copy ? Number(copy[2]) : photo.w
          const aspect = photo.w / photo.h
          const fills = s.fit === 'cover' ? Math.max(s.w, s.h * aspect) : s.fit === 'contain' ? Math.min(s.w, s.h * aspect) : s.w
          const need = Math.ceil(fills * 2)
          const widest = photo.offered.at(-1)
          const target = photo.offered.find((o) => o >= need * TOLERANCE) ?? widest
          const where = `${route} (${vp.name}): ${rel} is shown ${Math.round(fills)} px wide (needs ${need} px)`
          if (served > target) {
            errors.push(`Oversized photo on ${where} but downloads ${served} px; a ${target} px version exists. ` +
              'Fix in code: show this photo with <Photo src={…}> (src/components/ui/Photo.jsx) instead of a plain <img>. The photo and the YAML are fine.')
          } else if (served * TOLERANCE < need && widest > served) {
            errors.push(`Blurry photo on ${where} but downloads only ${served} px; a ${widest} px version exists. ` +
              'Fix in code: the component picks too small a size (src/components/ui/Photo.jsx, src/utils/imgSrc.js). The photo and the YAML are fine.')
          } else if (widest * TOLERANCE < need && s.opacity >= FAINT) {
            warnings.push(`Photo smaller than its space on ${where}; the file is ${widest} px. ` +
              `For a sharp picture here, upload a version at least ${need} px wide (editor's choice; not a failure).`)
          }
        }
        for (const w of [...new Set(warnings)]) {
          testInfo.annotations.push({ type: 'photo warning', description: w })
          console.warn(`⚠ ${w}`)
        }
        expect([...new Set(errors)], 'photos must load a size that fits (owner rules 2026-12-12)').toEqual([])
      })
    }
  })
}
