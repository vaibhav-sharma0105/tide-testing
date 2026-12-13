// Resource-type names, labels and colours for the Pramaan screens (/pramaan type cards, the Resource
// Centre's type badges and filter tiles via config/library.js). Grades: LIBRARY_GRADES in
// utils/libraryFilters.js. Page size: LIBRARY_PAGE_SIZE in config/library.js.
import ablHome from '../data/abl-home.json'
import typeColorRegister from '../data/pramaan-type-colors.json'
import { typeNameKey, typeHue, toneStyle } from '../utils/typeTones'

// Colour per resource type stays in code (maps to Tailwind class lookups in the
// consuming components). The visible label/pluralLabel text lives in
// content/pages/abl-home.yaml → resourceTypes.labels.<Tab>.
const TAB_COLORS = {
  Worksheet:  'blue',
  Games:      'emerald',
  Kits:       'violet',
  Flashcards: 'amber',
  _default:   'gray',
}

export const TAB_STYLE_MAP = Object.fromEntries(
  Object.entries(TAB_COLORS).map(([tab, color]) => [
    tab,
    { color, label: ablHome.resourceTypes.labels[tab].label, pluralLabel: ablHome.resourceTypes.labels[tab].pluralLabel },
  ])
)

// The one palette for resource types. Every place that colours a type (badges, the type cards on
// /pramaan, the filter list, card hover bars, the detail page) reads from here through its colour
// name, so a type is the same colour on every screen. Class names are written out in full so
// Tailwind can see them; solid fills carry white text or icons, so they are the -600/-700 shades.
export const TYPE_COLORS = {
  blue: {
    badge: 'bg-blue-50 text-blue-800 border-blue-200', eyebrow: 'text-blue-800', solid: 'bg-blue-800',
    soft: 'bg-blue-50 text-blue-800', tint: 'bg-gradient-to-br from-blue-50 to-blue-100/70 text-blue-800 border-blue-200',
    selectedTile: 'bg-blue-800 text-white border-blue-800 shadow-lg shadow-blue-800/30',
    poster: 'from-blue-50 via-white to-blue-100', heroBadge: 'bg-blue-400/20 text-blue-100 border-blue-300/50',
    tileHover: 'group-hover:bg-blue-800 group-hover:text-white', cardHover: 'hover:border-blue-300 hover:bg-blue-50/40',
    titleHover: 'group-hover:text-blue-800', cardTitleHover: 'group-hover/card:text-blue-800',
  },
  emerald: {
    badge: 'bg-emerald-50 text-emerald-800 border-emerald-200', eyebrow: 'text-emerald-800', solid: 'bg-emerald-800',
    soft: 'bg-emerald-50 text-emerald-900', tint: 'bg-gradient-to-br from-emerald-50 to-emerald-100/70 text-emerald-900 border-emerald-200',
    selectedTile: 'bg-emerald-800 text-white border-emerald-800 shadow-lg shadow-emerald-800/30',
    poster: 'from-emerald-50 via-white to-emerald-100', heroBadge: 'bg-emerald-400/20 text-emerald-100 border-emerald-300/50',
    tileHover: 'group-hover:bg-emerald-800 group-hover:text-white', cardHover: 'hover:border-emerald-300 hover:bg-emerald-50/40',
    titleHover: 'group-hover:text-emerald-800', cardTitleHover: 'group-hover/card:text-emerald-800',
  },
  violet: {
    badge: 'bg-violet-50 text-violet-800 border-violet-200', eyebrow: 'text-violet-800', solid: 'bg-violet-700',
    soft: 'bg-violet-50 text-violet-800', tint: 'bg-gradient-to-br from-violet-50 to-violet-100/70 text-violet-800 border-violet-200',
    selectedTile: 'bg-violet-700 text-white border-violet-700 shadow-lg shadow-violet-700/30',
    poster: 'from-violet-50 via-white to-violet-100', heroBadge: 'bg-violet-400/20 text-violet-100 border-violet-300/50',
    tileHover: 'group-hover:bg-violet-700 group-hover:text-white', cardHover: 'hover:border-violet-300 hover:bg-violet-50/40',
    titleHover: 'group-hover:text-violet-800', cardTitleHover: 'group-hover/card:text-violet-800',
  },
  amber: {
    badge: 'bg-amber-50 text-amber-900 border-amber-200', eyebrow: 'text-amber-900', solid: 'bg-amber-800',
    soft: 'bg-amber-50 text-amber-900', tint: 'bg-gradient-to-br from-amber-50 to-amber-100/70 text-amber-900 border-amber-200',
    selectedTile: 'bg-amber-800 text-white border-amber-800 shadow-lg shadow-amber-800/30',
    poster: 'from-amber-50 via-white to-amber-100', heroBadge: 'bg-amber-400/20 text-amber-100 border-amber-300/50',
    tileHover: 'group-hover:bg-amber-800 group-hover:text-white', cardHover: 'hover:border-amber-300 hover:bg-amber-50/40',
    titleHover: 'group-hover:text-amber-900', cardTitleHover: 'group-hover/card:text-amber-900',
  },
  gray: {
    badge: 'bg-tide-subtle text-tide-text/80 border-tide-border', eyebrow: 'text-tide-text/80', solid: 'bg-tide-muted',
    soft: 'bg-tide-subtle text-tide-text/80', tint: 'bg-tide-subtle text-tide-text border-tide-border',
    selectedTile: 'bg-tide-muted text-white border-tide-muted shadow-lg shadow-tide-muted/30',
    poster: 'from-tide-subtle via-white to-tide-subtle', heroBadge: 'bg-white/15 text-white/90 border-white/25',
    tileHover: 'group-hover:bg-tide-muted group-hover:text-white', cardHover: 'hover:border-primary/40 hover:bg-primary-faint',
    titleHover: 'group-hover:text-primary-dark', cardTitleHover: 'group-hover/card:text-primary-dark',
  },
}

