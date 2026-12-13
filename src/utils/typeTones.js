// Colours for Pramaan resource types the Sheet adds (owner decision 2026-12-13). Pure functions,
// shared by the site (config/abl.js) and the Resource Centre sync (scripts/sync-pramaan-library.js).
//
// - The four original types keep their fixed Tailwind colours (config/abl.js TAB_COLORS).
// - The first time the sync sees any other type, it gives it a NEW colour: the hue on the colour
//   wheel farthest from every colour already in use (the four fixed ones and every type registered
//   before), and writes it to src/data/pramaan-type-colors.json. That register only grows: a type
//   keeps its colour on every deploy, and a colour is never handed to another type, even after its
//   type has left the Sheet (if it comes back, it gets its old colour again).
// - Every shade is made from that one hue at fixed lightness (OKLCH), so each new colour passes the
//   same contrast rules as the fixed ones (AAA 7:1, checked for all 360 hues by a unit test).

// Capitals, spaces and a final "s" are ignored: "Lesson plans" = "lesson plan".
export const typeNameKey = (type) => (typeof type === 'string' ? type.trim().toLowerCase().replace(/\s+/g, ' ').replace(/s$/, '') : '')

// The four types with fixed colours (by typeNameKey) and the hex of the shade each one shows as its
// solid fill (Tailwind blue-800, emerald-800, violet-700, amber-800 — config/abl.js TYPE_COLORS), so
// new colours keep away from them. A unit test keeps this in step with TAB_COLORS.
export const FIXED_TYPE_HEX = {
  worksheet: '#1e40af',
  game: '#065f46',
  kit: '#6d28d9',
  flashcard: '#92400e',
}

// ── OKLCH ↔ sRGB (Björn Ottosson's OKLab) ──
const toLinear = (c) => (c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)
const toGamma = (c) => (c <= 0.0031308 ? 12.92 * c : 1.055 * c ** (1 / 2.4) - 0.055)

function oklchToLinearRgb(L, C, hDeg) {
  const h = (hDeg * Math.PI) / 180
  const a = C * Math.cos(h)
  const b = C * Math.sin(h)
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ]
}

const inGamut = (rgb) => rgb.every((c) => c >= -1e-4 && c <= 1 + 1e-4)

// The colour at this lightness and hue, with as much of the wanted chroma as sRGB can show.
function oklchToHex(L, C, h) {
  let lo = 0
  let hi = C
  if (!inGamut(oklchToLinearRgb(L, hi, h))) {
    for (let i = 0; i < 24; i++) {
      const mid = (lo + hi) / 2
      if (inGamut(oklchToLinearRgb(L, mid, h))) lo = mid
      else hi = mid
    }
    hi = lo
  }
  const rgb = oklchToLinearRgb(L, hi, h).map((c) => Math.round(Math.min(1, Math.max(0, toGamma(c))) * 255))
  return `#${rgb.map((c) => c.toString(16).padStart(2, '0')).join('')}`
}

export function hexToHue(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255))
  const l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b)
  const m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b)
  const s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b)
  const A = 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s
  const B = 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s
  return ((Math.atan2(B, A) * 180) / Math.PI + 360) % 360
}

// WCAG contrast ratio between two hex colours (used by the tests).
export function contrastRatio(hexA, hexB) {
  const lum = (hex) => {
    const [r, g, b] = [1, 3, 5].map((i) => toLinear(parseInt(hex.slice(i, i + 2), 16) / 255))
    return 0.2126 * r + 0.7152 * g + 0.0722 * b
  }
  const [x, y] = [lum(hexA), lum(hexB)].sort((p, q) => q - p)
  return (x + 0.05) / (y + 0.05)
}

// Shades in the spirit of Tailwind's 50…900 scale: [lightness, chroma].
const SHADES = {
  50: [0.975, 0.018],
  100: [0.945, 0.04],
  200: [0.895, 0.075],
  300: [0.82, 0.11],
  400: [0.72, 0.15],
  800: [0.42, 0.13],
  900: [0.36, 0.11],
}

export function toneShades(hue) {
  return Object.fromEntries(Object.entries(SHADES).map(([k, [L, C]]) => [k, oklchToHex(L, C, hue)]))
}

const withAlpha = (hex, a) => `rgb(${[1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)).join(' ')} / ${a})`

// The CSS custom properties config/abl.js TONE_CLASSES reads (set with `style` on the element).
export function toneStyle(hue) {
  const s = toneShades(hue)
  return {
    '--tone-50': s[50],
    '--tone-100': s[100],
    '--tone-200': s[200],
    '--tone-300': s[300],
    '--tone-800': s[800],
    '--tone-900': s[900],
    '--tone-100-soft': withAlpha(s[100], 0.7),
    '--tone-hover-bg': withAlpha(s[50], 0.4),
    '--tone-shadow': withAlpha(s[800], 0.3),
    '--tone-hero-bg': withAlpha(s[400], 0.2),
    '--tone-hero-border': withAlpha(s[300], 0.5),
  }
}

const hueGap = (a, b) => {
  const d = Math.abs(a - b) % 360
  return d > 180 ? 360 - d : d
}

// The whole-degree hue farthest from every hue in `used` (ties → the smallest hue).
export function farthestHue(used) {
  if (used.length === 0) return 0
  let best = 0
  let bestGap = -1
  for (let h = 0; h < 360; h++) {
    const gap = Math.min(...used.map((u) => hueGap(h, u)))
    if (gap > bestGap) { best = h; bestGap = gap }
  }
  return best
}

const FIXED_HUES = Object.values(FIXED_TYPE_HEX).map(hexToHue)

/**
 * Adds every type in `typeNames` that has no colour yet to the register (fixed types and blanks are
 * skipped; several new types at once are taken A→Z). Returns a new register and the entries added;
 * existing entries are never changed or removed.
 * @param {{types?: {key:string, name:string, hue:number, added:string}[]}} register
 * @param {string[]} typeNames
 * @param {string} today  YYYY-MM-DD
 */
export function registerTypes(register, typeNames, today) {
  const types = Array.isArray(register?.types) ? [...register.types] : []
  const known = new Set(types.map((t) => t.key))
  const fresh = new Map()
  for (const name of typeNames) {
    const key = typeNameKey(name)
    if (!key || FIXED_TYPE_HEX[key] || known.has(key) || fresh.has(key)) continue
    fresh.set(key, name.trim().replace(/\s+/g, ' '))
  }
  const added = []
  for (const key of [...fresh.keys()].sort()) {
    const hue = farthestHue([...FIXED_HUES, ...types.map((t) => t.hue)])
    const entry = { key, name: fresh.get(key), hue, added: today }
    types.push(entry)
    added.push(entry)
  }
  return { register: { ...register, types }, added }
}

/** The hue for a type: its registered one, else the one the next sync would give it. */
export function typeHue(register, type) {
  const key = typeNameKey(type)
  const hit = register?.types?.find((t) => t.key === key)
  if (hit) return hit.hue
  return registerTypes(register, [type], '').added[0]?.hue ?? null
}
