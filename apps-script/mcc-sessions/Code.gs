/**
 * MCC Sessions (Past MCC Sessions on the MCCx page) — Google Apps Script, version 2.
 *
 * THIS FILE IS THE SOURCE OF TRUTH. It belongs to the Sheet
 * "MCC and MCCx Overview for Website (Responses)".
 * Click-by-click install: docs/MCC-SESSIONS-SETUP-GUIDE.md.
 * Column rules: docs/MCC-SESSIONS-SHEET-SCHEMA.md.
 *
 * PRIVACY: only the columns in COLUMNS are read. The "Email address" column is never read, and the
 * Timestamp is never output (it only becomes an anonymous id). There is NO public listing at all —
 * every action needs the SYNC_TOKEN.
 *
 * Which rows are published (owner decision, 2026-12-09): every response with a session name. The
 * student organiser and expert names are published as typed (owner decision 2026-12-09). To take a
 * session off the website, delete the row or clear its name.
 *
 * Version 2 from the start: the fixed tab + column contract every site Sheet script uses since
 * 2026-12-09 (the sync refuses an older script).
 *
 * What it does
 *  - doGet (Web App, "Execute as: Me", "Who has access: Anyone" — the token is the lock):
 *      ?action=export      token-gated FRESH read: publishable rows + photo list + counts + health
 *      ?action=fetchImage  token-gated: the photo of one session (only ids that are publishable now)
 *      anything else       { success: false }
 *  - onSheetChange (installable "On change" AND "On form submit" triggers): asks GitHub to sync.
 *  - tick (every 5 minutes): sends the final update after a burst of edits, a daily heartbeat,
 *    and token-expiry warnings.
 *  - setup(): installs exactly those three triggers (safe to run again any time).
 *
 * Script Properties (Project Settings → Script Properties):
 *   SYNC_TOKEN       required — same value as the GitHub secret MCC_SESSIONS_SYNC_TOKEN
 *   GITHUB_PAT       required for instant updates — fine-grained token, this repo only,
 *                    permission "Actions: Read and write"
 *   GITHUB_REPO      required for instant updates — e.g. owner/repository
 *   GITHUB_WORKFLOW  optional — default sync-mcc-sessions.yml
 *   GITHUB_REF       optional — default main
 *   ALERT_EMAIL      optional — where problem emails go (default: the script owner)
 *   SHEET_ID         optional — read this Sheet instead of the one the script is attached to
 *   (Everything else in Script Properties is bookkeeping written by this script.)
 *
 * Requires the "Drive API" advanced service (Services → Drive API → Add) for fetchImage.
 */

// ─── Configuration ───────────────────────────────────────────────────────────
var SCRIPT_VERSION = 2;          // the sync refuses to run against an older version
                                 // v2 (2026-12-09): exact tab name + exact column names, all required
var SCHEMA_VERSION = 1;

var DEBOUNCE_MS = 2 * 60 * 1000;  // quiet time after the last edit before the final update
var MAX_WAIT_MS = 10 * 60 * 1000; // during constant edits, send anyway once pending this long
var BLOCK_MS = 60 * 60 * 1000;    // after an auth failure, retry at most hourly
var ALERT_EVERY_MS = 24 * 60 * 60 * 1000;
var HEARTBEAT_UTC_HOUR = 8;       // Pramaan Library 04:00, Publications 05:00, Partners 06:00, Social Changemakers 07:00
var PHOTO_CACHE_KEY = 'mcc_photos_v1';
var PHOTO_CACHE_S = 1800;
// Photos up to this size are sent as the original file; anything else (bigger files, HEIC…)
// goes through Google's own thumbnail renderer.
var ORIGINAL_MAX_BYTES = 8 * 1024 * 1024;
var ORIGINAL_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];

