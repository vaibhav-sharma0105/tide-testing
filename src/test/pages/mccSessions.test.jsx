// The Past MCC Sessions list on the MCCx page (src/pages/get-involved/OrganizeMCCx.jsx +
// src/components/mccx/). All rows are made up and only exist inside this test; the snapshot and photo
// manifest are mocked.
import { describe, it, expect, vi, afterEach } from 'vitest'
import { render, screen, within, fireEvent, cleanup } from '@testing-library/react'
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'
import data from '../../data/get-involved-mccx.json'
import { SESSIONS_PAGE_SIZE } from '../../config/mccSessions'

const t = data.past
const session = (i, o = {}) => ({
  id: `MCC-${String(i).padStart(10, '0')}`, name: `MCCx School ${i} ${o.year ?? 2025}`,
  date: `${o.year ?? 2025}-0${1 + (i % 9)}-15`, description: `Description ${i}.`, students: 10 + i,
  organisers: null, experts: null, projects: null, ...o,
})
const THREE = [
  session(1, { year: 2024, name: 'MCC Example Trust 2024', projects: '1. Green cities – Plant trees. 2. Healthy cities – Clean air.', organisers: 'Student A, Student B', experts: 'Expert C' }),
  session(2, { year: 2026, name: 'MCCx Lake School 2026' }),
  session(3, { year: 2025, name: 'MCCx Apple School 2025' }),
]
const snap = (resources) => ({ schemaVersion: 1, section: 'mcc-sessions', success: true, contentHash: 'x', meta: { total: resources.length }, resources })
function Where() { const l = useLocation(); return <span data-testid="where">{l.search}</span> }

async function renderPage(resources = THREE, path = '/education-for-harmony/mccx') {
  cleanup()
  vi.resetModules()
  vi.doMock('../../data/sheets/mcc-sessions.json', () => ({ default: snap(resources) }))
  vi.doMock('../../data/mcc-sessions-photos.json', () => ({ default: {} }))
  const { default: Page } = await import('../../pages/get-involved/OrganizeMCCx')
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes><Route path="/education-for-harmony/mccx" element={<><Page /><Where /></>} /></Routes>
      </MemoryRouter>
    </HelmetProvider>,
  )
}
const section = () => document.getElementById('past-sessions')
const cardTitles = () => within(section()).getAllByRole('article').map(a => within(a).getByRole('heading', { level: 3 }).textContent)
afterEach(() => { vi.doUnmock('../../data/sheets/mcc-sessions.json'); vi.doUnmock('../../data/mcc-sessions-photos.json') })

describe('Past MCC Sessions', () => {
  it('shows the "coming soon" placeholder while nothing is published', async () => {
    await renderPage([])
    expect(screen.getByText(t.body)).toBeTruthy()
    expect(screen.queryByRole('search')).toBeNull()
  })

  it('lists sessions newest first by host, with the figures from the data', async () => {
    await renderPage()
    expect(cardTitles()).toEqual(['Lake School', 'Apple School', 'Example Trust'])
    const header = section().querySelector('header').textContent
    expect(header).toContain('3')
    expect(header).toContain(String(11 + 12 + 13))
    expect(header).toContain('2024')
    expect(within(section()).getAllByText('MCCx')).toHaveLength(2)
    expect(within(section()).getByText('MCC')).toBeTruthy()
    // Theme tags come from "Key project details".
    expect(within(section()).getByText('Green cities')).toBeTruthy()
  })

  it('filters by year from the address (options only for years with sessions) and removes the chip', async () => {
    await renderPage(THREE, '/education-for-harmony/mccx?year=2024')
    expect(cardTitles()).toEqual(['Example Trust'])
    fireEvent.click(screen.getByRole('button', { name: t.removeFilter.replace('{name}', '2024') }))
    expect(screen.getByTestId('where').textContent).toBe('')
    expect(cardTitles()).toHaveLength(3)
  })

  it('searches every text field from the address, and shows the no-match state', async () => {
    await renderPage(THREE, '/education-for-harmony/mccx?search=expert%20c')
    expect(cardTitles()).toEqual(['Example Trust'])
    await renderPage(THREE, '/education-for-harmony/mccx?search=nothing-like-this')
    expect(screen.getByText(t.noMatch)).toBeTruthy()
  })

  it(`shows ${SESSIONS_PAGE_SIZE} per page and page links only beyond ${SESSIONS_PAGE_SIZE}`, async () => {
    const nine = Array.from({ length: SESSIONS_PAGE_SIZE }, (_, i) => session(i))
    await renderPage(nine)
    expect(cardTitles()).toHaveLength(SESSIONS_PAGE_SIZE)
    expect(screen.queryByRole('navigation', { name: t.pagination.label })).toBeNull()

    const twelve = Array.from({ length: SESSIONS_PAGE_SIZE + 3 }, (_, i) => session(i))
    await renderPage(twelve)
    expect(cardTitles()).toHaveLength(SESSIONS_PAGE_SIZE)
    expect(screen.getByRole('navigation', { name: t.pagination.label })).toBeTruthy()
    await renderPage(twelve, '/education-for-harmony/mccx?page=2')
    expect(cardTitles()).toHaveLength(3)
  })

  it('opens a session in a dialog with its projects and people, kept in the address', async () => {
    await renderPage()
    fireEvent.click(screen.getByRole('button', { name: t.openLabel.replace('{name}', 'Example Trust') }))
    const dialog = screen.getByRole('dialog', { name: 'Example Trust' })
    expect(screen.getByTestId('where').textContent).toBe('?session=MCC-0000000001')
    expect(within(dialog).getByText(t.dialog.projectsHeading)).toBeTruthy()
    expect(within(dialog).getAllByRole('listitem').map(li => li.textContent)).toEqual(['1Green citiesPlant trees.', '2Healthy citiesClean air.'])
    expect(within(dialog).getByText('Student A, Student B')).toBeTruthy()
    expect(within(dialog).getByText('Expert C')).toBeTruthy()
    fireEvent.click(within(dialog).getByRole('button', { name: t.dialog.close }))
    expect(screen.getByTestId('where').textContent).toBe('')
  })

  it('leaves out empty parts of a session', async () => {
    await renderPage(THREE, '/education-for-harmony/mccx?session=MCC-0000000002')
    const dialog = screen.getByRole('dialog')
    expect(within(dialog).queryByText(t.dialog.projectsHeading)).toBeNull()
    expect(within(dialog).queryByText(t.dialog.peopleHeading)).toBeNull()
    expect(within(dialog).getByText('Description 2.')).toBeTruthy()
  })
})
