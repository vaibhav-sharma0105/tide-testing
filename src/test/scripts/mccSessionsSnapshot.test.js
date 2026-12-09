// Every rule in scripts/lib/mcc-sessions-snapshot.js and the helpers in src/utils/mccSessions.js it
// shares with the page. All rows are made up.
import { describe, it, expect } from 'vitest'
import {
  normalizeMccSessions, buildMccSessionsSnapshot, validateMccSessions, planMccSessionsPhotos, RESOURCE_FIELDS,
} from '../../../scripts/lib/mcc-sessions-snapshot.js'
import {
  sessionFormat, sessionHost, sessionYear, studentCount, isPlaceholderText, parseProjects, sessionThemes,
  sessionsInOrder, matchesSession,
} from '../../utils/mccSessions.js'

const row = (o = {}) => ({
  id: 'MCC-0000000001', name: 'MCCx Example School 2025', date: '2025-04-05', description: 'Three themes.',
  students: '40', organisers: 'Student A, Student B', experts: 'Expert C',
  projects: '1. Waste – An idea. 2. Water – Another idea.', photoUrl: 'https://drive.google.com/open?id=photoFile0001', ...o,
})
const kinds = p => p.map(x => x.kind).sort()
const ids = n => Array.from({ length: n }, (_, i) => `MCC-${String(i).padStart(10, '0')}`)

describe('name, year and count helpers', () => {
  it('reads the format and the host from the name', () => {
    expect(['MCCx Apple School 2026', ' MCCx Lake School 2026', 'MCC Example Trust 2024', 'mccx: Hall (2025)', 'Civic Day 2025'].map(sessionFormat))
      .toEqual(['MCCx', 'MCCx', 'MCC', 'MCCx', null])
    expect(['MCCx Apple School 2026', ' MCCx Lake School 2026', 'MCC Example Trust 2024', 'mccx: Hall (2025)', 'Civic Day 2025', 'MCCx 2025'].map(sessionHost))
      .toEqual(['Apple School', 'Lake School', 'Example Trust', 'Hall', 'Civic Day', 'MCCx 2025'])
  })

  it('takes the year from the date, else from the end of the name', () => {
    expect(sessionYear({ date: '2024-07-19', name: 'MCC X 2025' })).toBe(2024)
    expect(sessionYear({ date: null, name: 'MCC X 2025' })).toBe(2025)
    expect(sessionYear({ date: null, name: 'MCC X' })).toBeNull()
  })

  it('accepts whole positive numbers only', () => {
    expect(['55', '55.0', ' 7 ', 30, 'about 50', '0', '', null, 2.5].map(studentCount)).toEqual([55, 55, 7, 30, null, null, null, null, null])
  })

  it('recognises placeholder text', () => {
    expect(['To be updated', 'to be updated.', 'TBD', 'NA', '-', 'Updated soon with photos'].map(isPlaceholderText)).toEqual([true, true, true, true, true, false])
  })
})

describe('parseProjects', () => {
  it('splits numbered points and their themes', () => {
    expect(parseProjects('1. Green cities – Plant trees. 2. Healthy cities - Clean air.   3. Waste – Thrift 2.5 tonnes.')).toEqual([
      { theme: 'Green cities', text: 'Plant trees.' },
      { theme: 'Healthy cities', text: 'Clean air.' },
      { theme: 'Waste', text: 'Thrift 2.5 tonnes.' },
    ])
  })

  it('ignores numbers out of sequence and keeps a lead-in sentence', () => {
    expect(parseProjects('Ideas: 1. A – x. 3. not a point 2. B – y.')).toEqual([
      { theme: null, text: 'Ideas:' }, { theme: 'A', text: 'x. 3. not a point' }, { theme: 'B', text: 'y.' },
    ])
  })

  it('treats unnumbered text, "To be updated" included, as one entry shown as typed', () => {
    expect(parseProjects('The councils proposed better buses.')).toEqual([{ theme: null, text: 'The councils proposed better buses.' }])
    expect(parseProjects('To be updated')).toEqual([{ theme: null, text: 'To be updated' }])
    expect(parseProjects('')).toEqual([])
  })

  it('lists themes once each', () => {
    expect(sessionThemes({ projects: '1. Waste – a. 2. waste – b. 3. Water – c.' })).toEqual(['Waste', 'Water'])
  })
})

describe('order and search', () => {
  it('lists newest first, undated last, then by name', () => {
    const out = sessionsInOrder([
      { id: 'a', name: 'B', date: '2024-07-19' }, { id: 'b', name: 'A', date: null },
      { id: 'c', name: 'C', date: '2026-01-10' }, { id: 'd', name: 'A', date: '2024-07-19' },
    ])
    expect(out.map(r => r.id)).toEqual(['c', 'd', 'a', 'b'])
  })

  it('searches every text field, word by word, ignoring case and accents', () => {
    const s = row()
    expect(matchesSession(s, 'example water')).toBe(true)
    expect(matchesSession(s, 'EXPERT c')).toBe(true)
    expect(matchesSession({ ...s, description: 'Café civics' }, 'cafe')).toBe(true)
    expect(matchesSession(s, 'unrelated')).toBe(false)
  })
})