// ─── The Sheet contract: tab name and column names ───────────────────────────
// The tab and the column names below are FIXED (the rule agreed with the TIDE team for every site
// Sheet on 2026-12-09; names read from the owner's export of this Sheet that day). They are matched
// exactly — only upper/lower case and extra spaces are ignored — and EVERY one must exist, so a
// renamed tab or question stops the export with a message naming it (the website keeps its last
// good copy and a GitHub issue is opened) instead of quietly blanking a field on the site.
// Columns may be moved or added freely; columns not listed here are never read ("Email address" is
// deliberately absent).
// The same list: docs/MCC-SESSIONS-SHEET-SCHEMA.md. Change both together.
var TAB_NAME = 'Form responses 1';
var COLUMNS = {
  timestamp:   'Timestamp',   // used ONLY to make an anonymous id; never output
  photo:       '1 Representative photo of the event',
  name:        'MCCxschool FULL name event detail (format it as MCCx Apple Global School 2026)',
  date:        'Day 1 date',
  description: '1 line description for the website- can include a summary of key projects',
  students:    'Number of students that participated',
  organisers:  'Key student organizer names',
  experts:     'Key expert names',
  projects:    'Key project details',
};

function props_() { return PropertiesService.getScriptProperties(); }

// ─── Entry point ─────────────────────────────────────────────────────────────
function doGet(e) {
  var params = (e && e.parameter) || {};
  try {
    if (params.action === 'export') return jsonOutput(handleExport(e));
    if (params.action === 'fetchImage') return jsonOutput(handleFetchImage(e));
    return jsonOutput({ success: false, error: 'Unknown action' });
  } catch (err) {
    return jsonOutput({ success: false, error: String(err && err.message || err) });
  }
}

