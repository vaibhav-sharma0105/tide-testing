import { describe, it, expect, vi, afterEach } from 'vitest'

// imgSrc captures import.meta.env.BASE_URL once at module load, so each base
// path needs a fresh module instance.
async function loadImgSrc(base) {
  vi.resetModules()
  vi.stubEnv('BASE_URL', base)
  const mod = await import('../../utils/imgSrc')
  return mod.imgSrc
}

afterEach(() => {
  vi.unstubAllEnvs()
  vi.resetModules()
})

describe('imgSrc with BASE_URL "/"', () => {
  it('returns "" for null, undefined and empty string', async () => {
    const imgSrc = await loadImgSrc('/')
    expect(imgSrc(null)).toBe('')
    expect(imgSrc(undefined)).toBe('')
    expect(imgSrc('')).toBe('')
  })

  it('strips exactly one leading slash', async () => {
    const imgSrc = await loadImgSrc('/')
    expect(imgSrc('/assets/images/a.jpg')).toBe('/assets/images/a.jpg')
    // Only the first slash goes: a protocol-relative-looking path keeps the rest.
    expect(imgSrc('//assets/a.jpg')).toBe('/' + '/assets/a.jpg')
  })

  it('prepends the base to a path with no leading slash', async () => {
    const imgSrc = await loadImgSrc('/')
    expect(imgSrc('assets/images/a.jpg')).toBe('/assets/images/a.jpg')
  })

  it('passes http:, https: and data: URLs through unchanged', async () => {
    const imgSrc = await loadImgSrc('/')
    expect(imgSrc('http://example.com/a.png')).toBe('http://example.com/a.png')
    expect(imgSrc('https://example.com/a.png')).toBe('https://example.com/a.png')
    expect(imgSrc('data:image/png;base64,AAAA')).toBe('data:image/png;base64,AAAA')
  })

  it('does not treat other schemes or protocol-relative URLs as absolute', async () => {
    const imgSrc = await loadImgSrc('/')
    // Documented actual behavior: only http://, https:// and data: are passthrough.
    expect(imgSrc('HTTPS://example.com/a.png')).toBe('/HTTPS://example.com/a.png')
    expect(imgSrc('blob:abc')).toBe('/blob:abc')
  })
})

describe('imgSrc with a sub-path BASE_URL', () => {
  const BASE = '/tide-testing/'

  it('prefixes both slash and no-slash paths with the base', async () => {
    const imgSrc = await loadImgSrc(BASE)
    expect(imgSrc('/assets/images/a.jpg')).toBe('/tide-testing/assets/images/a.jpg')
    expect(imgSrc('assets/images/a.jpg')).toBe('/tide-testing/assets/images/a.jpg')
  })

  it('leaves absolute and data: URLs alone', async () => {
    const imgSrc = await loadImgSrc(BASE)
    expect(imgSrc('https://example.com/a.png')).toBe('https://example.com/a.png')
    expect(imgSrc('data:image/svg+xml,<svg/>')).toBe('data:image/svg+xml,<svg/>')
  })

  it('is NOT idempotent: applying it twice doubles the base', async () => {
    const imgSrc = await loadImgSrc(BASE)
    const once = imgSrc('assets/images/a.jpg')
    expect(imgSrc(once)).toBe('/tide-testing/tide-testing/assets/images/a.jpg')
  })
})

