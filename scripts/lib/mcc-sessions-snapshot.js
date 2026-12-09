// Pure rules for the MCC Sessions snapshot (the "MCC and MCCx Overview for Website (Responses)" Sheet,
// apps-script/mcc-sessions/Code.gs). No network or filesystem access here — scripts/sync-mcc-sessions.js
// does the I/O, and src/test/scripts/mccSessionsSnapshot.test.js exercises every rule.
// Column rules: docs/MCC-SESSIONS-SHEET-SCHEMA.md. Page: /education-for-harmony/mccx ("Past MCC Sessions").

import {
  THRESHOLDS, isSafeId, isHttpUrl, contentHash, serializeSnapshot, photoFileBase,
  cleanStringCollapseSpaces as cleanString, asSingleTab, planListPhotos, stripDisguiseChars,
} from './snapshot-core.js'
import { sessionFormat, sessionYear, studentCount, isPlaceholderText, parseProjects } from '../../src/utils/mccSessions.js'

export {
  isSafeId, serializeSnapshot, photoDeletionError, photosFromExport, photoFileBase,
} from './snapshot-core.js'

export const SCHEMA_VERSION = 1
export const SECTION = 'mcc-sessions'

// The only fields that can reach the public snapshot, in output order. Anything else the Apps Script
// returns is dropped, so a new private column can never leak into the public repository. The photo's
// Drive link is NOT here: it is used only to download the photo.
export const RESOURCE_FIELDS = ['id', 'name', 'date', 'description', 'students', 'organisers', 'experts', 'projects']
const TEXT_FIELDS = ['name', 'description', 'organisers', 'experts', 'projects']
const EMAIL = /[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}/
const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/
// Paragraph breaks are kept; other runs of spaces are collapsed.
const cleanText = (v) => (typeof v === 'string'
  ? stripDisguiseChars(v).replace(/\r\n?/g, '\n').split(/\n\s*\n/).map(p => p.replace(/\s+/g, ' ').trim()).filter(Boolean).join('\n\n') || null
  : null)

function validDate(v) {
  const m = ISO_DATE.exec(v ?? '')
  if (!m) return false
  const d = new Date(Date.UTC(+m[1], +m[2] - 1, +m[3]))
  return d.getUTCFullYear() === +m[1] && d.getUTCMonth() === +m[2] - 1 && d.getUTCDate() === +m[3]
}

/**
 * Apps Script payload → { resources (public, allowlisted), photoLinks (id → { photoUrl }, never
 * published), problems }. Row problems never block publishing; they go to the report.
 * Rows are ordered by id so the snapshot is stable (the page does the display order).
 */