function jsonOutput(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

function isAuthorizedSyncRequest(e) {
  var expected = props_().getProperty('SYNC_TOKEN');
  var provided = e && e.parameter && e.parameter.token;
  if (!expected || !provided || expected.length !== provided.length) return false;
  var diff = 0; // compare every character so timing doesn't reveal how much matched
  for (var i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ provided.charCodeAt(i);
  return diff === 0;
}

// ─── Sync actions (token-gated) ──────────────────────────────────────────────
/** photo id (= the session id) → Drive file id, for every publishable session with a Drive photo. */
function photoFiles_(resources) {
  var map = {};
  resources.forEach(function (r) {
    var a = extractDriveFileId(r.photoUrl);
    if (a) map[r.id] = a;
  });
  return map;
}

function handleExport(e) {
  if (!isAuthorizedSyncRequest(e)) return { success: false, error: 'Unauthorized' };
  var data = readSheet_();
  var photoMap = photoFiles_(data.resources);
  var photos = [];
  Object.keys(photoMap).forEach(function (photoId) {
    var fileId = photoMap[photoId];
    try {
      photos.push({ id: photoId, fileId: fileId, modifiedTime: DriveApp.getFileById(fileId).getLastUpdated().toISOString() });
    } catch (err) {
      photos.push({ id: photoId, fileId: fileId, error: String(err && err.message || err).slice(0, 200) });
    }
  });
  putPhotoMap_(photoMap);
  var p = props_();
  return {
    success: true,
    schemaVersion: SCHEMA_VERSION,
    scriptVersion: SCRIPT_VERSION,
    resources: data.resources,
    stats: data.stats,
    problems: data.problems,
    photos: photos,
    health: {
      patExpiresAt: p.getProperty('PAT_EXPIRES_AT'),
      lastDispatchStatus: p.getProperty('LAST_DISPATCH_STATUS'),
      pendingSince: p.getProperty('PENDING_SINCE'),
    },
  };
}

function handleFetchImage(e) {
  if (!isAuthorizedSyncRequest(e)) return { success: false, error: 'Unauthorized' };
  var id = e.parameter.id;
  if (!id) return { success: false, error: 'Missing id' };

  // Only photo ids of publishable rows — never a client-supplied Drive fileId — so a leaked token
  // can't pull arbitrary Drive files. The map is cached by export; re-read once if missing.
  var map = getPhotoMap_();
  var fileId = map && map[id];
  if (!fileId) {
    map = photoFiles_(readSheet_().resources);
    putPhotoMap_(map);
    fileId = map[id];
  }
  if (!fileId) return { success: false, error: 'Unknown session id or no photo' };

  try {
    var file = DriveApp.getFileById(fileId);
    var modified = file.getLastUpdated().toISOString();
    if (ORIGINAL_TYPES.indexOf(file.getMimeType()) !== -1 && file.getSize() <= ORIGINAL_MAX_BYTES) {
      var original = file.getBlob();
      return { success: true, id: id, mimeType: original.getContentType(), modifiedTime: modified, base64: Utilities.base64Encode(original.getBytes()) };
    }
    var meta = Drive.Files.get(fileId, { fields: 'thumbnailLink' });
    if (!meta.thumbnailLink) return { success: false, error: 'Drive has no thumbnail for this file' };
    // Google's own renderer turns any image (HEIC, very large JPEG…) into a raster preview.
    var thumbUrl = meta.thumbnailLink.replace(/=s\d+$/, '=s1600');
    var resp = UrlFetchApp.fetch(thumbUrl, { muteHttpExceptions: true });
    if (resp.getResponseCode() !== 200) {
      resp = UrlFetchApp.fetch(thumbUrl, { muteHttpExceptions: true, headers: { Authorization: 'Bearer ' + ScriptApp.getOAuthToken() } });
    }
    if (resp.getResponseCode() !== 200) return { success: false, error: 'Thumbnail render fetch failed: HTTP ' + resp.getResponseCode() };
    var blob = resp.getBlob();
    return { success: true, id: id, mimeType: blob.getContentType(), modifiedTime: modified, base64: Utilities.base64Encode(blob.getBytes()) };
  } catch (err) {
    return { success: false, error: 'Could not read file: ' + (err && err.message) };
  }
}

function getPhotoMap_() {
  var json = CacheService.getScriptCache().get(PHOTO_CACHE_KEY);
  if (!json) return null;
  try { return JSON.parse(json); } catch (err) { return null; }
}

function putPhotoMap_(map) {
  try { CacheService.getScriptCache().put(PHOTO_CACHE_KEY, JSON.stringify(map), PHOTO_CACHE_S); }
  catch (err) { Logger.log('Photo map cache put failed: ' + (err && err.message)); }
}

// Accepts both Drive link styles: …/file/d/<id>/view and …/open?id=<id> (Google Form uploads).
function extractDriveFileId(url) {
  if (!url) return null;
  var s = String(url);
  if (!/drive\.google\.com|docs\.google\.com/i.test(s)) return null;
  var match = s.match(/\/d\/([a-zA-Z0-9_-]{10,})/) || s.match(/[?&]id=([a-zA-Z0-9_-]{10,})/);
  return match ? match[1] : null;
}

// ─── Reading the Sheet ───────────────────────────────────────────────────────
function getSpreadsheet_() {
  var id = props_().getProperty('SHEET_ID');
  if (id) return SpreadsheetApp.openById(id);
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  if (!ss) throw new Error('No Sheet: set the Script Property SHEET_ID to the MCC Sessions Sheet id.');
  return ss;
}

// ─── Tab + column contract helpers (identical in every site Sheet script; a test compares them) ──
function normHeader_(h) { return String(h === null || h === undefined ? '' : h).replace(/\s+/g, ' ').trim().toLowerCase(); }

/** The rows of the tab named exactly `name` (case and spaces as typed). Throws, listing the tabs, if absent. */
function readTab_(ss, name) {
  var sheet = ss.getSheetByName(name);
  if (!sheet) {
    var tabs = ss.getSheets().map(function (s) { return '"' + s.getName() + '"'; }).join(', ');
    throw new Error('Tab "' + name + '" not found (tabs in this Sheet: ' + tabs + '). The tab must be named exactly "' + name + '" — rename it back.');
  }
  var values = sheet.getDataRange().getValues();
  if (!values.length) throw new Error('Tab "' + name + '" is empty — its first row must be the column names.');
  return values;
}

/**
 * Finds each column of `columns` ({ key: 'Column name' }) in the header row by its exact name
 * (case and extra spaces ignored). Every listed column must exist exactly once, else this throws
 * one message naming all missing / doubled columns. Returns { key: column index }.
 */
function mapColumns_(headerRow, columns, tabName) {
  var at = {};
  headerRow.forEach(function (h, c) { var k = normHeader_(h); if (k) (at[k] = at[k] || []).push(c); });
  var col = {}, missing = [], doubled = [];
  Object.keys(columns).forEach(function (key) {
    var found = at[normHeader_(columns[key])] || [];
    if (!found.length) missing.push('"' + columns[key] + '"');
    else if (found.length > 1) doubled.push('"' + columns[key] + '"');
    else col[key] = found[0];
  });
  var msg = [];
  if (missing.length) msg.push('column(s) not found: ' + missing.join(', '));
  if (doubled.length) msg.push('column(s) appearing more than once: ' + doubled.join(', '));
  if (msg.length) throw new Error('Tab "' + tabName + '": ' + msg.join('; ') + '. Column names must stay exactly as agreed — rename them back (nothing was published).');
  return col;
}

/**
 * Reads the responses tab. Returns { resources, stats, problems }.
 * A row is published when it has a session name.
 * Only the cells of the columns in COLUMNS are looked at.
 */
function readSheet_() {
  var ss = getSpreadsheet_();
  var tz = ss.getSpreadsheetTimeZone();
  var data = readTab_(ss, TAB_NAME);
  var col = mapColumns_(data[0], COLUMNS, TAB_NAME);
  var used = Object.keys(col).map(function (k) { return col[k]; });

  var resources = [];
  var problems = [];
  var stats = { rows: 0, published: 0, noName: 0, noPhoto: 0, noDate: 0, idFromContent: 0 };
  var seen = {};

  for (var i = 1; i < data.length; i++) {
    var row = data[i];
    var cell = function (key) { return str(row[col[key]]); };
    // A line with nothing in the columns we use is not a submission.
    if (!used.some(function (c) { return str(row[c]); })) continue;
    stats.rows++;
    var rowNo = i + 1;

    var name = cell('name');
    if (!name) { stats.noName++; problems.push({ kind: 'missing-name', row: rowNo, message: 'row ' + rowNo + ' has no session name — not published' }); continue; }
    var date = formatDate_(row[col.date], tz);
    if (!date) stats.noDate++;

    var ts = row[col.timestamp];
    var id;
    if (ts) {
      id = 'MCC-' + shortHash_(isDate_(ts) ? ts.toISOString() : String(ts));
    } else {
      // A row typed into the Sheet by hand has no Timestamp: its id comes from what it says instead.
      id = 'MCC-' + shortHash_('row|' + name + '|' + (date || ''));
      stats.idFromContent++;
    }
    if (seen[id]) { problems.push({ kind: 'duplicate-id', row: rowNo, id: id, message: 'rows ' + seen[id] + ' and ' + rowNo + ' have the same ' + (ts ? 'Timestamp' : 'name and date') + ' — the later one was skipped' }); continue; }
    seen[id] = rowNo;

    var photoUrl = firstUrl_(cell('photo'));
    if (!photoUrl) stats.noPhoto++;
    resources.push({
      id: id,
      name: name,
      date: date,
      description: cell('description'),
      students: cell('students'),
      organisers: cell('organisers'),
      experts: cell('experts'),
      projects: cell('projects'),
      photoUrl: photoUrl,
    });
  }
  stats.published = resources.length;
  return { resources: resources, stats: stats, problems: problems };
}

/** A Date cell → "yyyy-MM-dd" in the Sheet's time zone; a typed "dd/mm/yyyy" also works. */
function formatDate_(val, tz) {
  if (isDate_(val) && !isNaN(val.getTime())) return Utilities.formatDate(val, tz, 'yyyy-MM-dd');
  var s = str(val);
  if (!s) return null;
  var m = s.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})$/);
  if (m) return m[3] + '-' + ('0' + m[2]).slice(-2) + '-' + ('0' + m[1]).slice(-2);
  return s; // unreadable: the sync reports it and shows the row without a date
}

