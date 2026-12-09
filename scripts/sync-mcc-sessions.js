// MCC Sessions sync (the "MCC and MCCx Overview for Website (Responses)" Sheet):
// pulls publishable rows AND photos from its Apps Script (apps-script/mcc-sessions/Code.gs),
// validates them, and writes the snapshot (src/data/sheets/mcc-sessions.json) plus
// self-hosted WebP photos (public/assets/images/mcc-sessions/ +
// src/data/mcc-sessions-photos.json). The workflow commits them together.
//
// Each session has at most one photo, photo id = the session id. Photos get the same treatment as the
// Past SCF photos (turned upright, ≤ 1200 px, never cropped, WebP), so the renderer is shared.
// Safety rules: scripts/lib/mcc-sessions-snapshot.js (and the shared ones in snapshot-core.js).
// A structural problem publishes NOTHING and fails the run unless ALLOW_LARGE_CHANGE=true. A photo
// Drive can't read keeps its previous copy; photos are deleted only when their row or link is gone.
// The run's plumbing is shared with every sync: scripts/lib/sync-runner.js.
//
// Run:  npm run content:sync-mcc-sessions
// Env:  MCC_SESSIONS_API_URL, MCC_SESSIONS_SYNC_TOKEN (required);
//       ALLOW_LARGE_CHANGE, SYNC_REPORT_PATH (optional)
// Locally, put the two required values in .env.development (gitignored) — the script reads it.

import fs from 'fs/promises'
import path from 'path'
import os from 'os'
import { renderFellowPhoto as renderSessionPhoto } from './lib/social-changemakers-images.js'
import {
  normalizeMccSessions, buildMccSessionsSnapshot, serializeSnapshot, validateMccSessions,
  planMccSessionsPhotos, photoDeletionError, photosFromExport, isSafeId, photoFileBase,
} from './lib/mcc-sessions-snapshot.js'
import {
  loadLocalEnv, createRedactor, createFetchJson, readJson, createReport, fetchExport, notePatExpiry,
  refuseUnlessAllowed, fetchPhotos, deletePhotos, writeResults, runSync,
} from './lib/sync-runner.js'

loadLocalEnv('MCC_SESSIONS_')

const API_URL = process.env.MCC_SESSIONS_API_URL
const TOKEN = process.env.MCC_SESSIONS_SYNC_TOKEN
const ALLOW_LARGE_CHANGE = process.env.ALLOW_LARGE_CHANGE === 'true'
const REPORT_PATH = process.env.SYNC_REPORT_PATH || path.join(os.tmpdir(), 'mcc-sessions-sync-report.md')

const MIN_SCRIPT_VERSION = 2 // v2: fixed tab + column names (2026-12-09)
const PAT_WARN_DAYS = 21
const SLOW_EXPORT_MS = 120_000

const SNAPSHOT_PATH = path.resolve('src/data/sheets/mcc-sessions.json')
const MANIFEST_PATH = path.resolve('src/data/mcc-sessions-photos.json')
const ASSETS_DIR = path.resolve('public/assets/images/mcc-sessions')
const ASSETS_URL = 'assets/images/mcc-sessions'
const MAX_RAW_BYTES = 25 * 1024 * 1024
// Keep every run well inside the workflow's 30-minute limit; photos left over are fetched next run.
const REQUEST_TIMEOUT_MS = 60_000
const MAX_PHOTOS_PER_RUN = Number(process.env.MAX_PHOTOS_PER_RUN) || 100
const PHOTO_TIME_BUDGET_MS = 20 * 60_000

const redactToken = createRedactor(TOKEN)
const fetchJson = createFetchJson({ redactToken, timeoutMs: REQUEST_TIMEOUT_MS })
const report = createReport({
  reportPath: REPORT_PATH,
  summaryTitle: 'MCC Sessions sync',
  setupGuide: 'docs/MCC-SESSIONS-SETUP-GUIDE.md',
  workflowName: 'Sync MCC Sessions',
})

