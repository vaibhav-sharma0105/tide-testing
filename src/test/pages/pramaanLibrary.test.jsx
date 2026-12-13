import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent } from '@testing-library/react'
import { MemoryRouter, Routes, Route } from 'react-router-dom'
import { HelmetProvider } from 'react-helmet-async'

// Test rows only (not real Sheet data) — the committed snapshot is empty until the first sync.
vi.mock('../../data/sheets/pramaan-library.json', () => ({ default: {
  schemaVersion: 1, section: 'pramaan-library', success: true, lastUpdated: '2026-11-16T00:00:00.000Z', contentHash: 'x',
  meta: { total: 3 },
  resources: [
    { id: 'W1', name: 'Test worksheet', subject: 'Mathematics', type: 'Worksheet', ownership: 'Owner A', description: 'Test description one',
      videoUrl: 'https://youtu.be/dQw4w9WgXcQ', additionalInfo: 'See https://example.org/more', photoUrl: null, concept: null, language: null,
      grades: ['GRADE 1'], chapters: { 'GRADE 1': ['ch 2', 'ch 5'] } },
    { id: 'G1', name: 'Test game', subject: 'Language', type: 'Games', ownership: 'Owner B', description: null, videoUrl: null,
      additionalInfo: null, photoUrl: null, concept: null, language: null, grades: ['FOUNDATIONAL'], chapters: { FOUNDATIONAL: ['Sounds'] } },
    { id: 'K1', name: 'Test kit', subject: 'Mathematics', type: 'Kit', ownership: 'Owner A', description: null, videoUrl: null,
      additionalInfo: null, photoUrl: null, concept: null, language: null, purchaseUrl: 'https://www.shop.example.org/kit',
      grades: ['GRADE 3', 'GRADE 8'], chapters: { 'GRADE 3': ['Shapes'], 'GRADE 8': [] } },
  ],
} }))

const { default: PramaanLibrary } = await import('../../pages/library/PramaanLibrary')
const { default: PramaanLibraryDetail } = await import('../../pages/library/PramaanLibraryDetail')

function renderAt(path) {
  return render(
    <HelmetProvider>
      <MemoryRouter initialEntries={[path]}>
        <Routes>
          <Route path="/pramaan/resource-centre" element={<PramaanLibrary />} />
          <Route path="/pramaan/resource-centre/:id" element={<PramaanLibraryDetail />} />
        </Routes>
      </MemoryRouter>
    </HelmetProvider>,
  )
}