function isDate_(v) { return Object.prototype.toString.call(v) === '[object Date]'; }

function shortHash_(text) {
  var bytes = Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, text);
  var hex = '';
  for (var i = 0; i < 5; i++) { var b = (bytes[i] + 256) % 256; hex += (b < 16 ? '0' : '') + b.toString(16); }
  return hex;
}

// A cell can hold several links; the first web link is used. A link typed without "https://"
// ("www.…") gets it added. Text without any link gives null.
function firstUrl_(text) {
  if (!text) return null;
  var s = String(text);
  var m = s.match(/https?:\/\/[^\s,]+/i);
  if (m) return m[0];
  m = s.match(/(?:^|\s)(www\.[^\s,]+)/i);
  return m ? 'https://' + m[1] : null;
}

function str(val) {
  if (val === null || val === undefined || val === '') return null;
  var s = String(val).trim();
  return s === '' ? null : s;
}

// ─── Telling GitHub to sync: leading + trailing debounce ─────────────────────
// Same design as the Pramaan Library script (docs/PRAMAAN-HARDENING-PLAN.md §6.2): every edit either
// triggers an update right away or is marked PENDING; the 5-minute tick sends one final update
// once edits stop for 2 minutes (or after 10 minutes of constant editing). No edit is dropped.

function onSheetChange(e) {
  var p = props_();
  var now = Date.now();
  p.setProperty('LAST_EDIT_AT', String(now));

  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) { setIfAbsent_(p, 'PENDING_SINCE', now); return; }
  var fire = false;
  try {
    var last = num_(p.getProperty('LAST_DISPATCH_AT'));
    var blockedUntil = num_(p.getProperty('BLOCKED_UNTIL'));
    if (!p.getProperty('PENDING_SINCE') && now - last >= DEBOUNCE_MS && now >= blockedUntil) {
      p.setProperty('LAST_DISPATCH_AT', String(now));
      fire = true;
    } else {
      setIfAbsent_(p, 'PENDING_SINCE', now);
    }
  } finally { lock.releaseLock(); }
  if (fire) dispatch_(String(now), 'edit');
}