function apiUrl(params) {
  return `${API_URL}?${new URLSearchParams({ ...params, token: TOKEN })}`
}

async function processPhoto({ id, fileId, modifiedTime }) {
  const imgRes = await fetchJson(apiUrl({ action: 'fetchImage', id }))
  if (!imgRes?.success) throw new Error(imgRes?.error ?? 'no response')
  const raw = Buffer.from(imgRes.base64, 'base64')
  if (raw.length > MAX_RAW_BYTES) throw new Error(`image too large (${raw.length} bytes)`)
  const photo = await renderSessionPhoto(raw)
  const fileBase = photoFileBase(id)
  await fs.writeFile(path.join(ASSETS_DIR, `${fileBase}.webp`), photo.buffer)
  return {
    fileId,
    modifiedTime: imgRes.modifiedTime || modifiedTime,
    // Pixel size, so the page can reserve the right space (no layout shift).
    width: photo.width, height: photo.height,
    thumb: `${ASSETS_URL}/${fileBase}.webp`,
  }
}

async function main() {
  if (!API_URL) throw new Error('MCC_SESSIONS_API_URL is not set')
  if (!TOKEN) throw new Error('MCC_SESSIONS_SYNC_TOKEN is not set')

  console.log('Fetching the sessions from the Apps Script…')
  const res = await fetchExport({
    fetchJson, url: apiUrl({ action: 'export' }), minScriptVersion: MIN_SCRIPT_VERSION,
    codeGsPath: 'apps-script/mcc-sessions/Code.gs', slowExportMs: SLOW_EXPORT_MS, report,
  })
  const s = res.stats ?? {}
  report.notes.push(`Sheet: ${s.rows ?? '?'} filled rows → ${s.published ?? '?'} published (${s.noPhoto ?? '?'} without a photo, ${s.noDate ?? '?'} without a date); not published: ${s.noName ?? '?'} without a session name; ${s.idFromContent ?? 0} typed in without a Timestamp (id made from name + date).`)
  notePatExpiry(report, res.health, PAT_WARN_DAYS)

  const previous = await readJson(SNAPSHOT_PATH, null)
  const localManifest = await readJson(MANIFEST_PATH, {})

  const { resources, photoLinks, problems } = normalizeMccSessions(res)
  report.problems.push(...problems)
  const snapshot = buildMccSessionsSnapshot(resources, previous, new Date().toISOString())

  const plan = planMccSessionsPhotos(photoLinks, photosFromExport(res.photos), localManifest)
  report.problems.push(...plan.problems)

  const structural = validateMccSessions(snapshot, previous)
  const deleteErr = photoDeletionError(plan.toDelete.length, Object.keys(localManifest).length)
  if (deleteErr) structural.push(deleteErr)

  console.log(`  ${snapshot.meta.total} sessions; ${plan.toFetch.length} photos to fetch, ${plan.toDelete.length} to delete; ${report.problems.length} row problem(s)`)

  await refuseUnlessAllowed({ structural, allowLargeChange: ALLOW_LARGE_CHANGE, report })

  await fs.mkdir(ASSETS_DIR, { recursive: true })
  const fetchedChanged = await fetchPhotos({
    plan, manifest: localManifest, processPhoto,
    maxPhotos: MAX_PHOTOS_PER_RUN, timeBudgetMs: PHOTO_TIME_BUDGET_MS, report, redactToken,
  })
  const deletedChanged = await deletePhotos({ ids: plan.toDelete, manifest: localManifest, assetsDir: ASSETS_DIR, isSafeId })

  await writeResults({
    snapshotPath: SNAPSHOT_PATH, snapshotText: serializeSnapshot(snapshot), manifestPath: MANIFEST_PATH,
    manifest: localManifest, manifestChanged: fetchedChanged || deletedChanged, report,
  })
}

runSync(main, { report, redactToken })