describe('normalizeMccSessions', () => {
  it('keeps only allowed fields, never the photo link, and makes students a number', () => {
    const { resources, photoLinks } = normalizeMccSessions({ resources: [{ ...row(), email: 'x@example.com', secret: 'no' }] })
    expect(Object.keys(resources[0])).toEqual(RESOURCE_FIELDS)
    expect(JSON.stringify(resources)).not.toContain('drive.google.com')
    expect(resources[0].students).toBe(40)
    expect(photoLinks['MCC-0000000001']).toEqual({ photoUrl: row().photoUrl })
  })

  it('reports bad dates, counts, names without MCC and a missing photo — and still publishes; "To be updated" is kept as typed', () => {
    const { resources, problems } = normalizeMccSessions({ resources: [row({ date: 'April', students: 'about 50', name: 'Civic Day', projects: 'To be updated', photoUrl: null })] })
    expect(resources).toHaveLength(1)
    expect(resources[0]).toMatchObject({ date: null, students: null, projects: 'To be updated' })
    expect(kinds(problems)).toEqual(['bad-date', 'bad-students', 'missing-photo', 'name-format', 'no-year'])
  })

  it('still leaves out and reports "To be updated" in the description and the name columns', () => {
    const { resources, problems } = normalizeMccSessions({ resources: [row({ description: 'TBD', organisers: 'To be updated', experts: 'NA' })] })
    expect(resources[0]).toMatchObject({ description: null, organisers: null, experts: null })
    expect(kinds(problems)).toEqual(['missing-description', 'placeholder-text', 'placeholder-text', 'placeholder-text'])
  })

  it('scrubs email addresses from text fields', () => {
    const { resources, problems } = normalizeMccSessions({ resources: [row({ experts: 'Expert (e@example.com)' })] })
    expect(resources[0].experts).toBeNull()
    expect(kinds(problems)).toEqual(['personal-data'])
  })

  it('drops a photo link that is not a web link', () => {
    const { photoLinks, problems } = normalizeMccSessions({ resources: [row({ photoUrl: 'javascript:alert(1)' })] })
    expect(photoLinks).toEqual({})
    expect(kinds(problems)).toEqual(['bad-url'])
  })

  it('skips rows without id or name, unsafe ids and duplicates; flags a possible double submission', () => {
    const { resources, problems } = normalizeMccSessions({ resources: [
      row({ id: '' }), row({ name: '' }), row({ id: '../x' }), row(), row(), row({ id: 'MCC-0000000002' }),
    ] })
    expect(resources.map(r => r.id)).toEqual(['MCC-0000000001', 'MCC-0000000002'])
    expect(kinds(problems)).toEqual(['duplicate-id', 'missing-id', 'missing-id', 'possible-duplicate', 'unsafe-id'])
  })
})

describe('snapshot + safety limits', () => {
  it('builds a stable snapshot with a total', () => {
    const { resources } = normalizeMccSessions({ resources: [row(), row({ id: 'MCC-0000000002', name: 'MCC Other 2024' })] })
    const s = buildMccSessionsSnapshot(resources, null, '2026-12-09T00:00:00Z')
    expect(s).toMatchObject({ schemaVersion: 1, section: 'mcc-sessions', meta: { total: 2 } })
    expect(buildMccSessionsSnapshot(resources, s, 'later').lastUpdated).toBe('2026-12-09T00:00:00Z')
  })

  it('refuses an emptied Sheet and a removal over the limit', () => {
    const prev = { resources: ids(30).map(id => ({ id })) }
    expect(validateMccSessions({ resources: [] }, prev)[0]).toMatch(/no sessions/)
    expect(validateMccSessions({ resources: ids(15).map(id => ({ id })) }, prev)[0]).toMatch(/15 of 30 sessions would disappear \(limit 10\)/)
    expect(validateMccSessions({ resources: ids(25).map(id => ({ id })) }, prev)).toEqual([])
    expect(validateMccSessions({ resources: [] }, null)).toEqual([])
  })
})

describe('photo plan', () => {
  it('fetches new photos and deletes only those whose row or link is gone', () => {
    const links = { 'MCC-1': { photoUrl: 'https://drive.google.com/open?id=photoFile0001' } }
    const plan = planMccSessionsPhotos(links, { 'MCC-1': { fileId: 'photoFile0001', modifiedTime: 't1' } }, { 'MCC-gone': { thumb: 'x' } })
    expect(plan.toFetch.map(p => p.id)).toEqual(['MCC-1'])
    expect(plan.toDelete).toEqual(['MCC-gone'])
  })

  it('keeps a photo whose Drive lookup failed', () => {
    const links = { 'MCC-1': { photoUrl: 'https://drive.google.com/open?id=photoFile0001' } }
    const plan = planMccSessionsPhotos(links, { 'MCC-1': { fileId: 'photoFile0001', error: 'boom' } }, { 'MCC-1': { fileId: 'photoFile0001', modifiedTime: 't0', thumb: 'x' } })
    expect(plan.toDelete).toEqual([])
    expect(plan.problems.map(p => p.kind)).toEqual(['photo-unavailable'])
  })
})