function tick() {
  var p = props_();
  var now = Date.now();
  var lock = LockService.getScriptLock();
  if (!lock.tryLock(5000)) return;
  var snap = null, reason = null;
  try {
    var pending = num_(p.getProperty('PENDING_SINCE'));
    var lastEdit = num_(p.getProperty('LAST_EDIT_AT'));
    var blockedUntil = num_(p.getProperty('BLOCKED_UNTIL'));
    var today = new Date(now).toISOString().slice(0, 10);
    if (pending && now >= blockedUntil && (now - lastEdit >= DEBOUNCE_MS || now - pending >= MAX_WAIT_MS)) {
      reason = 'pending edits';
    } else if (new Date(now).getUTCHours() === HEARTBEAT_UTC_HOUR && p.getProperty('LAST_HEARTBEAT_DAY') !== today && now >= blockedUntil) {
      p.setProperty('LAST_HEARTBEAT_DAY', today);
      reason = 'daily heartbeat';
    }
    if (reason) {
      snap = p.getProperty('LAST_EDIT_AT') || '';
      p.setProperty('LAST_DISPATCH_AT', String(now));
    }
  } finally { lock.releaseLock(); }
  if (reason) dispatch_(snap, reason);
  checkPatExpiry_();
}

/** Calls GitHub's "run workflow" endpoint. Never throws. Returns the HTTP code (0 on exception). Any 2xx is success. */
function dispatch_(snap, reason) {
  var p = props_();
  var token = p.getProperty('GITHUB_PAT');
  var repo = p.getProperty('GITHUB_REPO');
  var workflow = p.getProperty('GITHUB_WORKFLOW') || 'sync-mcc-sessions.yml';
  var ref = p.getProperty('GITHUB_REF') || 'main';
  if (!token || !repo) {
    p.setProperty('LAST_DISPATCH_STATUS', 'not configured (GITHUB_PAT / GITHUB_REPO missing) @ ' + new Date().toISOString());
    setIfAbsent_(p, 'PENDING_SINCE', Date.now());
    return 0;
  }
  var code = 0;
  try {
    var resp = UrlFetchApp.fetch('https://api.github.com/repos/' + repo + '/actions/workflows/' + encodeURIComponent(workflow) + '/dispatches', {
      method: 'post',
      contentType: 'application/json',
      headers: { Authorization: 'Bearer ' + token, Accept: 'application/vnd.github+json', 'X-GitHub-Api-Version': '2022-11-28' },
      payload: JSON.stringify({ ref: ref }),
      muteHttpExceptions: true,
    });
    code = resp.getResponseCode();
    recordPatExpiry_(resp.getHeaders());
    if (code >= 200 && code < 300) {
      var lock = LockService.getScriptLock();
      if (lock.tryLock(5000)) {
        try { if ((p.getProperty('LAST_EDIT_AT') || '') === (snap || '')) p.deleteProperty('PENDING_SINCE'); }
        finally { lock.releaseLock(); }
      }
      p.setProperty('LAST_DISPATCH_STATUS', 'OK (' + reason + ') @ ' + new Date().toISOString());
    } else {
      setIfAbsent_(p, 'PENDING_SINCE', Date.now());
      p.setProperty('LAST_DISPATCH_STATUS', 'HTTP ' + code + ' (' + reason + ') @ ' + new Date().toISOString());
      if (code === 401 || code === 403 || code === 404) {
        p.setProperty('BLOCKED_UNTIL', String(Date.now() + BLOCK_MS));
        alert_('GitHub refused the update (HTTP ' + code + ')',
          'The MCC Sessions Sheet could not ask GitHub to update the website. Most likely the GitHub token (GITHUB_PAT) expired, was deleted, or lacks the "Actions: Read and write" permission, or GITHUB_REPO / GITHUB_WORKFLOW is wrong.\n\n' +
          'The website still updates every 6 hours on its own, so nothing is lost — edits will just be slower until this is fixed.\n\n' +
          'Fix: docs/MAINTENANCE-GITHUB-PAT-REFRESH.md in the website repository.\n\nGitHub said: ' + resp.getContentText().slice(0, 300));
      }
    }
  } catch (err) {
    setIfAbsent_(p, 'PENDING_SINCE', Date.now());
    p.setProperty('LAST_DISPATCH_STATUS', 'error: ' + String(err && err.message).slice(0, 200) + ' @ ' + new Date().toISOString());
  }
  return code;
}

