import { describe, it, expect } from 'vitest'
import { BookOpen, ClipboardCheck, FileText, Lightbulb, NotebookPen, Shapes, Video } from 'lucide-react'
import { TYPE_COLORS, TONE_CLASSES, getTypeColors, TAB_STYLE_MAP } from '../../config/abl'
import { libraryTypeColors } from '../../config/library'
import { typeIconFor } from '../../components/abl/typeIconRules'
import {
  FIXED_TYPE_HEX, contrastRatio, farthestHue, hexToHue, registerTypes, toneShades, toneStyle, typeHue, typeNameKey,
} from '../../utils/typeTones'
import register from '../../data/pramaan-type-colors.json'
import snapshot from '../../data/sheets/pramaan-library.json'

const hueGap = (a, b) => { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d }

// Types the Sheet adds later (owner decision 2026-12-13): a colour of their own, given the first
// time the sync sees them and never changed; an icon from words in the name. No code change.
describe('resource type colours', () => {
  it('the four Pramaan types keep their fixed colours', () => {
    expect(libraryTypeColors('Worksheet')).toBe(TYPE_COLORS.blue)
    expect(libraryTypeColors('Kit')).toBe(TYPE_COLORS.violet)
    expect(libraryTypeColors('flashcard')).toBe(TYPE_COLORS.amber)
    expect(libraryTypeColors('Game')).toBe(TYPE_COLORS.emerald)
  })

  it('the fixed-type list the sync avoids matches the four fixed types', () => {
    const fixedKeys = Object.keys(TAB_STYLE_MAP).filter(k => k !== '_default').map(typeNameKey).sort()
    expect(Object.keys(FIXED_TYPE_HEX).sort()).toEqual(fixedKeys)
  })

  it('a new type uses its registered hue (capitals, spaces, final "s" ignored)', () => {
    const c = getTypeColors('Lesson plans')
    const hue = register.types.find(t => t.key === 'lesson plan').hue
    expect(c.style).toEqual(toneStyle(hue))
    expect(c.badge).toBe(TONE_CLASSES.badge)
    expect(getTypeColors(' LESSON  PLAN ').style).toEqual(c.style)
    expect(libraryTypeColors('Lesson plans').style).toEqual(c.style)
    expect(getTypeColors('').style).toBeUndefined()
    expect(getTypeColors(undefined)).toBe(TYPE_COLORS.gray)
  })

  it('every type in the snapshot is either fixed or registered', () => {
    for (const r of snapshot.resources) {
      const key = typeNameKey(r.type)
      if (!key) continue
      expect(Boolean(FIXED_TYPE_HEX[key] || register.types.some(t => t.key === key)), r.type).toBe(true)
    }
  })

  it('registering: new types get hues far from every used one; existing entries never move', () => {
    const first = registerTypes({ types: [] }, ['Book', 'Worksheets', 'Kit', ''], '2026-12-13')
    expect(first.added.map(t => t.key)).toEqual(['book'])
    const fixedHues = Object.values(FIXED_TYPE_HEX).map(hexToHue)
    const next = registerTypes(first.register, ['Videos', 'book', 'Assessment', 'Charts', 'Posters'], '2027-01-01')
    expect(next.register.types[0]).toEqual(first.register.types[0])
    expect(next.added.map(t => t.key)).toEqual(['assessment', 'chart', 'poster', 'video'])
    const hues = next.register.types.map(t => t.hue)
    expect(new Set(hues).size).toBe(hues.length)
    // each new hue is at least as far from the earlier ones as any other hue could be
    next.register.types.forEach((t, i) => {
      const before = [...fixedHues, ...hues.slice(0, i)]
      expect(t.hue).toBe(farthestHue(before))
      expect(Math.min(...before.map(h => hueGap(h, t.hue)))).toBeGreaterThanOrEqual(20)
    })
    // a type that left the Sheet keeps its entry (and colour) for when it comes back
    expect(registerTypes(next.register, [], '2027-02-01').register.types).toEqual(next.register.types)
  })

  it('a type not yet registered gets the hue the next sync would give it', () => {
    expect(typeHue(register, 'Brand new kind')).toBe(registerTypes(register, ['Brand new kind'], 'x').added[0].hue)
    expect(typeHue(register, 'Book')).toBe(register.types.find(t => t.key === 'book').hue)
  })

  it('every generated colour meets AAA 7:1, at every hue', () => {
    for (let h = 0; h < 360; h++) {
      const s = toneShades(h)
      expect(contrastRatio(s[900], s[50])).toBeGreaterThanOrEqual(7)
      expect(contrastRatio(s[900], s[100])).toBeGreaterThanOrEqual(7)
      expect(contrastRatio(s[900], '#ffffff')).toBeGreaterThanOrEqual(7)
      expect(contrastRatio('#ffffff', s[800])).toBeGreaterThanOrEqual(7)
    }
  })

  it('the generated palette has the same keys as the named ones', () => {
    expect(Object.keys(TONE_CLASSES).sort()).toEqual(Object.keys(TYPE_COLORS.blue).sort())
    expect(Object.keys(TYPE_COLORS.gray).sort()).toEqual(Object.keys(TYPE_COLORS.blue).sort())
  })
})

describe('resource type icons', () => {
  it('picks an icon from words in the name, else a neutral one', () => {
    expect(typeIconFor('Worksheet')).toBe(FileText)
    expect(typeIconFor('Book')).toBe(BookOpen)
    expect(typeIconFor('Lesson plans')).toBe(NotebookPen)
    expect(typeIconFor('Assessment')).toBe(ClipboardCheck)
    expect(typeIconFor('Videos')).toBe(Video)
    expect(typeIconFor('Project Guides')).toBe(Lightbulb)
    expect(typeIconFor('Something new')).toBe(Shapes)
    expect(typeIconFor(undefined)).toBe(Shapes)
  })
})
