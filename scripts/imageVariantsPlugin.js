// scripts/imageVariantsPlugin.js
// Vite plugin (build only): makes the sized WebP copies of the YAML CMS photos
// (scripts/lib/image-variants.js), writes them into dist/assets/optimized/ and hands the list to
// the app as the global __IMAGE_VARIANTS__, which src/utils/imgSrc.js reads to pick a copy.
// It runs inside every `vite build` (so also in deploy.yml), whoever pushed and however — no
// separate step to remember. Copies are cached in node_modules/.cache/tide-image-variants, so a
// rebuild only processes new or changed photos. If anything fails, the build carries on and the
// site serves the originals, exactly as before this plugin existed.

import path from 'path'
import { buildVariants } from './lib/image-variants.js'

export default function imageVariantsPlugin() {
  let result = { manifest: {}, files: [], problems: [] }
  return {
    name: 'tide-image-variants',
    apply: 'build',
    async config(_config, { command }) {
      if (command !== 'build') return undefined
      const root = process.cwd()
      try {
        const sharp = (await import('sharp')).default
        result = await buildVariants({
          publicDir: path.join(root, 'public'),
          contentDirs: [path.join(root, 'content/pages'), path.join(root, 'content/shared')],
          cacheDir: path.join(root, 'node_modules/.cache/tide-image-variants'),
          sharp,
          log: (m) => console.log(m),
        })
      } catch (e) {
        console.warn(`image variants: skipped (${e.message}); the originals are served`)
        result = { manifest: {}, files: [], problems: [] }
      }
      for (const p of result.problems) console.warn(`image variants: kept the original — ${p}`)
      return { define: { __IMAGE_VARIANTS__: JSON.stringify(result.manifest) } }
    },
    generateBundle() {
      for (const f of result.files) this.emitFile({ type: 'asset', fileName: f.fileName, source: f.source })
    },
  }
}
