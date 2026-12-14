// homePartners(): the homepage "In good company" data, worked out at build time
// (scripts/homePartnersPlugin.js). Made-up rows, not real Sheet data.
import { describe, it, expect } from 'vitest'
import { homePartners } from '../../utils/homePartners'
import { readHomePartners } from '../../../scripts/homePartnersPlugin.js'
import { HOME_LOGOS_MAX } from '../../config/partners'

const row = (id, name, priority = 'Low', type = 'Collaborators') => ({ id, type, priority, name, website: null, photoUrl: null })
const logo = (id, extra = {}) => ({ [id]: { thumb: `assets/images/partners/${id}-logo.webp`, thumbWidth: 120, thumbHeight: 60, ...extra } })

describe('homePartners', () => {
  it('keeps the Partners page order (priority, then A→Z) and only usable logos', () => {
    const snapshot = { resources: [row('A', 'Zeta', 'High'), row('B', 'Alpha', 'Low'), row('C', 'Beta', 'Extremely high'), row('D', 'Gamma', 'High'), row('E', 'Delta')] }
    const manifest = { ...logo('A'), ...logo('B'), ...logo('C'), ...logo('D', { placeholder: true }) } // E has none
    const { total, logos } = homePartners(snapshot, manifest, 10)
    expect(total).toBe(5)
    expect(logos.map(l => l.id)).toEqual(['C', 'A', 'B'])
    expect(logos[0]).toEqual({ id: 'C', thumb: 'assets/images/partners/C-logo.webp', width: 120, height: 60 })
  })

  it('stops at the maximum and counts only rows with a name and a type', () => {
    const rows = Array.from({ length: 14 }, (_, i) => row(`P${i}`, `Partner ${String(i).padStart(2, '0')}`))
    rows.push({ id: 'X', name: 'No type', type: '' })
    const manifest = Object.assign({}, ...rows.map(r => logo(r.id)))
    const { total, logos } = homePartners({ resources: rows }, manifest, HOME_LOGOS_MAX)
    expect(total).toBe(14)
    expect(logos).toHaveLength(HOME_LOGOS_MAX)
  })

  it('is empty for a missing snapshot (the strip then hides itself)', () => {
    expect(homePartners(undefined, undefined, 10)).toEqual({ total: 0, logos: [] })
    expect(readHomePartners('/no/such/folder')).toEqual({ total: 0, logos: [] })
  })

  it('reads the real committed files without error', () => {
    const { total, logos } = readHomePartners(process.cwd())
    expect(total).toBeGreaterThanOrEqual(logos.length)
    expect(logos.length).toBeLessThanOrEqual(HOME_LOGOS_MAX)
  })
})
