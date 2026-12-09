// Every site Sheet script reads its Sheet the same way (owner decision 2026-12-09): one fixed tab
// name and fixed column names, through one shared helper block (readTab_ / mapColumns_ /
// normHeader_). Apps Script projects can't share code, so the block is copied into each Code.gs;
// this test keeps the copies identical and checks each script uses them, not the old guessing.
import { describe, it, expect } from 'vitest'
import fs from 'node:fs'

const START = '// ─── Tab + column contract helpers'
const END = '/**\n * Reads the responses tab.'
// Every site Sheet script (all four moved to the fixed contract on 2026-12-09; MCC Sessions started on it).
const SCRIPTS = ['pramaan-library', 'publications', 'partners', 'social-changemakers', 'mcc-sessions']

const read = name => fs.readFileSync(`apps-script/${name}/Code.gs`, 'utf8').replace(/\r\n/g, '\n')
const helpers = src => {
  const a = src.indexOf(START)
  const b = src.indexOf(END, a)
  return a === -1 || b === -1 ? null : src.slice(a, b)
}

describe('Sheet scripts: one tab + column contract', () => {
  const reference = helpers(read(SCRIPTS[0]))

  it('covers every script in apps-script/', () => {
    expect(fs.readdirSync('apps-script').filter(d => fs.existsSync(`apps-script/${d}/Code.gs`)).sort()).toEqual([...SCRIPTS].sort())
  })

  it('the reference script has the helper block', () => {
    expect(reference).toContain('function readTab_(')
    expect(reference).toContain('function mapColumns_(')
  })

  for (const name of SCRIPTS) {
    it(`${name}: identical helpers, a fixed TAB_NAME, plain column names, no tab guessing`, () => {
      const src = read(name)
      expect(helpers(src)).toBe(reference)
      expect(src).toMatch(/^var TAB_NAME = '[^']+';/m)
      expect(src).toContain('readTab_(')
      expect(src).toContain('mapColumns_(')
      expect(src).not.toContain('findResponsesSheet_')
      expect(src).not.toMatch(/\{\s*re:\s*\//) // no more start-of-text regexes in COLUMNS
    })
  }
})
