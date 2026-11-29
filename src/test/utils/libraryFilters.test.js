import { describe, it, expect } from 'vitest'
import { applyLibraryFilters, optionsFor, linkParts, gradeLabel, sortGrades, LIBRARY_GRADES, orderFilterOptions, OWNER_PINNED, facetOptions } from '../../utils/libraryFilters'
import { getVideoEmbedUrl } from '../../utils/videoLinks'
import { libraryTypeKey } from '../../config/library'

const list = [
  { id: '1', name: 'Zebra count', subject: 'Mathematics', type: 'Worksheet', ownership: 'TIDE Foundation', grades: ['GRADE 1'], concept: 'Addition' },
  { id: '2', name: 'Alpha words', subject: 'Language ', type: 'Flashcards', ownership: 'Jodo Gyan', grades: ['FOUNDATIONAL'], description: 'Phonics cards' },
  { id: '3', name: 'Beta', subject: 'mathematics', type: 'worksheet', ownership: 'TIDE Foundation', grades: ['GRADE 2', 'GRADE 3'] },
]
const none = { search: '', subjects: [], types: [], grades: [], owners: [] }

describe('Pramaan Library filters', () => {
  it('builds subject/type/owner options ignoring case and spaces, with counts', () => {
    expect(optionsFor(list, 'subject')).toEqual([
      { value: 'language', label: 'Language', count: 1 },
      { value: 'mathematics', label: 'Mathematics', count: 2 },
    ])
    expect(optionsFor(list, 'ownership').map(o => [o.label, o.count])).toEqual([['Jodo Gyan', 1], ['TIDE Foundation', 2]])
  })

  it('sorts by subject, then type, then name', () => {
    expect(applyLibraryFilters(list, none).map(r => r.id)).toEqual(['2', '3', '1'])
  })

  it('filters by subject, type, owner, grade and search (name, concept, description)', () => {
    expect(applyLibraryFilters(list, { ...none, subjects: ['mathematics'] }).map(r => r.id)).toEqual(['3', '1'])
    expect(applyLibraryFilters(list, { ...none, types: ['flashcards'] }).map(r => r.id)).toEqual(['2'])
    expect(applyLibraryFilters(list, { ...none, owners: ['jodo gyan'] }).map(r => r.id)).toEqual(['2'])
    expect(applyLibraryFilters(list, { ...none, grades: ['GRADE 3', 'FOUNDATIONAL'] }).map(r => r.id)).toEqual(['2', '3'])
    expect(applyLibraryFilters(list, { ...none, search: 'addition' }).map(r => r.id)).toEqual(['1'])
    expect(applyLibraryFilters(list, { ...none, search: 'PHONICS' }).map(r => r.id)).toEqual(['2'])
  })

  it('several values in one filter match ANY of them; different filters combine with AND', () => {
    expect(applyLibraryFilters(list, { ...none, subjects: ['mathematics', 'language'] }).map(r => r.id)).toEqual(['2', '3', '1'])
    expect(applyLibraryFilters(list, { ...none, types: ['flashcards', 'worksheet'], owners: ['jodo gyan'] }).map(r => r.id)).toEqual(['2'])
    expect(applyLibraryFilters(list, { ...none, owners: ['tide foundation', 'jodo gyan'], grades: ['GRADE 2'] }).map(r => r.id)).toEqual(['3'])
  })

  it('labels grades from YAML', () => {
    expect(gradeLabel('GRADE 4')).toBe('Grade 4')
    expect(gradeLabel('FOUNDATIONAL')).toBe('Foundational')
  })

  it('splits free text into links and text', () => {
    expect(linkParts('PDF: https://x.org/a.pdf and more')).toEqual([
      { text: 'PDF: ', href: null }, { text: 'https://x.org/a.pdf', href: 'https://x.org/a.pdf' }, { text: ' and more', href: null },
    ])
    expect(linkParts(null)).toEqual([])
  })

  it('matches free-typed types to the Pramaan colours', () => {
    expect(libraryTypeKey('worksheets')).toBe('Worksheet')
    expect(libraryTypeKey('Flashcard')).toBe('Flashcards')
    expect(libraryTypeKey('Poster')).toBeNull()
  })
})

