import { describe, it, expect, vi } from 'vitest'
import { render, screen, fireEvent, within } from '@testing-library/react'
import LibraryFilters from '../../components/library/LibraryFilters'
import { TYPE_PILLS_VISIBLE } from '../../config/abl'
import data from '../../data/pramaan-library.json'

const f = data.filters
const EMPTY = { search: '', subjects: [], types: [], grades: [], owners: [] }
const opts = (types) => ({
  types, subjects: [], owners: [], grades: [],
  totals: { type: types.reduce((n, t) => n + t.count, 0), subject: 0, owner: 0, grade: 0 },
})
const make = (n) => Array.from({ length: n }, (_, i) => ({ value: `type${i}`, label: `Type ${i}`, count: i + 1 }))

// The type filter is pills in each type's colour (owner decision 2026-12-13).
describe('Resource Centre type filter pills', () => {
  it('shows every type when there are no more than TYPE_PILLS_VISIBLE', () => {
    render(<LibraryFilters options={opts(make(TYPE_PILLS_VISIBLE))} filters={EMPTY} onChange={() => {}} onClear={() => {}} activeCount={0} />)
    expect(screen.queryByRole('button', { name: /more/ })).toBeNull()
    expect(screen.getAllByRole('button', { pressed: false })).toHaveLength(TYPE_PILLS_VISIBLE)
  })

  it('shows the largest types first, the rest behind "+ n more", plus any chosen one', () => {
    const types = make(TYPE_PILLS_VISIBLE + 5)
    const onChange = vi.fn()
    const chosen = types[0] // the smallest, so it would be hidden if not chosen
    render(<LibraryFilters options={opts(types)} filters={{ ...EMPTY, types: [chosen.value] }} onChange={onChange} onClear={() => {}} activeCount={1} />)
    const pills = screen.getAllByRole('button').filter(b => /^Type \d+/.test(b.textContent))
    expect(pills).toHaveLength(TYPE_PILLS_VISIBLE + 1)
    expect(pills[0].textContent).toContain(`Type ${types.length - 1}`)
    expect(within(pills.at(-1)).getByText(chosen.label)).toBeTruthy()
    expect(pills.at(-1).getAttribute('aria-pressed')).toBe('true')

    const hidden = types.length - TYPE_PILLS_VISIBLE - 1
    const more = screen.getByRole('button', { name: new RegExp(f.moreTypesTemplate.replace('{count}', hidden).replace('+', '\\+')) })
    expect(more.getAttribute('aria-expanded')).toBe('false')
    fireEvent.click(more)
    expect(screen.getAllByRole('button').filter(b => /^Type \d+/.test(b.textContent))).toHaveLength(types.length)
    expect(screen.getByRole('button', { name: new RegExp(f.fewerTypes) }).getAttribute('aria-expanded')).toBe('true')

    fireEvent.click(screen.getAllByRole('button').find(b => b.textContent.startsWith('Type 5')))
    expect(onChange).toHaveBeenCalledWith(expect.objectContaining({ types: [chosen.value, 'type5'] }))
  })
})
