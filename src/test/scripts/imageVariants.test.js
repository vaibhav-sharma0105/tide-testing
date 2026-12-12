import { describe, it, expect, beforeAll, afterAll } from 'vitest'
import fs from 'fs'
import os from 'os'
import path from 'path'
import sharp from 'sharp'
import { localImagePath, collectYamlImages, planWidths, variantPath, buildVariants, SYNC_FOLDERS, worthIt, ssim, bestCopy, SSIM_MIN } from '../../../scripts/lib/image-variants.js'

describe('image variants: which photos', () => {
  it('takes local jpg/png/webp paths from YAML values, with or without the leading slash', () => {
    expect(localImagePath('/assets/images/a.jpg')).toBe('assets/images/a.jpg')
    expect(localImagePath('assets/images/b.PNG')).toBe('assets/images/b.PNG')
    expect(localImagePath('/assets/images/c.webp')).toBe('assets/images/c.webp')
  })
  it('never touches the Sheet integrations\u2019 folders, other files or links', () => {
    for (const f of SYNC_FOLDERS) expect(localImagePath(`/${f}x.webp`)).toBeNull()
    expect(localImagePath('/assets/images/logo.svg')).toBeNull()
    expect(localImagePath('/assets/images/anim.gif')).toBeNull()
    expect(localImagePath('/assets/docs/report.pdf')).toBeNull()
    expect(localImagePath('https://example.com/a.jpg')).toBeNull()
    expect(localImagePath('/assets/../secret.jpg')).toBeNull()
    expect(localImagePath('Some text.jpg')).toBeNull()
  })
  it('plans the steps below the photo\u2019s width plus its own width, capped at 2560', () => {
    expect(planWidths(300)).toEqual([300])
    expect(planWidths(1000)).toEqual([320, 480, 640, 960, 1000])
    expect(planWidths(5000)).toEqual([320, 480, 640, 960, 1280, 1600, 2000, 2560])
  })
  it('rule 3, worth it: at least 20% or 10 KB smaller', () => {
    expect(worthIt(79_000, 100_000)).toBe(true)   // 21% smaller
    expect(worthIt(90_000, 100_000)).toBe(false)  // 10% and 10 000 B: under both (10 KB = 10 240 B)
    expect(worthIt(95_000, 100_000)).toBe(false)  // 5%, 5 KB
    expect(worthIt(980_000, 1_000_000)).toBe(true) // 2%, but 20 000 B ≥ 10 KB
    expect(worthIt(100_000, 100_000)).toBe(false)
  })
  it('SSIM: 1 for identical, lower for noise', () => {
    const a = Float64Array.from({ length: 64 * 64 }, (_, i) => (i * 37) % 255)
    const b = a.map((v, i) => v + ((i * 7919) % 41) - 20)
    expect(ssim(a, a, 64, 64)).toBeCloseTo(1, 10)
    expect(ssim(a, b, 64, 64)).toBeLessThan(0.99)
  })
  it('publishes copies under assets/optimized/, keeping the full name', () => {
    expect(variantPath('assets/images/thrive/a.jpg', 320)).toBe('assets/optimized/images/thrive/a.jpg.320.webp')
  })
})

describe('image variants: making copies', () => {
  let dir
  beforeAll(async () => {
    dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tide-iv-'))
    fs.mkdirSync(path.join(dir, 'public/assets/images/partners'), { recursive: true })
    fs.mkdirSync(path.join(dir, 'content/pages'), { recursive: true })
    // a noisy 1200×800 photo (compresses like a real one) and a tiny one
    const noise = Buffer.alloc(1200 * 800 * 3).map(() => Math.floor(Math.random() * 256))
    await sharp(noise, { raw: { width: 1200, height: 800, channels: 3 } }).jpeg({ quality: 95 }).toFile(path.join(dir, 'public/assets/images/photo.jpg'))
    await sharp({ create: { width: 40, height: 40, channels: 3, background: '#1E6BAA' } }).png().toFile(path.join(dir, 'public/assets/images/tiny.png'))
    await sharp({ create: { width: 900, height: 900, channels: 3, background: '#F59E0B' } }).jpeg().toFile(path.join(dir, 'public/assets/images/partners/logo.jpg'))
    fs.writeFileSync(path.join(dir, 'content/pages/p.yaml'), [
      'hero:', '  image: "/assets/images/photo.jpg"', '  thumb: "assets/images/tiny.png"',
      '  partner: "/assets/images/partners/logo.jpg"', '  logo: "/assets/images/tiny.png"', '  favicon: "/assets/images/tiny.png"', '  missing: "/assets/images/nope.jpg"', '  text: "Hello"',
    ].join('\n'))
  })
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }))

  it('rule 1: every kept copy scores SSIM ≥ the threshold against the original', async () => {
    const original = fs.readFileSync(path.join(dir, 'public/assets/images/photo.jpg'))
    const r = await bestCopy(sharp, original, 640)
    expect(r === null || r.score >= SSIM_MIN).toBe(true)
  })

  it('collects only the YAML photos outside the Sheet folders, without icon/logo keys', () => {
    expect(collectYamlImages([path.join(dir, 'content/pages')])).toEqual([
      'assets/images/nope.jpg', 'assets/images/photo.jpg', 'assets/images/tiny.png',
    ])
  })

  it('makes smaller WebP copies, keeps originals, and skips what would not shrink or is missing', async () => {
    const before = fs.readFileSync(path.join(dir, 'public/assets/images/photo.jpg'))
    const { manifest, files, problems } = await buildVariants({
      publicDir: path.join(dir, 'public'), contentDirs: [path.join(dir, 'content/pages')],
      cacheDir: path.join(dir, 'cache'), sharp,
    })
    expect(problems).toEqual([])
    expect(manifest['assets/images/photo.jpg']).toMatchObject({ w: 1200, h: 800 })
    expect(manifest['assets/images/photo.jpg'].v.length).toBeGreaterThan(0)
    expect(manifest['assets/images/partners/logo.jpg']).toBeUndefined()
    expect(manifest['assets/images/nope.jpg']).toBeUndefined()
    const copy = files.find((f) => f.fileName === 'assets/optimized/images/photo.jpg.320.webp')
    expect((await sharp(copy.source).metadata()).width).toBe(320)
    expect((await sharp(copy.source).metadata()).format).toBe('webp')
    for (const f of files) expect(f.source.length).toBeLessThan(before.length)
    expect(fs.readFileSync(path.join(dir, 'public/assets/images/photo.jpg')).equals(before)).toBe(true)
    // second run: everything from the cache, same result
    const again = await buildVariants({ publicDir: path.join(dir, 'public'), contentDirs: [path.join(dir, 'content/pages')], cacheDir: path.join(dir, 'cache'), sharp })
    expect(again.manifest).toEqual(manifest)
  })
})

describe('image variants: icons and logos are never optimised', () => {
  it('a file only under logo/favicon/icon keys is left out', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'tide-iv-icons-'))
    fs.writeFileSync(path.join(dir, 'a.yaml'), 'logo: "/assets/images/l.png"\nfavicon: "/assets/images/f.png"\nvideoLogo: "assets/images/v.png"\nphoto: "/assets/images/p.jpg"\n')
    expect(collectYamlImages([dir])).toEqual(['assets/images/p.jpg'])
    fs.rmSync(dir, { recursive: true, force: true })
  })
})