describe('video links', () => {
  it('plays Drive and YouTube links, refuses anything else', () => {
    expect(getVideoEmbedUrl('https://drive.google.com/file/d/1Mr0VgHuNXsW-2g3/view?usp=drive_link')).toBe('https://drive.google.com/file/d/1Mr0VgHuNXsW-2g3/preview')
    expect(getVideoEmbedUrl('https://drive.google.com/open?id=1Mr0VgHuNXsW-2g3')).toBe('https://drive.google.com/file/d/1Mr0VgHuNXsW-2g3/preview')
    expect(getVideoEmbedUrl('https://www.youtube.com/watch?v=dQw4w9WgXcQ&t=3')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')
    expect(getVideoEmbedUrl('https://youtu.be/dQw4w9WgXcQ')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')
    expect(getVideoEmbedUrl('https://youtube.com/shorts/dQw4w9WgXcQ')).toBe('https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ')
    expect(getVideoEmbedUrl('https://vimeo.com/123')).toBeNull()
    expect(getVideoEmbedUrl('javascript:alert(1)')).toBeNull()
  })
})

describe('grade order', () => {
  it('lists Foundational first, then Grade 1 … Grade 12 (13 grades)', () => {
    expect(LIBRARY_GRADES).toEqual(['FOUNDATIONAL', ...Array.from({ length: 12 }, (_, i) => `GRADE ${i + 1}`)])
    expect(sortGrades(['GRADE 10', 'GRADE 3', 'FOUNDATIONAL', 'GRADE 1', 'BOGUS', 'GRADE 12'])).toEqual(['FOUNDATIONAL', 'GRADE 1', 'GRADE 3', 'GRADE 10', 'GRADE 12'])
    expect(sortGrades(undefined)).toEqual([])
  })
})

describe('order (one fixed order since the sort menu was removed, 2026-11-30)', () => {
  const rows = [
    { id: 'a', name: 'Zeta', subject: 'Science', type: 'Games', ownership: 'Beta Org' },
    { id: 'b', name: 'Alpha', subject: 'Mathematics', type: 'Worksheet', ownership: 'Alpha Org' },
    { id: 'c', name: 'Mid', subject: 'Mathematics', type: 'Flashcards', ownership: null },
    { id: 'd', name: 'Aardvark', subject: null, type: 'Games', ownership: 'X' },
  ]
  it('subject, then type, then name (A → Z); no subject last; old sort/dir values are ignored', () => {
    expect(applyLibraryFilters(rows, none).map(r => r.id)).toEqual(['c', 'b', 'a', 'd'])
    expect(applyLibraryFilters(rows, { ...none, sort: 'owner', dir: 'desc' }).map(r => r.id)).toEqual(['c', 'b', 'a', 'd'])
  })
})

describe('picker order (owner rule: TIDE Foundation pinned, A→Z, Other last)', () => {
  const opt = (label) => ({ value: label.toLowerCase(), label, count: 1 })
  it('owners: TIDE Foundation first, then A→Z, Other last ("TIDE, Other" is not Other)', () => {
    const owners = ['Other', 'NEEV', 'TIDE Foundation', 'anusandhan', 'TIDE, Other', 'Jodo Gyan', 'Vikram Sarabhai'].map(opt)
    expect(orderFilterOptions(owners, OWNER_PINNED).map(o => o.label))
      .toEqual(['TIDE Foundation', 'anusandhan', 'Jodo Gyan', 'NEEV', 'TIDE, Other', 'Vikram Sarabhai', 'Other'])
  })
  it('subjects: A→Z ignoring case, Other last, nothing pinned', () => {
    const subjects = ['Science', 'Other', 'Mathematics', 'GK', 'Language- Gujarati', 'Language- English'].map(opt)
    expect(orderFilterOptions(subjects).map(o => o.label))
      .toEqual(['GK', 'Language- English', 'Language- Gujarati', 'Mathematics', 'Science', 'Other'])
  })
})

describe('facetOptions (counts follow the other filters)', () => {
  const rows = [
    { id: '1', name: 'a', subject: 'Mathematics', type: 'Worksheet', ownership: 'TIDE Foundation', grades: ['GRADE 1'] },
    { id: '2', name: 'b', subject: 'Mathematics', type: 'Games', ownership: 'NEEV', grades: ['GRADE 1', 'GRADE 9'] },
    { id: '3', name: 'c', subject: 'Science', type: 'Worksheet', ownership: 'TIDE Foundation', grades: [] },
  ]
  it('with no filters, counts are library totals', () => {
    const f = facetOptions(rows, none)
    expect(f.totals).toEqual({ subject: 3, type: 3, owner: 3, grade: 3 })
    expect(f.subjects).toEqual([{ value: 'mathematics', label: 'Mathematics', count: 2 }, { value: 'science', label: 'Science', count: 1 }])
  })
  it('choosing an owner narrows subject/type counts but not the owner list itself', () => {
    const f = facetOptions(rows, { ...none, owners: ['tide foundation'] })
    expect(f.totals).toEqual({ subject: 2, type: 2, owner: 3, grade: 2 })
    expect(f.subjects.map(o => [o.label, o.count])).toEqual([['Mathematics', 1], ['Science', 1]])
    expect(f.types.map(o => [o.label, o.count])).toEqual([['Worksheet', 2]])
    expect(f.owners.map(o => [o.label, o.count])).toEqual([['NEEV', 1], ['TIDE Foundation', 2]])
  })
  it('keeps every chosen value visible, with count 0 when other filters exclude it', () => {
    const f = facetOptions(rows, { ...none, owners: ['neev'], subjects: ['science', 'mathematics'] })
    expect(f.subjects.find(o => o.value === 'science')).toEqual({ value: 'science', label: 'Science', count: 0 })
    expect(f.subjects.find(o => o.value === 'mathematics')).toEqual({ value: 'mathematics', label: 'Mathematics', count: 1 })
  })
  it('grades: only grades with resources, in LIBRARY_GRADES order; a chosen grade stays even at 0', () => {
    const f = facetOptions(rows, none)
    expect(f.grades).toEqual([{ value: 'GRADE 1', label: 'Grade 1', count: 2 }, { value: 'GRADE 9', label: 'Grade 9', count: 1 }])
    const g = facetOptions(rows, { ...none, owners: ['tide foundation'], grades: ['GRADE 9'] })
    expect(g.grades.map(o => [o.value, o.count])).toEqual([['GRADE 1', 1], ['GRADE 9', 0]])
    expect(LIBRARY_GRADES).toHaveLength(13)
  })
})