// Sized copies made by the build (scripts/imageVariantsPlugin.js) — owner decisions 2026-12-12.
describe('imgSrc with build-made sized copies', () => {
  const V = {
    'assets/images/big.jpg': { w: 3000, h: 2000, v: [320, 480, 640, 960, 1280, 1600, 2000, 2560] },
    'assets/images/small.jpg': { w: 400, h: 400, v: [320, 400] },
    'assets/images/no-full.png': { w: 900, h: 600, v: [320, 480, 640] }, // 900 px copy failed a rule → original
  }

  it('picks the smallest copy at least twice the display width', async () => {
    const imgSrc = await loadImgSrc('/tide-testing/')
    expect(imgSrc('/assets/images/big.jpg', 136, V)).toBe('/tide-testing/assets/optimized/images/big.jpg.320.webp')
    expect(imgSrc('assets/images/big.jpg', 300, V)).toBe('/tide-testing/assets/optimized/images/big.jpg.640.webp')
  })

  it('without a width serves the widest: a same-width copy beats the original', async () => {
    const imgSrc = await loadImgSrc('/')
    expect(imgSrc('/assets/images/small.jpg', undefined, V)).toBe('/assets/optimized/images/small.jpg.400.webp')
    // wider than the 2560 cap: the original, never less than it would give
    expect(imgSrc('/assets/images/big.jpg', undefined, V)).toBe('/assets/images/big.jpg')
  })

  it('never serves less than the original would: no copy wide enough → the original', async () => {
    const imgSrc = await loadImgSrc('/')
    expect(imgSrc('/assets/images/no-full.png', undefined, V)).toBe('/assets/images/no-full.png')
    expect(imgSrc('/assets/images/no-full.png', 400, V)).toBe('/assets/images/no-full.png')
    expect(imgSrc('/assets/images/no-full.png', 200, V)).toBe('/assets/optimized/images/no-full.png.480.webp')
  })

  it('leaves unknown photos (Sheet folders, logos, new files, external links) untouched', async () => {
    const imgSrc = await loadImgSrc('/')
    expect(imgSrc('/assets/images/partners/x.webp', 120, V)).toBe('/assets/images/partners/x.webp')
    expect(imgSrc('https://example.com/a.jpg', 120, V)).toBe('https://example.com/a.jpg')
  })

  it('uses the originals when the build defined no copies (dev, tests)', async () => {
    const imgSrc = await loadImgSrc('/')
    expect(imgSrc('/assets/images/big.jpg', 136)).toBe('/assets/images/big.jpg')
  })
})

describe('neededWidth: pixels a photo element needs (2 × what it fills)', () => {
  const el = (w, h, fit) => {
    const e = document.createElement('img')
    e.style.objectFit = fit || ''
    e.getClientRects = () => (w || h ? [{}] : [])
    e.getBoundingClientRect = () => ({ width: w, height: h })
    // In the page, like a real photo: an element outside the document has no computed style (jsdom 31+, as browsers).
    document.body.append(e)
    return e
  }
  const landscape = { w: 1600, h: 900 }

  it('plain or contain: twice the box width', async () => {
    const { neededWidth } = await import('../../utils/imgSrc')
    expect(neededWidth(el(300, 200), landscape)).toBe(600)
    expect(neededWidth(el(300, 300, 'contain'), landscape)).toBe(600)
  })
  it('cover in a tall box: the picture is scaled to the height, so it needs more width', async () => {
    const { neededWidth } = await import('../../utils/imgSrc')
    // 390 × 844 box, 16:9 picture → shown 1500 px wide
    expect(neededWidth(el(390, 844, 'cover'), landscape)).toBe(Math.ceil(844 * 16 / 9 * 2))
  })
  it('hidden: 0 (nothing loads until it is shown)', async () => {
    const { neededWidth } = await import('../../utils/imgSrc')
    expect(neededWidth(el(0, 0), landscape)).toBe(0)
  })
})

describe('photoSrcset: what the browser picks from', () => {
  it('lists the copies, plus the original when it is wider than every copy', async () => {
    vi.resetModules(); vi.stubEnv('BASE_URL', '/tide-testing/')
    const { photoSrcset } = await import('../../utils/imgSrc')
    const V = { 'assets/images/a.jpg': { w: 900, h: 600, v: [320, 640] }, 'assets/images/b.jpg': { w: 400, h: 400, v: [320, 400] } }
    expect(photoSrcset('assets/images/a.jpg', V)).toBe(
      '/tide-testing/assets/optimized/images/a.jpg.320.webp 320w, /tide-testing/assets/optimized/images/a.jpg.640.webp 640w, /tide-testing/assets/images/a.jpg 900w')
    expect(photoSrcset('assets/images/b.jpg', V)).toBe(
      '/tide-testing/assets/optimized/images/b.jpg.320.webp 320w, /tide-testing/assets/optimized/images/b.jpg.400.webp 400w')
    expect(photoSrcset('assets/images/none.jpg', V)).toBe('')
  })
})
