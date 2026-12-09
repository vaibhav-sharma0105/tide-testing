// Runs the real apps-script/mcc-sessions/Code.gs in a Node vm sandbox with fake Google services.
// Checks: no public listing, the email column and the Timestamp never leave the Sheet, which rows are
// published, the fixed tab + column contract, one photo per session, and the triggers.
// All rows here are made up.
import { describe, it, expect } from 'vitest'
import { readCodeGs, makeAppsScriptEnv, exportWith } from './helpers/fakeAppsScript.js'

const CODE = readCodeGs('apps-script/mcc-sessions/Code.gs')
const T0 = Date.parse('2026-12-09T10:00:00.000Z')

// The real header row of "Form responses 1" (A–J), as read from the owner's export on 2026-12-09.
const HEADER = [
  'Timestamp', 'Email address', '1 Representative photo of the event',
  'MCCxschool FULL name event detail (format it as MCCx Apple Global School 2026)', 'Day 1 date',
  '1 line description for the website- can include a summary of key projects',
  'Number of students that participated', 'Key student organizer names', 'Key expert names', 'Key project details',
]
let n = 0
function session(o = {}) {
  const r = Array(HEADER.length).fill('')
  r[0] = 'ts' in o ? o.ts : new Date(Date.UTC(2025, 3, 1, 4, 0, n++))
  r[1] = 'organiser@example.com'
  r[2] = o.photo ?? ''
  r[3] = 'name' in o ? o.name : 'MCCx Example School 2025'
  r[4] = 'date' in o ? o.date : new Date(Date.UTC(2025, 3, 5))
  r[5] = o.description ?? 'Participants explored three themes.'
  r[6] = o.students ?? 40
  r[7] = o.organisers ?? 'Student A, Student B'
  r[8] = o.experts ?? 'Expert C'
  r[9] = o.projects ?? '1. Waste – An idea. 2. Water – Another idea.'
  return r
}
const makeEnv = (rows, { header = HEADER } = {}) => makeAppsScriptEnv({
  code: CODE, now: T0, spreadsheetName: 'MCC and MCCx Overview for Website (Responses)', timeZone: 'Asia/Kolkata',
  sheets: { 'Form responses 1': [header, ...rows] },
})

describe('MCC Sessions Apps Script — privacy', () => {
  it('has no public listing: every action needs the token', () => {
    const env = makeEnv([session()])
    expect(env.ctx.doGet({ parameter: {} }).success).toBe(false)
    expect(env.ctx.doGet({ parameter: { action: 'export' } }).success).toBe(false)
    expect(env.ctx.doGet({ parameter: { action: 'export', token: 'secret-tokeX' } }).success).toBe(false)
    expect(env.ctx.doGet({ parameter: { action: 'fetchImage', id: 'x' } }).success).toBe(false)
  })

  it('never outputs the email column or the Timestamp', () => {
    const out = exportWith(makeEnv([session({ photo: 'https://drive.google.com/open?id=photoFile0001' })]))
    const text = JSON.stringify(out)
    expect(text).not.toContain('example.com')
    expect(text).not.toContain('2025-04-01T')
    expect(Object.keys(out.resources[0]).sort()).toEqual(
      ['date', 'description', 'experts', 'id', 'name', 'organisers', 'photoUrl', 'projects', 'students'].sort(),
    )
  })

  it('refuses a photo id that is not a publishable session (never a raw Drive id)', () => {
    const env = makeEnv([session({ photo: 'https://drive.google.com/open?id=photoFile0001' })])
    expect(env.ctx.doGet({ parameter: { action: 'fetchImage', token: 'secret-token', id: 'photoFile0001' } }).success).toBe(false)
  })
})

