import { describe, it, expect } from 'vitest'
import { buildSizes, hiddenSomewhere, MEASURE_WIDTHS, measureHeight } from '../../../scripts/lib/photo-sizes.js'

// Evaluates a sizes string the way a browser does, at viewport width vw (CSS px).
function evalSizes(sizes, vw) {
  for (const part of sizes.split(/,\s*(?![^()]*\))/)) {
    const m = /^\(max-width: (\d+)px\) (.+)$/.exec(part)
    const value = m ? m[2] : part
    if (m && vw > Number(m[1])) continue
    const calc = /^calc\(([-\d.]+)vw ([+-]) (\d+)px\)$/.exec(value)
    if (calc) return (Number(calc[1]) * vw) / 100 + (calc[2] === '-' ? -1 : 1) * Number(calc[3])
    if (/vw$/.test(value)) return (parseFloat(value) * vw) / 100
    return parseFloat(value)
  }
  return NaN
}

describe('photo sizes (prerender)', () => {
  it('measures both sides of every Tailwind breakpoint and the CI check sizes', () => {
    for (const w of [639, 640, 767, 768, 1023, 1024, 1279, 1280, 1535, 1536, 390, 1440]) expect(MEASURE_WIDTHS).toContain(w)
    expect(measureHeight(390)).toBe(844)
    expect(measureHeight(1440)).toBe(900)
  })

  it('a full-width fluid photo: exact at every measured width, linear between', () => {
    const points = MEASURE_WIDTHS.map((w) => ({ w, f: w - 32 }))
    const sizes = buildSizes(points)
    for (const w of [360, 390, 500, 1000, 1440, 1920, 2400]) expect(Math.abs(evalSizes(sizes, w) - (w - 32))).toBeLessThanOrEqual(1)
  })

  it('a layout that jumps at a breakpoint (1 column → 3 columns at 768)', () => {
    const f = (w) => (w < 768 ? w - 32 : Math.min(w, 1280) / 3 - 20)
    const sizes = buildSizes(MEASURE_WIDTHS.map((w) => ({ w, f: f(w) })))
    for (const w of [390, 700, 767, 768, 900, 1200, 1440]) expect(Math.abs(evalSizes(sizes, w) - f(w))).toBeLessThanOrEqual(1)
  })

  it('a fixed-size portrait: one value', () => {
    expect(buildSizes(MEASURE_WIDTHS.map((w) => ({ w, f: 160 })))).toBe('160px')
  })

  it('hidden everywhere → no sizes; hidden on small screens → lazy', () => {
    expect(buildSizes(MEASURE_WIDTHS.map((w) => ({ w, f: 0 })))).toBeNull()
    const pts = MEASURE_WIDTHS.map((w) => ({ w, f: w >= 1280 ? 208 : 0 }))
    expect(hiddenSomewhere(pts)).toBe(true)
    expect(evalSizes(buildSizes(pts), 1440)).toBe(208)
  })
})