// Not documented on GitHub's REST pages (checked 2026-11-15): when the header is absent nothing
// is recorded and the owner's calendar entry is the safeguard.
function recordPatExpiry_(headers) {
  if (!headers) return;
  var raw = null;
  Object.keys(headers).forEach(function (k) { if (k.toLowerCase() === 'github-authentication-token-expiration') raw = headers[k]; });
  if (!raw) return;
  var iso = new Date(String(raw).replace(' UTC', 'Z').replace(' ', 'T')).toISOString();
  var p = props_();
  if (p.getProperty('PAT_EXPIRES_AT') !== iso) {
    p.setProperty('PAT_EXPIRES_AT', iso);
    p.deleteProperty('PAT_WARNED_BUCKET');
  }
}

function checkPatExpiry_() {
  var p = props_();
  var exp = p.getProperty('PAT_EXPIRES_AT');
  if (!exp) return;
  var days = Math.floor((Date.parse(exp) - Date.now()) / 86400000);
  var bucket = days <= 1 ? '1' : days <= 7 ? '7' : days <= 30 ? '30' : null;
  if (!bucket || p.getProperty('PAT_WARNED_BUCKET') === bucket) return;
  p.setProperty('PAT_WARNED_BUCKET', bucket);
  sendMail_('GitHub token expires in ' + Math.max(days, 0) + ' day(s)',
    'The GitHub token (GITHUB_PAT) that lets the MCC Sessions Sheet update the website expires on ' + exp + '.\n\n' +
    'Renew it before then: docs/MAINTENANCE-GITHUB-PAT-REFRESH.md in the website repository (about 10 minutes).');
}

function alert_(subject, body) {
  var p = props_();
  if (Date.now() - num_(p.getProperty('LAST_ALERT_AT')) < ALERT_EVERY_MS) return; // max one per day
  p.setProperty('LAST_ALERT_AT', String(Date.now()));
  sendMail_(subject, body);
}

function sendMail_(subject, body) {
  var to = props_().getProperty('ALERT_EMAIL') || Session.getEffectiveUser().getEmail();
  try { MailApp.sendEmail(to, '[MCC Sessions website] ' + subject, body); }
  catch (err) { Logger.log('Could not send alert email: ' + (err && err.message)); }
}

