// scripts/siteDataPlugin.js
// Vite plugin: turns the site-wide facts in content/shared/site.yaml into the
// places that can't read them at runtime —
//   * index.html : <title>, og:site_name and the two JSON-LD blocks
//   * llms.txt   : rendered from content/shared/llms.txt, served in dev and
//                  emitted into the build output at the site root
// Reads the YAML directly (not src/data/site.json) so it never depends on
// `npm run content:sync` having run first.

import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { load as loadYaml } from 'js-yaml'
import { PRIMARY_ROUTES, RESOURCE_ROUTE, resourcePath } from '../src/config/siteRoutes.js'

export const SITE_YAML = path.join('content', 'shared', 'site.yaml')
export const LLMS_TEMPLATE = path.join('content', 'shared', 'llms.txt')
export const JSONLD_MARKER = '<!-- site-jsonld -->'

export function loadSite(root = process.cwd()) {
  const site = loadYaml(fs.readFileSync(path.join(root, SITE_YAML), 'utf8'))
  for (const key of ['name', 'url', 'logo', 'email', 'livesImpacted', 'gradeRange', 'foundingYear', 'description']) {
    if (!site || typeof site[key] !== 'string' || !site[key]) {
      throw new Error(`${SITE_YAML}: missing required key "${key}"`)
    }
  }
  return site
}

export function siteDescription(site) {
  return site.description
    .replaceAll('{livesImpacted}', site.livesImpacted)
    .replaceAll('{foundingYear}', site.foundingYear)
}

// Join the site URL and a root-relative path with exactly one slash.
function joinUrl(url, p) {
  return `${url.replace(/\/+$/, '')}/${p.replace(/^\/+/, '')}`
}

const readYaml = (root, ...parts) => {
  try {
    return loadYaml(fs.readFileSync(path.join(root, ...parts), 'utf8')) || {}
  } catch {
    return {}
  }
}

/**
 * Organisation facts kept in other YAML files: the social profiles (footer.yaml: the links of the
 * FIRST `socialGroups` entry, TIDE's own — later groups such as THRIvE are other profiles, not
 * TIDE Foundation's) and the postal address (contact.yaml `info.address`, as one line —
 * its parts are not stored separately, so it stays a text address).
 */
export function loadOrgFacts(root = process.cwd()) {
  const footer = readYaml(root, 'content', 'shared', 'footer.yaml')
  const contact = readYaml(root, 'content', 'pages', 'contact.yaml')
  const own = Array.isArray(footer.socialGroups) && footer.socialGroups[0] ? footer.socialGroups[0].links : []
  const sameAs = (own || []).map((s) => s && s.href).filter((h) => typeof h === 'string' && /^https:\/\//.test(h))
  const address = contact.info && typeof contact.info.address === 'string' ? contact.info.address : undefined
  return { sameAs, address }
}

export function buildJsonLd(site, facts = {}) {
  const ngo = {
    '@context': 'https://schema.org',
    '@type': 'NGO',
    name: site.name,
    alternateName: site.alternateName,
    url: site.url,
    logo: joinUrl(site.url, site.logo),
    description: siteDescription(site),
    foundingDate: site.foundingYear,
    foundingLocation: { '@type': 'Place', name: site.location },
    areaServed: { '@type': 'Country', name: site.country },
    contactPoint: { '@type': 'ContactPoint', contactType: 'general', email: site.email },
    keywords: site.keywords,
    ...(facts.address ? { address: facts.address } : {}),
    ...(facts.sameAs && facts.sameAs.length ? { sameAs: facts.sameAs } : {}),
  }
  const website = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: site.name,
    url: site.url,
    description: site.websiteDescription,
    inLanguage: [site.language],
  }
  return [ngo, website]
}

// "<" is escaped so no field value can ever close the <script> element.
function ldScript(obj) {
  const json = JSON.stringify(obj).replace(/</g, '\\u003c')
  return `<script type="application/ld+json">\n${json}\n</script>`
}

const escapeAttr = (s) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;')
const escapeText = (s) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;')

