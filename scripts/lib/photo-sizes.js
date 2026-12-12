// scripts/lib/photo-sizes.js
// The `sizes` attribute of a YAML photo, written into the prerendered HTML (scripts/prerender.mjs),
// so the browser picks the right copy from srcset before any JavaScript runs (owner decision
// 2026-12-12, option C: native responsive images, as Google's web.dev guidance recommends).
//
// Nobody types these values: the prerender measures how wide each photo is shown (CSS px, with
// object-fit: cover included) at MEASURE_WIDTHS — both sides of every Tailwind breakpoint plus the
// sizes the CI check uses — and this turns the measurements into a `sizes` list. Between two
// measured widths the layout is linear (Tailwind changes layout only at breakpoints), so each range
// gets the straight line through its two ends; exact at every measured width.

export const MEASURE_WIDTHS = [360, 390, 639, 640, 767, 768, 1023, 1024, 1279, 1280, 1440, 1535, 1536, 1920]

/** Viewport height used when measuring at width `w` (cover photos in full-height boxes depend on it). */
export function measureHeight(w) {
  return w < 768 ? 844 : w < 1024 ? 1024 : 900
}

const px = (n) => `${Math.max(1, Math.ceil(n))}px`

function segmentValue(a, b) {
  if (!a.f || !b.f) return px(Math.max(a.f, b.f)) // hidden at one end: it loads nothing there anyway
  if (b.w - a.w <= 1) return px(b.f)
  const slope = (b.f - a.f) / (b.w - a.w)
  if (Math.abs(slope) < 0.002) return px(Math.max(a.f, b.f))
  const vw = +(slope * 100).toFixed(3)
  const off = Math.ceil(a.f - slope * a.w)
  return off === 0 ? `${vw}vw` : `calc(${vw}vw ${off < 0 ? '-' : '+'} ${Math.abs(off)}px)`
}

/**
 * points: [{ w: viewport width, f: shown CSS px (0 = hidden) }] → a `sizes` string, e.g.
 * "(max-width: 639px) calc(100vw - 32px), (max-width: 1023px) 46.5vw, 560px".
 * Returns null when the photo is hidden at every width.
 */
export function buildSizes(points) {
  const p = [...points].sort((x, y) => x.w - y.w)
  if (!p.some((x) => x.f > 0)) return null
  if (p.length === 1) return px(p[0].f)
  const parts = []
  for (let i = 0; i < p.length - 1; i++) {
    const value = segmentValue(p[i], p[i + 1])
    const last = i === p.length - 2
    const cond = last ? null : `(max-width: ${p[i + 1].w}px)`
    const prev = parts[parts.length - 1]
    if (prev && prev.value === value) { prev.cond = cond; continue } // same rule: widen the range
    parts.push({ cond, value })
  }
  return parts.map((x) => (x.cond ? `${x.cond} ${x.value}` : x.value)).join(', ')
}

/** Hidden at some measured width (shown at others): such a photo gets loading="lazy" in the HTML,
    so a screen where it is hidden never downloads it. */
export function hiddenSomewhere(points) {
  return points.some((x) => !x.f) && points.some((x) => x.f > 0)
}