// Any other type the Sheet adds (Book, Assessment, Lesson plans…) wears a colour of its own, given
// the first time the sync saw it and never changed after (owner decision 2026-12-13): its hue is in
// src/data/pramaan-type-colors.json (written only by the sync; utils/typeTones.js explains the
// rule) and every shade is made from it. Tailwind can't know those colours in advance, so these
// classes read CSS custom properties, which `style` (getTypeColors(...).style) sets on the element.
// Same keys as the named palettes above.
export const TONE_CLASSES = {
  badge: 'bg-[color:var(--tone-50)] text-[color:var(--tone-900)] border-[color:var(--tone-200)]',
  eyebrow: 'text-[color:var(--tone-900)]',
  solid: 'bg-[color:var(--tone-800)]',
  soft: 'bg-[color:var(--tone-50)] text-[color:var(--tone-900)]',
  tint: 'bg-gradient-to-br from-[color:var(--tone-50)] to-[color:var(--tone-100-soft)] text-[color:var(--tone-900)] border-[color:var(--tone-200)]',
  selectedTile: 'bg-[color:var(--tone-800)] text-white border-[color:var(--tone-800)] shadow-lg shadow-[color:var(--tone-shadow)]',
  poster: 'from-[color:var(--tone-50)] via-white to-[color:var(--tone-100)]',
  heroBadge: 'bg-[color:var(--tone-hero-bg)] text-[color:var(--tone-100)] border-[color:var(--tone-hero-border)]',
  tileHover: 'group-hover:bg-[color:var(--tone-800)] group-hover:text-white',
  cardHover: 'hover:border-[color:var(--tone-300)] hover:bg-[color:var(--tone-hover-bg)]',
  titleHover: 'group-hover:text-[color:var(--tone-900)]',
  cardTitleHover: 'group-hover/card:text-[color:var(--tone-900)]',
}

export { typeNameKey }

const toneCache = new Map()

// Colour classes for a resource type: its fixed colour (TAB_COLORS), else its registered colour.
// `style` is undefined for the fixed ones and carries the custom properties for the others; spread
// it on the element that carries the classes (or any element around it).
export function getTypeColors(tab) {
  if (TAB_COLORS[tab]) return TYPE_COLORS[TAB_COLORS[tab]]
  const key = typeNameKey(tab)
  if (!key) return TYPE_COLORS.gray
  if (!toneCache.has(key)) {
    const hue = typeHue(typeColorRegister, tab)
    toneCache.set(key, hue === null ? TYPE_COLORS.gray : { ...TONE_CLASSES, style: toneStyle(hue) })
  }
  return toneCache.get(key)
}

// The Resource Centre's type filter is pills in each type's own colour (owner decision 2026-12-13):
// the TYPE_PILLS_VISIBLE largest first, the rest behind "+ n more". /pramaan keeps its large type
// cards (owner decision 2026-12-13: pills looked too slight there) up to TYPE_COMPACT_AFTER types,
// then shows the same kind of pills, so a long list stays short.
export const TYPE_PILLS_VISIBLE = 8
export const TYPE_COMPACT_AFTER = 10

// Style entry for a resource type, falling back to the neutral `_default`
// entry for any tab name the Sheet adds that isn't listed above.
export const getTabStyle = (tab) => TAB_STYLE_MAP[tab] ?? TAB_STYLE_MAP._default