export function transformHtml(html, site, facts = {}) {
  if (!html.includes(JSONLD_MARKER)) {
    throw new Error(`index.html: missing ${JSONLD_MARKER} marker for the JSON-LD blocks`)
  }
  const blocks = buildJsonLd(site, facts).map(ldScript).join('\n    ')
  return html
    .replace(JSONLD_MARKER, () => blocks)
    .replace(/<title>[\s\S]*?<\/title>/, () => `<title>${escapeText(site.name)}</title>`)
    .replace(
      /(<meta\s+property="og:site_name"\s+content=")[^"]*(")/,
      (_, a, b) => `${a}${escapeAttr(site.name)}${b}`,
    )
}

// ── Content-Security-Policy for built pages ──────────────────────────────────────────────────────

/** CSP source for an inline script's text, as the browser hashes it (after the parser turns CR LF into LF). */
export const scriptHash = (text) =>
  `'sha256-${createHash('sha256').update(String(text).replace(/\r\n?/g, '\n'), 'utf8').digest('base64')}'`

/** Hashes of the inline scripts that run (no src, not a JSON / JSON-LD data block). */
export function inlineScriptHashes(html) {
  const out = []
  for (const m of html.matchAll(/<script(\s[^>]*)?>([\s\S]*?)<\/script>/gi)) {
    const attrs = m[1] || ''
    if (/\ssrc\s*=/i.test(attrs) || /\stype\s*=\s*["']?application\/(ld\+)?json/i.test(attrs)) continue
    out.push(scriptHash(m[2]))
  }
  return out
}

/**
 * Built pages only: script-src loses 'unsafe-inline' and lists the hash of each inline script instead,
 * so a script injected into a saved page (e.g. through Sheet text) would not run. Throws if the CSP
 * meta or its script-src is missing, so the build can't silently ship without it.
 */
export function strictScriptSrc(html) {
  const hashes = inlineScriptHashes(html)
  let found = false
  const out = html.replace(/(<meta\s+http-equiv="Content-Security-Policy"\s+content="[^"]*?script-src)([^;"]*)/i, (_, head, list) => {
    found = true
    const sources = list.trim().split(/\s+/).filter((t) => t && t !== "'unsafe-inline'")
    return `${head} ${[...sources, ...hashes].join(' ')}`
  })
  if (!found) throw new Error('index.html: no Content-Security-Policy meta with a script-src')
  return out
}

// ── robots.txt, sitemap.xml and the llms.txt page list ─────────────────────────────────────────

const xmlEscape = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')

const ICON_TYPES = { '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.webp': 'image/webp' }

/** The browser-tab icon from site.yaml `favicon` (falls back to `logo`), under the site's base path.
 *  Done here, after Vite's own HTML changes, so the base is added by hand (Vite won't see this tag). */
export function faviconTag(site, base = '/') {
  const file = String(site.favicon || site.logo || '').replace(/^\/+/, '')
  if (!file) return ''
  const type = ICON_TYPES[(file.match(/\.[a-z0-9]+$/i) || [''])[0].toLowerCase()]
  const href = `${base.replace(/\/*$/, '/')}${file}`.replace(/"/g, '&quot;')
  return `<link rel="icon"${type ? ` type="${type}"` : ''} href="${href}" />`
}

/** robots.txt from site.yaml. indexable: false (staging) shuts every crawler out; otherwise search and
 *  answer engines may crawl and the training crawlers follow allowTraining (owner decision 2026-11-26:
 *  training always off, search on once live). */
export function buildRobots(site) {
  const c = site.crawlers || {}
  // Paths no crawler may read even when live (site.yaml crawlers.private), e.g. the students' profiles.
  const keepOut = (c.private || []).map((p) => `\nDisallow: ${p}`).join('')
  const group = (agents, rule) => (agents || []).map((a) => `User-agent: ${a}\n${rule}${rule === 'Allow: /' ? keepOut : ''}\n`).join('\n')
  if (site.indexable === false) {
    return [
      '# Built from content/shared/site.yaml by scripts/siteDataPlugin.js. Do not edit dist/robots.txt.',
      '# indexable: false (staging, before the domain moves): no crawler is welcome. Set indexable: true at',
      '# go-live; search engines are then allowed and the training crawlers follow allowTraining.',
      '',
      'User-agent: *',
      'Disallow: /',
      '',
    ].join('\n')
  }
  return [
    '# Built from content/shared/site.yaml (crawlers, url) by scripts/siteDataPlugin.js. Do not edit dist/robots.txt.',
    '# Note: crawlers read robots.txt only at the root of a host, so this file takes effect once the site is',
    '# served from its own domain (on a GitHub Pages project address it is ignored).',
    '',
    'User-agent: *',
    `Allow: /${keepOut}`,
    '',
    '# Search engines and AI answer engines (fetch pages to show, link or cite them)',
    group(c.search, 'Allow: /'),
    `# AI training crawlers (allowTraining: ${c.allowTraining === false ? 'false' : 'true'})`,
    group(c.training, c.allowTraining === false ? 'Disallow: /' : 'Allow: /'),
    `Sitemap: ${joinUrl(site.url, 'sitemap.xml')}`,
    '',
  ].join('\n')
}

/** The newest commit date (ISO, YYYY-MM-DD) of `files`, or null without usable git history. */
export function gitLastmod(files, root = process.cwd()) {
  try {
    const opts = { cwd: root, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }
    if (execFileSync('git', ['rev-parse', '--is-shallow-repository'], opts).trim() === 'true') return null
    const out = execFileSync('git', ['log', '-1', '--format=%cI', '--', ...files], opts).trim()
    return out ? out.slice(0, 10) : null
  } catch {
    return null
  }
}

/** Every URL that belongs in sitemap.xml: primary pages (minus sitemap: false) + one per resource. */
export function sitemapEntries(resources, lastmod = () => null) {
  const entries = PRIMARY_ROUTES.filter((r) => r.sitemap !== false).map((r) => ({ path: r.path, lastmod: lastmod(r.sources) }))
  const resLastmod = resources.length ? lastmod(RESOURCE_ROUTE.sources) : null
  for (const r of resources) entries.push({ path: resourcePath(r.id), lastmod: resLastmod })
  return entries
}

export function buildSitemap(site, entries) {
  const urls = entries.map(({ path: p, lastmod }) =>
    `  <url><loc>${xmlEscape(joinUrl(site.url, p))}</loc>${lastmod ? `<lastmod>${lastmod}</lastmod>` : ''}</url>`)
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<!-- Built from src/config/siteRoutes.js, the Resource Centre snapshot and site.yaml url by scripts/siteDataPlugin.js. English only: no hreflang. -->',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n')
}

export function loadResources(root = process.cwd()) {
  try {
    const snap = JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', 'sheets', 'pramaan-library.json'), 'utf8'))
    return Array.isArray(snap.resources) ? snap.resources.filter((r) => r && r.id) : []
  } catch {
    return []
  }
}

/**
 * The llms.txt "Key Pages" list: one line per sitemap page, link text = the page's breadcrumb name
 * (site.yaml breadcrumbs.home for "/"), description = its meta.seoDescription — both from the
 * generated src/data JSON of the page's YAML (the YAML→JSON sync has filled tokens such as {gradeRange}).
 */
export function llmsPages(site, root = process.cwd()) {
  return PRIMARY_ROUTES.filter((r) => r.sitemap !== false).map((r) => {
    const name = path.basename(r.sources[0], '.yaml')
    let meta = {}
    try {
      meta = JSON.parse(fs.readFileSync(path.join(root, 'src', 'data', `${name}.json`), 'utf8')).meta || {}
    } catch { /* page data missing: name falls back below */ }
    const label = r.path === '/' ? site.breadcrumbs?.home : meta.breadcrumbName
    return { path: r.path, label: label || meta.seoTitle || r.path, description: meta.seoDescription || '' }
  })
}

export function renderLlms(template, site, pages = []) {
  const values = {
    name: site.name,
    url: site.url.replace(/\/+$/, ''),
    email: site.email,
    livesImpacted: site.livesImpacted,
    gradeRange: site.gradeRange,
    foundingYear: site.foundingYear,
    location: site.location,
    pages: pages
      .map((p) => `- [${p.label}](${joinUrl(site.url, p.path)})${p.description ? ` — ${p.description}` : ''}`)
      .join('\n'),
  }
  return template.replace(/\{\{\s*(\w+)\s*\}\}/g, (_, key) => {
    if (!(key in values)) throw new Error(`${LLMS_TEMPLATE}: unknown token {{${key}}}`)
    return values[key]
  })
}

export default function siteDataPlugin() {
  let root = process.cwd()
  let base = '/'
  const readSite = () => loadSite(root)
  const readLlms = () => {
    const site = readSite()
    return renderLlms(fs.readFileSync(path.join(root, LLMS_TEMPLATE), 'utf8'), site, llmsPages(site, root))
  }
  const readRobots = () => buildRobots(readSite())
  const readSitemap = () =>
    buildSitemap(readSite(), sitemapEntries(loadResources(root), (files) => gitLastmod(files, root)))
  const served = { '/llms.txt': [readLlms, 'text/plain'], '/robots.txt': [readRobots, 'text/plain'], '/sitemap.xml': [readSitemap, 'application/xml'] }

  let isBuild = false
  return {
    name: 'tide-site-data',
    configResolved(config) {
      root = config.root
      base = config.base || '/'
      isBuild = config.command === 'build'
    },
    buildStart() {
      this.addWatchFile(path.join(root, SITE_YAML))
      this.addWatchFile(path.join(root, LLMS_TEMPLATE))
    },
    transformIndexHtml: {
      // 'post': after Vite's own changes, so the hashed scripts are exactly what is shipped.
      order: 'post',
      handler(html) {
        const site = readSite()
        const out = transformHtml(html, site, loadOrgFacts(root))
          .replace(/<!-- site-favicon[^>]*-->/, faviconTag(site, base))
        return isBuild ? strictScriptSrc(out) : out
      },
    },
    generateBundle() {
      for (const [file, [read]] of Object.entries(served)) {
        this.emitFile({ type: 'asset', fileName: file.slice(1), source: read() })
      }
    },
    configureServer(server) {
      const prefix = base.replace(/\/+$/, '')
      server.middlewares.use((req, res, next) => {
        let pathname = (req.url || '').split('?')[0]
        if (prefix && pathname.startsWith(`${prefix}/`)) pathname = pathname.slice(prefix.length)
        const hit = served[pathname]
        if (!hit) return next()
        try {
          res.setHeader('Content-Type', `${hit[1]}; charset=utf-8`)
          res.end(hit[0]())
        } catch (e) {
          next(e)
        }
      })
    },
  }
}