describe('MCC Sessions Apps Script — rows', () => {
  it('maps columns by header, formats the date and gives anonymous ids', () => {
    const out = exportWith(makeEnv([session({ name: 'MCC Example Trust 2024', students: 55 })]))
    expect(out.success).toBe(true)
    expect(out.scriptVersion).toBe(2)
    expect(out.resources[0]).toMatchObject({
      name: 'MCC Example Trust 2024', date: '2025-04-05', students: '55', organisers: 'Student A, Student B', experts: 'Expert C',
      description: 'Participants explored three themes.', projects: '1. Waste – An idea. 2. Water – Another idea.',
    })
    expect(out.resources[0].id).toMatch(/^MCC-[0-9a-f]{10}$/)
  })

  it('reads a typed dd/mm/yyyy date and keeps an unreadable one for the sync to report', () => {
    const out = exportWith(makeEnv([session({ date: '05/04/2025' }), session({ date: 'April' }), session({ date: '' })]))
    expect(out.resources.map(r => r.date)).toEqual(['2025-04-05', 'April', null])
    expect(out.stats.noDate).toBe(1)
  })

  it('skips rows without a session name and reports them', () => {
    const out = exportWith(makeEnv([session({ name: '' }), session()]))
    expect(out.resources).toHaveLength(1)
    expect(out.stats).toMatchObject({ rows: 2, published: 1, noName: 1 })
    expect(out.problems.map(p => p.kind)).toEqual(['missing-name'])
  })

  it('gives a hand-typed row (no Timestamp) an id from name + date', () => {
    const out = exportWith(makeEnv([session({ ts: '', name: 'MCCx Typed In 2026' })]))
    expect(out.resources[0].id).toMatch(/^MCC-/)
    expect(out.stats.idFromContent).toBe(1)
  })

  it('lists the photo by the session id and serves it by that id', () => {
    const env = makeEnv([session({ photo: 'https://drive.google.com/open?id=photoFile0001' }), session()])
    const out = exportWith(env)
    expect(out.photos.map(p => p.id)).toEqual([out.resources[0].id])
    expect(out.stats.noPhoto).toBe(1)
    expect(env.ctx.doGet({ parameter: { action: 'fetchImage', token: 'secret-token', id: out.resources[0].id } }).success).toBe(true)
  })
})

describe('MCC Sessions Apps Script — fixed tab and column names', () => {
  it('stops when the tab is renamed, naming the tabs it found', () => {
    const env = makeEnv([session()])
    env.sheets['Responses'] = env.sheets['Form responses 1']
    delete env.sheets['Form responses 1']
    const out = exportWith(env)
    expect(out.success).toBe(false)
    expect(out.error).toContain('Tab "Form responses 1" not found')
    expect(out.error).toContain('"Responses"')
  })

  it('stops when any agreed column is missing, naming it', () => {
    const out = exportWith(makeEnv([session()], { header: HEADER.map(h => (h === 'Key expert names' ? 'Experts' : h)) }))
    expect(out.success).toBe(false)
    expect(out.error).toContain('"Key expert names"')
  })

  it('stops when an agreed column appears twice', () => {
    const out = exportWith(makeEnv([[...session(), 'x']], { header: [...HEADER, 'Day 1 date '] }))
    expect(out.error).toMatch(/more than once: "Day 1 date"/)
  })

  it('gives the same result whatever the column order (moved and added columns are fine)', () => {
    const rows = [session({ photo: 'https://drive.google.com/open?id=photoFile0001' }), session({ ts: '', name: 'MCCx Typed 2026' }), session({ name: '' })]
    const base = exportWith(makeEnv(rows))
    const order = HEADER.map((_, i) => i).reverse()
    const shuffle = r => { const out = order.map(i => r[i]); out.splice(3, 0, 'extra'); return out }
    const moved = exportWith(makeEnv(rows.map(shuffle), { header: shuffle(HEADER).map((h, i) => (i === 3 ? 'A new question' : h)) }))
    expect(moved.success).toBe(true)
    expect(moved.resources).toEqual(base.resources)
    expect(moved.stats).toEqual(base.stats)
  })
})

describe('MCC Sessions Apps Script — triggers', () => {
  it('setup installs the change, form-submit and 5-minute triggers once', () => {
    const env = makeEnv([session()])
    env.ctx.setup(); env.ctx.setup()
    expect(env.triggers.map(t => `${t.getHandlerFunction()}:${t.getEventType()}`).sort()).toEqual(['onSheetChange:change', 'onSheetChange:form', 'tick:time'])
  })

  it('dispatches to its own workflow', () => {
    const env = makeEnv([session()])
    env.ctx.testDispatch()
    expect(env.fetches.at(-1).url).toContain('/actions/workflows/sync-mcc-sessions.yml/dispatches')
  })
})
