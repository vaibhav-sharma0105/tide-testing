// Rules for the Past MCC Sessions (the "MCC and MCCx Overview for Website (Responses)" Sheet), shared by
// the MCCx page (src/pages/get-involved/OrganizeMCCx.jsx) and the sync's rules
// (scripts/lib/mcc-sessions-snapshot.js), so the page and the sync report agree. Pure functions only.
// Column rules: docs/MCC-SESSIONS-SHEET-SCHEMA.md.

// "MCCx Apple Global School 2026" → format "MCCx", host "Apple Global School". The Form asks for that
// shape; anything else is shown as typed (no format, host = the whole name).
const PREFIX = /^\s*(MCCx|MCC)\b[\s:–—-]*/i
const TRAILING_YEAR = /[\s,–—-]*\(?((?:19|20)\d{2})\)?\s*$/

/** 'MCCx' | 'MCC' | null — read from the start of the session's name. */
export function sessionFormat(name) {
  const m = PREFIX.exec(String(name ?? ''))
  if (!m) return null
  return m[1].toLowerCase() === 'mccx' ? 'MCCx' : 'MCC'
}

/** The host (school / organisation): the name without the MCC/MCCx prefix and the year at the end. */
export function sessionHost(name) {
  const s = String(name ?? '').trim()
  const host = s.replace(PREFIX, '').replace(TRAILING_YEAR, '').trim()
  return host || s
}

/** The session's year: from its date (yyyy-MM-dd), else the year at the end of its name; or null. */
export function sessionYear(session) {
  const d = /^(\d{4})-\d{2}-\d{2}$/.exec(session?.date ?? '')
  if (d) return Number(d[1])
  const n = TRAILING_YEAR.exec(String(session?.name ?? ''))
  return n ? Number(n[1]) : null
}

/** True for a cell that only says the content is still to come ("To be updated", "TBD", "NA", "-"). */
export function isPlaceholderText(text) {
  return /^\s*(?:to be (?:updated|added|shared|confirmed)|tbd|tba|n\/?a|nil|none|-+|–|—)\s*\.?\s*$/i.test(String(text ?? ''))
}

/** "52", "52.0", " 52 " → 52; anything else (empty, "about 50", 0, negative) → null. */
export function studentCount(value) {
  if (typeof value === 'number') return Number.isInteger(value) && value > 0 ? value : null
  const m = /^\s*(\d{1,6})(?:\.0+)?\s*$/.exec(String(value ?? ''))
  const n = m ? Number(m[1]) : NaN
  return n > 0 ? n : null
}

// A numbered point: "1." or "1)" at the start or after a space, followed by text. Only a run
// numbered 1, 2, 3 … in order counts, so a number inside a sentence ("2.5 tonnes") never splits it.
const POINT = /(?:^|\s)(\d{1,2})[.)]\s+(?=\S)/g
// "Theme – the idea": the theme is the text before the first spaced dash, if it is short.
const THEME_DASH = /\s[–—-]\s/
const THEME_MAX = 60

function splitTheme(text) {
  const m = THEME_DASH.exec(text)
  if (!m || m.index === 0 || m.index > THEME_MAX) return { theme: null, text }
  const rest = text.slice(m.index + m[0].length).trim()
  return rest ? { theme: text.slice(0, m.index).trim(), text: rest } : { theme: null, text }
}

/**
 * "Key project details" → [{ theme, text }]: one entry per numbered point ("1. Waste management – …"),
 * the theme being the short text before the first dash (or null). Text without numbered points is one
 * entry, shown as typed (so "To be updated" is shown too). Empty text → [].
 */
export function parseProjects(text) {
  const s = String(text ?? '').replace(/\s+/g, ' ').trim()
  if (!s) return []
  const starts = []
  let expected = 1
  for (const m of s.matchAll(POINT)) {
    if (Number(m[1]) !== expected) continue
    starts.push({ at: m.index, body: m.index + m[0].length })
    expected += 1
  }
  if (starts.length < 2) {
    // One point or none: a single entry (a lone "1. " is dropped).
    const one = starts.length === 1 && starts[0].at <= 1 ? s.slice(starts[0].body).trim() : s
    return one ? [splitTheme(one)] : []
  }
  const out = []
  const lead = s.slice(0, starts[0].at).trim()
  if (lead) out.push({ theme: null, text: lead })
  starts.forEach((p, i) => {
    const body = s.slice(p.body, i + 1 < starts.length ? starts[i + 1].at : s.length).trim()
    if (body) out.push(splitTheme(body))
  })
  return out
}

/** The themes of a session's projects, in order, without repeats. */
export function sessionThemes(session) {
  const seen = new Set()
  const out = []
  for (const p of parseProjects(session?.projects)) {
    const key = p.theme?.toLowerCase()
    if (p.theme && !seen.has(key)) { seen.add(key); out.push(p.theme) }
  }
  return out
}

/** Newest first by date (undated last), then by name A→Z. Returns a new array. */
export function sessionsInOrder(rows) {
  const dated = (r) => (/^\d{4}-\d{2}-\d{2}$/.test(r?.date ?? '') ? r.date : '')
  return [...(rows ?? [])].sort((a, b) => {
    const da = dated(a); const db = dated(b)
    if (da !== db) return !da ? 1 : !db ? -1 : db.localeCompare(da)
    return String(a.name).localeCompare(String(b.name), 'en', { sensitivity: 'base' })
  })
}

/** Search across the name, description, project text and the people named (case and accents ignored). */
export function matchesSession(session, query) {
  const q = fold(query).trim()
  if (!q) return true
  const hay = fold([session.name, session.description, session.projects, session.organisers, session.experts].filter(Boolean).join(' '))
  return q.split(/\s+/).every(word => hay.includes(word))
}

function fold(s) {
  return String(s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase()
}