export function normalizeMccSessions(payload) {
  const problems = (Array.isArray(payload?.problems) ? payload.problems : [])
    .filter(p => p && typeof p.message === 'string')
    .map(p => ({ kind: String(p.kind ?? 'sheet'), message: p.message }))
  const resources = []
  const photoLinks = {}
  const seen = new Set()
  const photoNames = new Map()
  const names = new Map()

  for (const row of Array.isArray(payload?.resources) ? payload.resources : []) {
    const id = cleanString(row?.id)
    const name = cleanString(row?.name)
    if (!id || !name) { problems.push({ kind: 'missing-id', message: `a row without ${!id ? 'an ID' : 'a session name'} was skipped` }); continue }
    if (!isSafeId(id)) { problems.push({ kind: 'unsafe-id', id, message: `${id}: the ID may only use letters, numbers, spaces, - _ ( ) — skipped` }); continue }
    if (seen.has(id)) { problems.push({ kind: 'duplicate-id', id, message: `${id} is used more than once — later copy skipped` }); continue }
    seen.add(id)

    const out = { id, name }
    for (const f of ['organisers', 'experts']) out[f] = cleanString(row[f])
    for (const f of ['description', 'projects']) out[f] = cleanText(row[f])
    const label = `${id} ("${name}")`

    // A description or name cell that only says "To be updated" is left out (and reported, so it gets
    // filled in). "Key project details" is NOT checked: it is published as typed, "To be updated"
    // included (owner decision 2026-12-09).
    for (const f of ['description', 'organisers', 'experts']) {
      if (out[f] && isPlaceholderText(out[f])) {
        problems.push({ kind: 'placeholder-text', id, message: `${label}: "${f}" says "${out[f]}" — not shown until it is filled in` })
        out[f] = null
      }
    }

    const rawDate = cleanString(row.date)
    out.date = validDate(rawDate) ? rawDate : null
    if (!out.date) problems.push({ kind: rawDate ? 'bad-date' : 'missing-date', id, message: `${label}: "Day 1 date" ${rawDate ? `"${rawDate}" is not a date` : 'is empty'} — listed after the dated sessions` })

    const rawStudents = cleanString(row.students === null || row.students === undefined ? null : String(row.students))
    out.students = studentCount(rawStudents)
    if (rawStudents && out.students === null) problems.push({ kind: 'bad-students', id, message: `${label}: "Number of students" "${rawStudents}" is not a whole number — not shown` })

    if (!sessionFormat(name)) problems.push({ kind: 'name-format', id, message: `${label}: the name does not start with "MCC" or "MCCx" — shown as typed, without a badge` })
    if (sessionYear(out) === null) problems.push({ kind: 'no-year', id, message: `${label}: no year in the date or the name — not in the Year filter` })
    if (!out.description) problems.push({ kind: 'missing-description', id, message: `${label}: no description` })
    if (out.projects && parseProjects(out.projects).length === 0) out.projects = null

    for (const f of TEXT_FIELDS) {
      if (typeof out[f] === 'string' && EMAIL.test(out[f])) {
        problems.push({ kind: 'personal-data', id, message: `${id}: an email address was found in "${f}" — that field was left out` })
        out[f] = null
      }
    }
    if (!out.name) continue // the name held an email address — nothing sensible left to show

    // The same name twice is usually a double submission — published, but reported.
    const nameKey = out.name.toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim()
    if (names.has(nameKey)) problems.push({ kind: 'possible-duplicate', id, message: `${label}: the same session name appears more than once (also ${names.get(nameKey)}) — check whether one is a double submission` })
    else names.set(nameKey, id)

    const photo = cleanString(row.photoUrl)
    const fileBase = photoFileBase(id)
    if (photo && !isHttpUrl(photo)) {
      problems.push({ kind: 'bad-url', id, message: `${label}: the photo link is not a web link — left out` })
    } else if (photo && photoNames.has(fileBase)) {
      problems.push({ kind: 'photo-name-clash', id, message: `${id}: its photo would share a file name with ${photoNames.get(fileBase)} — photo left out` })
    } else if (photo) {
      photoNames.set(fileBase, id)
      photoLinks[id] = { photoUrl: photo }
    } else {
      problems.push({ kind: 'missing-photo', id, message: `${label}: no photo uploaded — shown with a placeholder` })
    }

    resources.push(Object.fromEntries(RESOURCE_FIELDS.map(f => [f, out[f] ?? null])))
  }
  resources.sort((a, b) => a.id.localeCompare(b.id, 'en', { numeric: true }))
  return { resources, photoLinks, problems }
}

const asTabs = resources => asSingleTab(SECTION, resources)

export function buildMccSessionsSnapshot(resources, previous, nowIso) {
  const hash = contentHash(asTabs(resources))
  const lastUpdated = previous && previous.contentHash === hash && previous.lastUpdated ? previous.lastUpdated : nowIso
  return {
    schemaVersion: SCHEMA_VERSION,
    section: SECTION,
    success: true,
    lastUpdated,
    contentHash: hash,
    resources,
    meta: { total: resources.length },
  }
}

/** Structural checks: any message returned means "publish nothing, keep the last good snapshot". */
export function validateMccSessions(next, previous, t = THRESHOLDS) {
  const errors = []
  const bytes = Buffer.byteLength(serializeSnapshot(next))
  if (bytes > t.maxSnapshotBytes) errors.push(`The data is ${Math.round(bytes / 1024)} KB, over the ${t.maxSnapshotBytes / 1024 / 1024} MB safety limit.`)
  const prev = Array.isArray(previous?.resources) ? previous.resources : []
  if (prev.length === 0) return errors
  if (next.resources.length === 0) {
    errors.push(`The Sheet returned no sessions, but ${prev.length} are on the website. Was a column renamed or the tab emptied?`)
    return errors
  }
  const nextIds = new Set(next.resources.map(r => r.id))
  const removed = prev.filter(r => !nextIds.has(r.id)).length
  const allowed = Math.max(t.maxRowsRemovedAbs, Math.floor(prev.length * t.maxRowsRemovedRatio))
  if (removed > allowed) errors.push(`${removed} of ${prev.length} sessions would disappear (limit ${allowed}).`)
  return errors
}

/** The photo plan (photo id = session id). Same rules as every Sheet: keep on Drive errors, delete only when the row or its link is gone. */
export function planMccSessionsPhotos(photoLinks, photos, localManifest) {
  const rows = Object.entries(photoLinks).map(([id, links]) => ({ id, photoUrl: links.photoUrl ?? null }))
  return planListPhotos(SECTION, rows, photos, localManifest)
}
