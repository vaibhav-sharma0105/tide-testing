/**
 * Filters and option lists for the Pramaan Library page (/pramaan/resource-centre).
 * Pure functions — no side effects. Values come from free-typed Sheet cells, so matching
 * ignores case and extra spaces ("Mathematics " and "mathematics" are one subject).
 */

import data from '../data/pramaan-library.json'
import { normKey, cleanLabel, optionsFor } from './listingFilters'

// Generic helpers live in listingFilters.js (shared with the Publications pages); re-exported so
// existing imports keep working.
export { normKey, optionsFor, orderFilterOptions } from './listingFilters'

// Foundational, then Grade 1 … Grade 12: the order used everywhere a list of grades is shown.
export const LIBRARY_GRADES = ['FOUNDATIONAL', ...Array.from({ length: 12 }, (_, i) => `GRADE ${i + 1}`)]

/** A resource's grades in LIBRARY_GRADES order (unknown values dropped). */
export const sortGrades = (grades) => LIBRARY_GRADES.filter(g => (grades ?? []).includes(g))

/** 'GRADE 3' → 'Grade 3', 'FOUNDATIONAL' → 'Foundational' (labels from pramaan-library.yaml). */
export const gradeLabel = (g) => g === 'FOUNDATIONAL' ? data.filters.foundational : data.filters.gradeTemplate.replace('{n}', g.replace('GRADE ', ''))

/**
 * The ?type= value as a filter key. Accepts the normalised key ("kit") and, so links made for the
 * former Resource Centre keep working, a type name in any case or number ("Kits", "Flashcards"):
 * it matches the library's type of the same name ignoring case and a trailing "s".
 */
export function typeParamKey(value, resources) {
  const key = normKey(value)
  if (!key) return ''
  const types = new Set((resources ?? []).map(r => normKey(r.type)).filter(Boolean))
  if (types.has(key)) return key
  const one = (s) => s.replace(/s$/, '')
  return [...types].find(t => one(t) === one(key)) ?? key
}

const byText = (a, b) => (a ?? '').localeCompare(b ?? '')
const byKey = (field) => (a, b) => byText(normKey(a[field]), normKey(b[field]))

// One fixed order (the sort menu was removed, owner request 2026-11-30): subject, then type, then
// name, A → Z; rows without a subject go last.
const ORDER = [byKey('subject'), byKey('type'), (a, b) => byText(a.name, b.name)]
const noSubjectLast = (a, b) => Number(!normKey(a.subject)) - Number(!normKey(b.subject))

// Multi-select filters: a resource matches a filter when it matches ANY chosen value (OR);
// different filters combine with AND. An empty list means "all".
const FIELD_OF = { subjects: 'subject', types: 'type', owners: 'ownership' }

/**
 * @param {object[]} resources snapshot resources
 * @param {{search:string, subjects:string[], types:string[], grades:string[], owners:string[]}} filters
 *   subjects/types/owners hold normalised keys (see optionsFor); grades hold LIBRARY_GRADES keys.
 */
export function applyLibraryFilters(resources, filters) {
  let result = resources
  for (const [key, field] of Object.entries(FIELD_OF)) {
    const chosen = filters[key] ?? []
    if (chosen.length) result = result.filter(r => chosen.includes(normKey(r[field])))
  }
  if (filters.grades?.length) result = result.filter(r => filters.grades.some(g => r.grades?.includes(g)))
  if (filters.search) {
    const q = filters.search.trim().toLowerCase()
    result = result.filter(r => [r.name, r.concept, r.description].some(t => t?.toLowerCase().includes(q)))
  }
  return result.slice().sort((a, b) => noSubjectLast(a, b) || ORDER.reduce((r, cmp) => r || cmp(a, b), 0))
}

/** Splits free text into plain and link parts, for "Any additional link/information". */
export function linkParts(text) {
  if (!text) return []
  return text.split(/(https?:\/\/[^\s,]+)/g).filter(Boolean).map(part => ({ text: part, href: /^https?:\/\//.test(part) ? part : null }))
}

/** Normalised owner keys shown right after "All owners" (owner's rule: TIDE Foundation first). */
export const OWNER_PINNED = ['tide foundation']

/**
 * Filter options whose counts follow the other active filters (faceted counts): each filter
 * counts the resources that match every *other* filter, so the numbers always match what
 * choosing that value would add. Values with no match are left out, except chosen ones (kept
 * with count 0 so the picker still shows them). Grades follow LIBRARY_GRADES order (Foundational,
 * Grade 1 … 12) and, like the others, list only grades that have resources (owner rule
 * 2026-11-30: no options without data). totals = the "All …" count per filter.
 */
export function facetOptions(resources, filters) {
  const facet = (key, field) => {
    const pool = applyLibraryFilters(resources, { ...filters, [key]: [] })
    const opts = optionsFor(pool, field)
    for (const chosen of filters[key] ?? []) {
      if (opts.some(o => o.value === chosen)) continue
      const sample = resources.find(r => normKey(r[field]) === chosen)
      opts.push({ value: chosen, label: sample ? cleanLabel(sample[field]) : chosen, count: 0 })
    }
    return { opts, total: pool.length }
  }
  const subject = facet('subjects', 'subject')
  const type = facet('types', 'type')
  const owner = facet('owners', 'ownership')
  const gradePool = applyLibraryFilters(resources, { ...filters, grades: [] })
  const grades = LIBRARY_GRADES
    .map(g => ({ value: g, label: gradeLabel(g), count: gradePool.filter(r => r.grades?.includes(g)).length }))
    .filter(g => g.count > 0 || filters.grades?.includes(g.value))
  return {
    subjects: subject.opts, types: type.opts, owners: owner.opts, grades,
    totals: { subject: subject.total, type: type.total, owner: owner.total, grade: gradePool.length },
  }
}
