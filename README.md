# TIDE Foundation website

Static React rebuild of [tideinternational.org](https://tideinternational.org/) for the TIDE Foundation (Together in Development and Education), an NGO in Ahmedabad, India working on educational reform.

The site is a single-page app built with Vite and deployed as static files to GitHub Pages. Page copy lives in YAML files that a non-developer can edit. The "Pramaan" Resource Centre (activity-based learning resources) is built from a snapshot of a Google Sheet that a scheduled GitHub Actions job copies into the repository; no page calls Google at runtime.

## Tech stack

- Vite 8, React 19, React Router v7 (`BrowserRouter`, clean URLs)
- Tailwind CSS v3, Framer Motion 12, Lucide icons
- react-helmet-async for page titles and meta tags
- Vitest + Testing Library (unit), Playwright (end-to-end), ESLint 9

## Quick start

Requires Node 22.22+ or 24.15+ (the unit tests' jsdom 31 needs it; the CI workflows use Node 24) and npm.

```bash
npm ci                 # or npm install
cp .env.example .env.development   # then fill in the values (optional, see below)
npm run dev            # syncs content, then starts Vite on http://localhost:5173
```

### Environment variables

None are needed to run or build the site: every page, including the Pramaan Resource Centre, reads committed data. `.env.development` is gitignored; `.env.example` lists the only variables, which are used just to run the five Sheet syncs locally (`npm run content:sync-pramaan-library`, `npm run content:sync-publications`, `npm run content:sync-partners`, `npm run content:sync-social-changemakers`, `npm run content:sync-mcc-sessions`):

| Variable | Purpose |
|---|---|
| `PRAMAAN_LIBRARY_API_URL` | The Resource Centre Sheet's Apps Script web app URL (for `npm run content:sync-pramaan-library`) |
| `PRAMAAN_LIBRARY_SYNC_TOKEN` | Its secret key |

The Contribute page's Google Form link is not a variable: it is `formUrl` in `content/pages/abl-contribute.yaml`.

## Commands

| Command | What it does |
|---|---|
| `npm run dev` | Dev server (runs `content:sync` first via `predev`) |
| `npm run build` | Production build into `dist/` (runs `content:sync` first via `prebuild`), then prerenders every public page to HTML with headless Chromium (`scripts/prerender.mjs`; needs `npx playwright install chromium` once) |
| `npm run preview` | Serve the built `dist/` locally (for a base-path build set `GITHUB_ACTIONS=true` here too) |
| `npm run check:dist` | Check that links, assets and sitemap entries in `dist/` resolve, and the bundle-size budget |
| `npm run lint` | ESLint (includes the CMS guards that block hardcoded visible text, also in `aria-label`/`alt`/`title` props, in `src/pages` and `src/components`) |
| `npm test` | Vitest unit tests (`src/test/`; 46 files / 532 tests on 2026-11-28) |
| `npm run test:e2e` | Playwright specs in `e2e/` against the dev server (starts it on port 5173 if none is running) |
| `npm run test:e2e:site` | Playwright against the built base-path site (`GITHUB_ACTIONS=true` build first), Chromium — what CI runs |
| `npm run test:e2e:full` / `test:e2e:visual` | Same in Chromium, Firefox and WebKit with the full screen-size matrix (weekly CI) / screenshot baselines (local, Windows; see `e2e/visual/README.md`) |
| `npm run test:all` | Unit tests, then dev-server e2e |
| `npm run content:sync` | Convert `content/**/*.yaml` into `src/data/*.json` |
| `npm run content:validate` | Check YAML syntax and that referenced image files exist (a missing image is a warning); fails if any email or lives-impacted total in `content/` differs from `content/shared/site.yaml`, if the Resource Centre, Publications, Partners, Social Changemakers or MCC Sessions snapshot or its photo list is malformed, or if the Contribute `formUrl` is not a Google Forms link |
| `npm run content:bootstrap` | Write starter navigation/footer YAML if absent (safe to re-run) |
| `npm run content:sync-pramaan-library` | Refresh the Resource Centre snapshot and photos from its Sheet (normally run by CI; needs the two variables above) |
| `npm run content:sync-publications` | Refresh the Publications snapshot and thumbnails from its Sheet (normally run by CI; needs `PUBLICATIONS_API_URL` and `PUBLICATIONS_SYNC_TOKEN` in `.env.development`) |
| `npm run content:sync-partners` | Refresh the Partners snapshot and logos from its Sheet (normally run by CI; needs `PARTNERS_API_URL` and `PARTNERS_SYNC_TOKEN` in `.env.development`) |
| `npm run content:sync-social-changemakers` | Refresh the Past Social Changemakers snapshot and photos from its Sheet (normally run by CI; needs `SOCIAL_CHANGEMAKERS_API_URL` and `SOCIAL_CHANGEMAKERS_SYNC_TOKEN`) |
| `npm run content:sync-mcc-sessions` | Refresh the Past MCC Sessions snapshot and photos from its Sheet (normally run by CI; needs `MCC_SESSIONS_API_URL` and `MCC_SESSIONS_SYNC_TOKEN`) |
| `node scripts/a11y-audit.cjs [port]` | axe accessibility scan of every route; needs a dev server already running on that port (default 5175, e.g. `npx vite --port 5175`); the report is written to the OS temp folder as `a11y-report.json` |

## Where content lives

```
content/pages/*.yaml     one file per page (edit these to change copy and image paths)
content/shared/*.yaml    navigation, footer, common/UI microcopy, loader, error, 404 and coming-soon pages,
                         and site.yaml (site-wide facts: name, URL, logo, placeholder image, email, lives-impacted figure)
content/shared/llms.txt  template (not YAML) for the generated /llms.txt
src/data/*.json          GENERATED from content/ - do not edit by hand
public/assets/           images
```

`npm run content:sync` (run automatically before `dev` and `build`) turns the YAML into the JSON that the React components import. Non-developers should start with [CONTENT-GUIDE.md](CONTENT-GUIDE.md).

`content/shared/site.yaml` is the single source for the site name, URL, contact email and lives-impacted figure. `scripts/siteDataPlugin.js` (a Vite plugin) uses it to generate the page title, `og:site_name` and the JSON-LD blocks in `index.html`, to render `content/shared/llms.txt` to `/llms.txt`, and to generate `/robots.txt` and `/sitemap.xml` (page list: `src/config/siteRoutes.js`), at build and in dev. `npm run content:validate` fails if an email or lives-impacted total elsewhere in `content/` disagrees with it.

Any image that fails to load is replaced at runtime by `public/assets/images/shared/placeholder.svg` (`placeholderImage` in `site.yaml`; installed once from `src/main.jsx` by `src/utils/imagePlaceholder.js`; an `<img data-no-placeholder>` opts out). The old `/projects/*`, `/resources/*` and similar URLs were removed and show the NotFound page.

## Language

The site is English only. Page text comes straight from the YAML-generated JSON. The multilingual (English / Hindi / Gujarati) framework was removed; the last commit that contains it is kept under the local git tag `archive/multilingual-framework`. Recover a file with `git show archive/multilingual-framework:<path>` (for example `src/i18n/index.js`) or browse it with `git checkout archive/multilingual-framework`. The tag is local; push it (`git push origin archive/multilingual-framework`) if it needs to survive on the remote.

The site ships its fonts itself (self-hosted (`src/fonts.js`, Fontsource packages at exact versions; since 2026-12-14 — before, Google Fonts)), the Noto Devanagari and Gujarati families included, and `tailwind.config.js` lists them as glyph fallbacks after Playfair Display / Plus Jakarta Sans. Gujarati is needed because Pramaan resource data contains Gujarati titles; the owner chose to keep Devanagari as a fallback too.

## Deployment

Pushing to `main` (or running the workflow manually) triggers `.github/workflows/deploy.yml`: `npm ci`, `npm run lint`, `npm run content:validate`, `npm test`, `npm run build` (with the prerender), `npm run check:dist`, `npm run test:e2e:site` (Playwright on the built site), then upload `dist/` and deploy to GitHub Pages. Any failure stops the deploy. The build sets the Vite base path to `/tide-testing/` when `GITHUB_ACTIONS` is set (see `vite.config.js`). The five Sheet sync workflows (Resource Centre, Publications, Partners, Social Changemakers, MCC Sessions) start this one themselves after committing new data. `.github/workflows/e2e-nightly.yml` runs the full three-browser e2e suite every Sunday (no deploy). The build needs no secrets.

Repository secrets used by the workflows:

| Secret | Used by |
|---|---|
| `PRAMAAN_LIBRARY_API_URL` | `sync-pramaan-library.yml` |
| `PRAMAAN_LIBRARY_SYNC_TOKEN` | `sync-pramaan-library.yml` |
| `PUBLICATIONS_API_URL` | `sync-publications.yml` |
| `PUBLICATIONS_SYNC_TOKEN` | `sync-publications.yml` |
| `PARTNERS_API_URL` | `sync-partners.yml` |
| `PARTNERS_SYNC_TOKEN` | `sync-partners.yml` |
| `SOCIAL_CHANGEMAKERS_API_URL` | `sync-social-changemakers.yml` |
| `SOCIAL_CHANGEMAKERS_SYNC_TOKEN` | `sync-social-changemakers.yml` |
| `MCC_SESSIONS_API_URL` | `sync-mcc-sessions.yml` |
| `MCC_SESSIONS_SYNC_TOKEN` | `sync-mcc-sessions.yml` |

Deep links and reloads on GitHub Pages work because every public page is a prerendered file (`about/why-tide.html`, one per Resource Centre row); any other address gets the generated `404.html` (the NotFound page, HTTP 404), on top of which the app renders the matching route. A restore script at the top of `index.html` still handles old `/?/path` links. Serving from a domain root instead of `/tide-testing/` would need the base in `vite.config.js` changed and `SITE_ORIGIN` set for the prerender (absolute `og:image` URLs).

A second workflow, `.github/workflows/sync-pramaan-library.yml`, feeds the Pramaan Resource Centre (`/pramaan/resource-centre`): every 12 hours, when its Sheet changes (the Sheet's Apps Script asks GitHub to run it), or manually, it copies the consented rows and their photos into `src/data/sheets/pramaan-library.json`, `src/data/pramaan-library-photos.json` and `public/assets/images/pramaan-library/`, then starts the deploy. A third workflow, `.github/workflows/sync-publications.yml`, does the same for the Publications pages (`/tide/publications` for TIDE rows, `/thrive/publications` for THRIvE rows) from the "TIDE THRIvE Publications (Responses)" Sheet, every 12 hours at :27 and on Sheet change; live since 2026-11-20 (setup: `docs/PUBLICATIONS-SETUP-GUIDE.md`). Its thumbnails are trimmed and shaped by `scripts/lib/publications-images.js`. A fourth, `.github/workflows/sync-partners.yml`, feeds `/about/our-partners` from the "TIDE/THRIvE Partners (Responses)" Sheet (every 12 hours at :07 and on Sheet change; live since 2026-11-28 — setup: `docs/PARTNERS-SETUP-GUIDE.md`). A fifth, `.github/workflows/sync-social-changemakers.yml`, feeds the Past Social Changemakers profiles (every 12 hours at :17; live since 2026-11-23 — setup: `docs/SOCIAL-CHANGEMAKERS-SETUP-GUIDE.md`). A sixth, `.github/workflows/sync-mcc-sessions.yml`, feeds the Past MCC Sessions on `/education-for-harmony/mccx` (every 12 hours at :37; live since 2026-12-10 — setup: `docs/MCC-SESSIONS-SETUP-GUIDE.md`). No page calls Google at runtime.

## Documentation map

- [CLAUDE.md](CLAUDE.md) - project overview and orientation (also read by AI coding assistants)
- [AGENTS.md](AGENTS.md) - detailed component, pattern and design-system reference
- [CONTENT-GUIDE.md](CONTENT-GUIDE.md) - guide for non-technical content editors
- `docs/PRAMAAN-LIBRARY-SETUP-GUIDE.md`, `docs/PRAMAAN-LIBRARY-SHEET-SCHEMA.md`, `docs/PRAMAAN-HARDENING-PLAN.md` - the Pramaan Resource Centre (its Sheet, rules and status); `docs/PUBLICATIONS-SETUP-GUIDE.md`, `docs/PUBLICATIONS-SHEET-SCHEMA.md` - the Publications pages' Sheet; `docs/PARTNERS-SETUP-GUIDE.md`, `docs/PARTNERS-SHEET-SCHEMA.md` - the Partners page's Sheet; `docs/SHEET-INTEGRATION-PLAYBOOK.md` - how to connect any new Sheet
- `docs/OPERATIONS-INVENTORY.md`, `docs/OPERATIONS-RUNBOOK.md`, `docs/PLATFORM-LIMITS.md` - what the site depends on, what to do when something breaks, free-tier limits
- `docs/MIGRATION-OVERVIEW.md` (start here), `docs/MIGRATION-GOOGLE-SHEET-APPSCRIPT.md`, `docs/MIGRATION-GITHUB-REPOSITORY.md`, `docs/MAINTENANCE-GITHUB-PAT-REFRESH.md`, `docs/MAINTENANCE-CONTRIBUTE-FORM-LINK.md` - handover and maintenance
- `docs/ARCHITECTURE.html`, `docs/ARCHITECTURE-DATAFLOW.html` - system diagrams (open in a browser)
- `docs/specs/` - planning specs and reviews (the site restructure, a review of pages that have since been removed, and the multilingual spec for the removed framework)
