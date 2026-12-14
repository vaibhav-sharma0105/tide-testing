// scripts/homePartnersPlugin.js
// Vite plugin (dev, build and Vitest): serves the module `virtual:home-partners` — the homepage
// "In good company" strip's data (partner total + the first HOME_LOGOS_MAX logos), worked out from
// the Partners snapshot and its logo manifest by src/utils/homePartners.js. Before this (2026-12-14)
// the homepage imported the whole snapshot and manifest: 12.1 kB gz in every visitor's first
// download, for ten logos near the bottom of the page. Now it ships only those entries. The
// snapshot files are still written only by the Partners sync; this reads them, never changes them.

import fs from 'fs'
import path from 'path'
import { homePartners } from '../src/utils/homePartners.js'
import { HOME_LOGOS_MAX } from '../src/config/partners.js'

const ID = 'virtual:home-partners'
const RESOLVED = '\0' + ID
const SNAPSHOT = 'src/data/sheets/partners.json'
const MANIFEST = 'src/data/partners-photos.json'

/** The module's data from files on disk; a missing or unreadable file counts as empty (the strip
    then hides itself, as it does before the first sync). */
export function readHomePartners(root) {
  const read = (rel) => {
    try { return JSON.parse(fs.readFileSync(path.join(root, rel), 'utf8')) } catch { return {} }
  }
  return homePartners(read(SNAPSHOT), read(MANIFEST), HOME_LOGOS_MAX)
}

export default function homePartnersPlugin() {
  let root = process.cwd()
  return {
    name: 'tide-home-partners',
    configResolved(config) { root = config.root },
    resolveId(id) { return id === ID ? RESOLVED : null },
    load(id) {
      if (id !== RESOLVED) return null
      this.addWatchFile(path.join(root, SNAPSHOT))
      this.addWatchFile(path.join(root, MANIFEST))
      return `export default ${JSON.stringify(readHomePartners(root))}`
    },
  }
}