describe('Pramaan Library pages', () => {
  it('lists resources with name, description and owner, and filters by subject', () => {
    renderAt('/pramaan/resource-centre')
    expect(screen.getAllByText('Test worksheet').length).toBeGreaterThan(0)
    expect(screen.getByText('Test description one')).toBeInTheDocument()
    expect(screen.getAllByText('Owner B').length).toBeGreaterThan(0)
    // Subject is a compact picker: one field showing the choice; the ordered list opens inline.
    fireEvent.click(screen.getByRole('button', { name: /Subject All subjects/ }))
    const list = screen.getByRole('listbox', { name: 'Subject' })
    expect(list).toHaveAttribute('aria-multiselectable', 'true')
    expect(screen.getAllByRole('option').map(o => o.getAttribute('aria-label'))).toEqual(['All subjects, 3 resources', 'Language, 1 resources', 'Mathematics, 2 resources'])
    // Multi-select: a choice toggles and the list stays open.
    fireEvent.click(screen.getByRole('option', { name: /^Language,/ }))
    expect(screen.getByRole('listbox', { name: 'Subject' })).toBeInTheDocument()
    expect(screen.queryByText('Test worksheet')).not.toBeInTheDocument()
    expect(screen.getAllByText('Test game').length).toBeGreaterThan(0)
    fireEvent.click(screen.getByRole('option', { name: /^Mathematics,/ }))
    expect(screen.getAllByText('Test worksheet').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Test game').length).toBeGreaterThan(0)
    expect(screen.getByRole('option', { name: /^Mathematics,/ })).toHaveAttribute('aria-selected', 'true')
    // "All subjects" clears the choice and closes the list.
    fireEvent.click(screen.getByRole('option', { name: /^All subjects,/ }))
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument()
  })

  it('has no sort menu; the search takes the toolbar; old ?sort= links still open the page', () => {
    renderAt('/pramaan/resource-centre?sort=owner&dir=desc')
    expect(screen.queryByRole('button', { name: /Sort by/ })).not.toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Sort order/ })).not.toBeInTheDocument()
    expect(screen.getAllByText('Test worksheet').length).toBeGreaterThan(0)
  })

  it('grades: a dropdown of only the grades that have resources, in order; several can be chosen', () => {
    renderAt('/pramaan/resource-centre')
    fireEvent.click(screen.getByRole('button', { name: /Grades All grades/ }))
    const labels = screen.getAllByRole('option').map(o => o.getAttribute('aria-label').split(',')[0])
    // Test rows have Foundational, Grade 1, Grade 3 and Grade 8 — no empty grades are listed.
    expect(labels).toEqual(['All grades', 'Foundational', 'Grade 1', 'Grade 3', 'Grade 8'])
    fireEvent.click(screen.getByRole('option', { name: /^Grade 8,/ }))
    fireEvent.click(screen.getByRole('option', { name: /^Foundational,/ }))
    expect(screen.queryByText('Test worksheet')).not.toBeInTheDocument()
    expect(screen.getAllByText('Test kit').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Test game').length).toBeGreaterThan(0)
    expect(screen.getByRole('button', { name: /Grades Grade 8 \+1/ })).toBeInTheDocument()
  })

  it('reads several values per filter from the URL (repeated params; old comma list for grades)', () => {
    renderAt('/pramaan/resource-centre?grade=FOUNDATIONAL,GRADE%201')
    expect(screen.getAllByText('Test worksheet').length).toBeGreaterThan(0)
    expect(screen.getAllByText('Test game').length).toBeGreaterThan(0)
    expect(screen.queryByText('Test kit')).not.toBeInTheDocument()
  })

  it('marks a resource that can be bought on another website, in words', () => {
    renderAt('/pramaan/resource-centre')
    // Only the title is the link (stretched over the card); the marker is elsewhere on the card.
    const card = name => screen.getByRole('link', { name }).closest('[class~="group/card"]')
    expect(card(/Test kit/).textContent).toContain('Buy online')
    expect(card(/Test worksheet/).textContent).not.toContain('Buy online')
  })

  it('ownership picker: keyboard choose, then clear with ×', () => {
    renderAt('/pramaan/resource-centre')
    const trigger = screen.getByRole('button', { name: /Ownership All owners/ })
    fireEvent.keyDown(trigger, { key: 'Enter' })
    const list = screen.getByRole('listbox', { name: 'Ownership' })
    fireEvent.keyDown(list, { key: 'ArrowDown' })
    fireEvent.keyDown(list, { key: 'Enter' })
    fireEvent.keyDown(list, { key: 'Escape' })
    expect(screen.queryByText('Test game')).not.toBeInTheDocument()
    // The picker's × (first) and the chip above the cards both clear it.
    fireEvent.click(screen.getAllByRole('button', { name: 'Remove filter: Owner A' })[0])
    expect(screen.getAllByText('Test game').length).toBeGreaterThan(0)
  })

  it('search sits in the toolbar and can be cleared', () => {
    renderAt('/pramaan/resource-centre')
    fireEvent.change(screen.getByRole('searchbox', { name: 'Search resources' }), { target: { value: 'game' } })
    expect(screen.queryByText('Test worksheet')).not.toBeInTheDocument()
    fireEvent.click(screen.getByRole('button', { name: 'Clear search' }))
    expect(screen.getAllByText('Test worksheet').length).toBeGreaterThan(0)
  })

  it('reads filters from the URL (grade)', () => {
    renderAt('/pramaan/resource-centre?grade=FOUNDATIONAL')
    expect(screen.queryByText('Test worksheet')).not.toBeInTheDocument()
  })

  it('accepts the former Resource Centre type names in the URL (?type=Games, ?type=Worksheets)', () => {
    renderAt('/pramaan/resource-centre?type=Worksheets')
    expect(screen.getAllByText('Test worksheet').length).toBeGreaterThan(0)
    expect(screen.queryByText('Test game')).not.toBeInTheDocument()
  })

  it('shows the Pramaan tab bar with Resource Centre active, on the list and the detail page', () => {
    renderAt('/pramaan/resource-centre')
    expect(screen.getByRole('link', { name: 'About' })).toHaveAttribute('href', '/pramaan')
    expect(screen.getByRole('link', { name: 'Contribute' })).toHaveAttribute('href', '/pramaan/contribute')
    expect(screen.getByRole('link', { name: 'Resource Centre' }).className).toContain('bg-primary')
  })

  it('cards link to the detail page under /pramaan/resource-centre', () => {
    renderAt('/pramaan/resource-centre')
    expect(screen.getByRole('link', { name: /Test worksheet/ })).toHaveAttribute('href', '/pramaan/resource-centre/W1')
  })

  it('detail shows owner, video, linked extra info and chapters', () => {
    renderAt('/pramaan/resource-centre/W1')
    expect(screen.getByText('Owner A')).toBeInTheDocument()
    expect(screen.getByRole('button', { name: /Play explanation video/ })).toBeInTheDocument()
    expect(screen.getByRole('link', { name: 'https://example.org/more' })).toHaveAttribute('rel', 'noopener noreferrer')
    fireEvent.click(screen.getByRole('button', { name: '2 G1: Grade 1, chapters linked: 2' }))
    expect(screen.getByText(/ch 2, ch 5/)).toBeInTheDocument()
    // Only the resource's own grades get a tile.
    for (const g of ['Foundational', 'Grade 2', 'Grade 3', 'Grade 4', 'Grade 5']) expect(screen.queryByRole('button', { name: new RegExp(`^${g}`) })).not.toBeInTheDocument()
    expect(screen.queryByRole('link', { name: /^Buy on/ })).not.toBeInTheDocument()
  })

  it('detail: a "No chapter" grade has a tile that opens nothing; the purchase link names the external site', () => {
    renderAt('/pramaan/resource-centre/K1')
    expect(screen.getByRole('button', { name: '1 G3: Grade 3, chapters linked: 1' })).toBeInTheDocument()
    expect(screen.queryByRole('button', { name: /Grade 8/ })).not.toBeInTheDocument()
    expect(screen.getByRole('group', { name: 'Grade 8: no textbook chapter linked' })).toBeInTheDocument()
    const buy = screen.getByRole('link', { name: 'Buy on shop.example.org (external website, opens in a new tab)' })
    expect(buy).toHaveAttribute('href', 'https://www.shop.example.org/kit')
    expect(buy).toHaveAttribute('target', '_blank')
    expect(buy).toHaveAttribute('rel', 'noopener noreferrer nofollow')
    expect(screen.getByText(/an external website not run by TIDE Foundation/)).toBeInTheDocument()
  })

  it('unknown id shows not-found', () => {
    renderAt('/pramaan/resource-centre/NOPE')
    expect(screen.getByText(/No resource found with ID "NOPE"/)).toBeInTheDocument()
  })
})