function setIfAbsent_(p, key, value) { if (!p.getProperty(key)) p.setProperty(key, String(value)); }
function num_(v) { var n = parseInt(v || '0', 10); return isNaN(n) ? 0 : n; }

// ─── One-click helpers for the owner (Run ▶ in the editor) ───────────────────

/** Installs exactly the triggers this script needs and removes old ones. Safe to re-run. */
function setup() {
  var old = ['onSheetChange', 'tick'];
  ScriptApp.getProjectTriggers().forEach(function (t) {
    if (old.indexOf(t.getHandlerFunction()) !== -1) ScriptApp.deleteTrigger(t);
  });
  var ss = getSpreadsheet_();
  ScriptApp.newTrigger('onSheetChange').forSpreadsheet(ss).onChange().create();
  // A Google Form submission is not an "edit", so it gets its own trigger.
  ScriptApp.newTrigger('onSheetChange').forSpreadsheet(ss).onFormSubmit().create();
  ScriptApp.newTrigger('tick').timeBased().everyMinutes(5).create();
  showStatus();
}

/**
 * Creates a long random SYNC_TOKEN, saves it as the Script Property, and shows it ONCE in the log
 * so it can be pasted into the GitHub secret MCC_SESSIONS_SYNC_TOKEN. Running it again makes a
 * NEW token (the GitHub secret must then be updated too).
 */
function makeSyncToken() {
  var token = (Utilities.getUuid() + Utilities.getUuid()).replace(/-/g, '');
  props_().setProperty('SYNC_TOKEN', token);
  Logger.log('SYNC_TOKEN saved. Copy this value into the GitHub secret MCC_SESSIONS_SYNC_TOKEN, then clear this log:\n' + token);
}

/** Sends one update request to GitHub right now and logs the result (for diagnosis). */
function testDispatch() {
  var code = dispatch_(props_().getProperty('LAST_EDIT_AT') || '', 'manual test');
  Logger.log(code >= 200 && code < 300
    ? 'SUCCESS (HTTP ' + code + '): GitHub accepted. Open the repository → Actions — "Sync MCC Sessions" should start within a minute.'
    : 'FAILED (HTTP ' + code + '). Status: ' + props_().getProperty('LAST_DISPATCH_STATUS'));
}

/** Logs the configuration (never secret values), the triggers, and what export would publish (counts only). */
function showStatus() {
  var p = props_();
  var has = function (k) { return p.getProperty(k) ? 'set' : 'MISSING'; };
  var counts;
  try {
    var s = readSheet_().stats;
    counts = s.rows + ' filled rows → ' + s.published + ' would be published (' + s.noPhoto + ' of them without a photo, ' + s.noDate + ' without a date); ' + s.noName + ' without a session name; ' + s.idFromContent + ' typed in without a Timestamp (id made from name + date)';
  } catch (err) {
    counts = 'ERROR reading the Sheet: ' + (err && err.message);
  }
  Logger.log([
    'MCC Sessions Apps Script v' + SCRIPT_VERSION,
    'SYNC_TOKEN: ' + has('SYNC_TOKEN') + '   GITHUB_PAT: ' + has('GITHUB_PAT') + '   GITHUB_REPO: ' + (p.getProperty('GITHUB_REPO') || 'MISSING'),
    'GITHUB_WORKFLOW: ' + (p.getProperty('GITHUB_WORKFLOW') || 'sync-mcc-sessions.yml (default)') + '   ALERT_EMAIL: ' + has('ALERT_EMAIL'),
    'Sheet: ' + getSpreadsheet_().getName() + '   tab: "' + TAB_NAME + '"',
    'Rows: ' + counts,
    'Token expires: ' + (p.getProperty('PAT_EXPIRES_AT') || 'unknown until the first successful update'),
    'Last update request: ' + (p.getProperty('LAST_DISPATCH_STATUS') || 'none yet'),
    'Pending edits since: ' + (p.getProperty('PENDING_SINCE') ? new Date(num_(p.getProperty('PENDING_SINCE'))).toISOString() : 'none'),
    'Triggers: ' + ScriptApp.getProjectTriggers().map(function (t) { return t.getHandlerFunction() + ' (' + t.getEventType() + ')'; }).join(', '),
  ].join('\n'));
}
