# Operations Inventory — everything the website depends on

> **The single list** of every account, file, script, trigger, workflow, secret and expiry date
> behind the live site. Walk it row by row at a handover and once a year. **No secret values
> here** (this repository is public) — only names and where they live.
>
> When something changes, update the row and its **Last verified** date. Related: what to do when
> something breaks → `docs/OPERATIONS-RUNBOOK.md`; free-tier limits → `docs/PLATFORM-LIMITS.md`;
> moving everything to a new owner → `docs/MIGRATION-OVERVIEW.md`.

**Current owner of record:** GitHub `vaibhav-sharma0105` (to be replaced at the stakeholder
handover). Last full review: 2026-11-15.

## Google side

| Item | Where / identifier | Owner account | Notes | Last verified |
|---|---|---|---|---|
| Contribute Google Form | link in `content/pages/abl-contribute.yaml` → `formUrl` (not a secret) | ⚠️ not recorded — fill in | Should feed the Resource Centre Sheet below. Change it: `docs/MAINTENANCE-CONTRIBUTE-FORM-LINK.md` | 2026-11-19 (link set in YAML) |
| Drive folder(s) with resource photos | Google Drive (linked from the Sheet's photo column) | ⚠️ not recorded — fill in | Photos must stay readable by the script owner; include in any ownership move (`MIGRATION-GOOGLE-SHEET-APPSCRIPT.md`) | not verified |
| **Resource Centre Sheet** ("Contributing to Pramaan; Educators' Resource Bank (Responses)", the Pramaan Library) | id `1-tjqKTutE7TRyG3ziAeFkarKfsOcLs9pKD_f9kQGcSU` | ⚠️ not recorded — fill in | **Holds personal data (cols L–P).** Only rows with Q, R, S = "Yes" are published; L–P never leave the Sheet. Rules: `docs/PRAMAAN-LIBRARY-SHEET-SCHEMA.md` | 2026-11-16 (header read; 245-row range) |
| Resource Centre Apps Script + Web App | Sheet → Extensions → Apps Script; URL = GitHub secret `PRAMAAN_LIBRARY_API_URL` | same | Source: `apps-script/pramaan-library/Code.gs`. **Installed and deployed as a web app (v1) on 2026-11-16**; `GITHUB_PAT` (its own fine-grained token `pramaan-library-sheet`, created 2026-11-16 with a 1-year expiry per the setup steps — exact date ⚠️ not recorded), `GITHUB_REPO`, `ALERT_EMAIL` and the `setup` triggers ("notify immediately") set by the owner on 2026-11-16; `testDispatch` → HTTP 204. Setup: `docs/PRAMAAN-LIBRARY-SETUP-GUIDE.md`. Properties: `SYNC_TOKEN` (= `PRAMAAN_LIBRARY_SYNC_TOKEN`), `GITHUB_PAT`, `GITHUB_REPO`, `ALERT_EMAIL`. Triggers: On change + On form submit + tick | 2026-11-16 (owner) |
| Publications Google Form | the Form that fills the Publications Sheet (link ⚠️ not recorded — fill in; not used by the website code) | ⚠️ not recorded — fill in | **Every submission goes live** (no approval column, owner decision 2026-11-20): anyone with the link can put a row on `/tide/publications` or `/thrive/publications`. Share the link carefully | not verified |
| **Publications Sheet** ("TIDE THRIvE Publications (Responses)") | id ⚠️ not recorded — fill in | ⚠️ not recorded — fill in | **Holds personal data (column "Email address").** Never read by the script. Rows answered TIDE/THRIvE with a title are published; deleting the row (or clearing TIDE/THRIvE) takes one down. Rules: `docs/PUBLICATIONS-SHEET-SCHEMA.md` | 2026-11-20 (header read, range A1:P66, per the schema doc) |
| Drive files with publication thumbnails | Google Drive (Form uploads linked from the thumbnail columns) | ⚠️ not recorded — fill in | Must stay readable by the script owner | not verified |
| Publications Apps Script + Web App | Publications Sheet → Extensions → Apps Script; URL = GitHub secret `PUBLICATIONS_API_URL` | same as the Sheet | Source: `apps-script/publications/Code.gs` (v1). Installed 2026-11-20 (setup: `docs/PUBLICATIONS-SETUP-GUIDE.md`). Properties: `SYNC_TOKEN` (= `PUBLICATIONS_SYNC_TOKEN`), `GITHUB_PAT` (its own token `publications-sheet`), `GITHUB_REPO`, `ALERT_EMAIL`. Triggers: On change + On form submit + tick; daily heartbeat 05:00 UTC | 2026-11-21: Sync Publications runs from `workflow_dispatch` succeed (`gh run list`) |
| Partners Google Form | the Form that fills the Partners Sheet (link ⚠️ not recorded — fill in; not used by the website code) | ⚠️ not recorded — fill in | **Every submission goes live** once the sync is set up (no approval column, owner decision 2026-11-21): anyone with the link can put a partner on `/about/our-partners` | not verified |
| **Partners Sheet** ("TIDE/THRIvE Partners (Responses)") | id deliberately not written here: the Sheet is link-viewable (2026-11-21), so its id in this public repository would open it to anyone — record it once the Sheet is Restricted | TIDE Foundation Google account (Drive metadata, 2026-11-21) | No personal-data column found (header read 2026-11-21). The internal columns "Column 2" and "Notes for Jwalin- to remove?" are never read. Shared as **"Anyone with the link can view"** (2026-11-21) — question parked for 2026-11-28. Rules: `docs/PARTNERS-SHEET-SCHEMA.md` | 2026-11-21 (header + columns A–F read, 113 rows) |
| Partners Apps Script + Web App | Partners Sheet → Extensions → Apps Script; URL = GitHub secret `PARTNERS_API_URL` | same as the Sheet | Source: `apps-script/partners/Code.gs` (v1). **Not installed yet** (2026-11-21; waits for the owner's edit access; setup: `docs/PARTNERS-SETUP-GUIDE.md`). Properties: `SYNC_TOKEN` (= `PARTNERS_SYNC_TOKEN`), `GITHUB_PAT` (its own token `partners-sheet`), `GITHUB_REPO`, `ALERT_EMAIL`. Triggers: On change + On form submit + tick; daily heartbeat 06:00 UTC | — |
| Google account activity | — | owner | Google may delete a personal account after **2 years without sign-in**; sign in at least yearly | — |

## GitHub side

| Item | Where / identifier | Notes | Last verified |
|---|---|---|---|
| Repository | `vaibhav-sharma0105/tide-testing` — **must stay public** (free GitHub Pages requires it) | Owner: `vaibhav-sharma0105` | 2026-11-15 |
| GitHub Pages | Settings → Pages; source **GitHub Actions**; live at https://vaibhav-sharma0105.github.io/tide-testing/ | Environment `github-pages` | 2026-11-15 |
| Workflow `deploy.yml` | `.github/workflows/deploy.yml` | Builds (with the prerender), checks the built site (`check:dist`, built-site browser tests) and deploys on every push to `main` and every sync; opens an `automation-alert` issue "Website deploy failed" on failure | 2026-12-14 (runs on GitHub; run 49164932782 succeeded — `gh run list`) |
| Workflow `e2e-nightly.yml` | `.github/workflows/e2e-nightly.yml` | Sundays 02:41 UTC (weekly since 2026-12-14) + manual: full browser tests in Chromium, Firefox and WebKit; no secrets, never deploys; issue "Weekly end-to-end tests failed" on failure | 2026-12-14 (ran nightly until 2026-12-14, weekly since; succeeded every night 2026-12-09 → 12-13, failed 11-29 → 12-08 — `gh run list`) |
| Workflow `sync-pramaan-library.yml` | `.github/workflows/sync-pramaan-library.yml` — **keep this file name** (the Apps Script calls it by name) | Every 12 h at :47 + when the library Sheet changes; own concurrency group `pramaan-library-sync`. Skipped quietly only while its secrets are missing **and** the committed snapshot has no rows — once rows are committed, missing secrets fail loudly (alert issue every run), so add the secrets before pushing. First green run 2026-11-16 (`43867768722`); after the owner's Sheet update, **243 resources published** (run `43874559074`, 2026-11-16) | 2026-11-16 |
| Secrets `PRAMAAN_LIBRARY_API_URL`, `PRAMAAN_LIBRARY_SYNC_TOKEN` | Settings → Secrets and variables → Actions | Set 2026-11-16 (`gh secret list`, names only) | 2026-11-16 |
| Workflow `sync-publications.yml` | `.github/workflows/sync-publications.yml` — **keep this file name** (the Publications Apps Script calls it by name) | Every 12 h at :27 + when the Publications Sheet changes; own concurrency group `publications-sync`. Skipped quietly while its secrets are missing **and** the committed snapshot (`src/data/sheets/publications.json`) has no rows; the snapshot has had rows since 2026-11-20 (`f524770`), so a missing secret now fails loudly | 2026-11-21 (runs green, `gh run list`) |
| Secrets `PUBLICATIONS_API_URL`, `PUBLICATIONS_SYNC_TOKEN` | Settings → Secrets and variables → Actions | Set 2026-11-19 | 2026-11-21 (`gh secret list`) |
| **Social Changemakers Sheet** ("Social Changemakers' Fellowship Completion Form (Responses)") | id deliberately not written here (the Sheet is link-editable, 2026-11-23) | a personal Google account (Drive metadata, 2026-11-23) — TIDE staff are editors | Personal columns `Email address` and `Email Id` are never read. Shared as **"Anyone with the link can edit"** (2026-11-23) — raised with the owner. Rules: `docs/SOCIAL-CHANGEMAKERS-SHEET-SCHEMA.md` | 2026-11-23 (header + counts only, 10 rows) |
| Social Changemakers Apps Script + Web App | that Sheet → Extensions → Apps Script; URL = GitHub secret `SOCIAL_CHANGEMAKERS_API_URL` | the account that installs it | Source: `apps-script/social-changemakers/Code.gs` (v1). **Installed 2026-11-23** by the owner (setup guide Steps 1–9; first sync commit `beb5ed0`). GitHub token `social-changemakers-sheet` expiry: about 2027-11-23 (made 2026-11-23 for 1 year, the owner said — exact date on GitHub → Settings → Developer settings → Fine-grained tokens). Properties: `SYNC_TOKEN` (= `SOCIAL_CHANGEMAKERS_SYNC_TOKEN`), `GITHUB_PAT` (its own token `social-changemakers-sheet`), `GITHUB_REPO`, `ALERT_EMAIL`. Triggers: On change + On form submit + tick; daily heartbeat 07:00 UTC | — |
| Workflow `sync-social-changemakers.yml` | `.github/workflows/sync-social-changemakers.yml` — **keep this file name** | Every 12 h at :17 + when the Sheet changes; own concurrency group `social-changemakers-sync`. Skipped quietly while its secrets are missing and the committed snapshot has no rows | — |
| Secrets `SOCIAL_CHANGEMAKERS_API_URL`, `SOCIAL_CHANGEMAKERS_SYNC_TOKEN` | Settings → Secrets and variables → Actions | Set 2026-11-23 (`gh secret list`, names only) | 2026-12-14 |
| **MCC Sessions Sheet** ("MCC and MCCx Overview for Website (Responses)") | id not written here | a TIDE team member; access governed by TIDE (the owner, 2026-12-09) | Personal column `Email address` is never read; **student organiser and expert names are published** (owner decision 2026-12-09). Rules: `docs/MCC-SESSIONS-SHEET-SCHEMA.md` | 2026-12-09 (owner's .xlsx export: header + public columns only, 5 rows) |
| MCC Sessions Apps Script + Web App | that Sheet → Extensions → Apps Script; URL = GitHub secret `MCC_SESSIONS_API_URL` | the account that installs it | Source: `apps-script/mcc-sessions/Code.gs` (v2). **Installed 2026-12-10** by the owner (setup guide Steps 1–9; `setup`: 5 rows → 5 published; first sync commit `c223a3e`: 5 sessions + 5 photos, 0 row problems; edit test passed, commit `f54dfb3`). GitHub token `mcc-sessions-sheet` expires **2027-12-09** (the owner, 2026-12-10). Properties: `SYNC_TOKEN` (= `MCC_SESSIONS_SYNC_TOKEN`), `GITHUB_PAT` (its own token `mcc-sessions-sheet`), `GITHUB_REPO`, `ALERT_EMAIL`. Triggers: On change + On form submit + tick; daily heartbeat 08:00 UTC | — |
| Workflow `sync-mcc-sessions.yml` | `.github/workflows/sync-mcc-sessions.yml` — **keep this file name** | Every 12 h at :37 + when the Sheet changes; own concurrency group `mcc-sessions-sync`. Skipped quietly while its secrets are missing and the committed snapshot has no rows | — |
| Secrets `MCC_SESSIONS_API_URL`, `MCC_SESSIONS_SYNC_TOKEN` | Settings → Secrets and variables → Actions | Set 2026-12-10 (`gh secret list`, names only) | 2026-12-10 |
| Workflow `sync-partners.yml` | `.github/workflows/sync-partners.yml` — **keep this file name** (the Partners Apps Script calls it by name) | Every 12 h at :07 + when the Partners Sheet changes; own concurrency group `partners-sync`. Skipped quietly while its secrets are missing **and** the committed snapshot (`src/data/sheets/partners.json`) has no rows — the case until the owner's setup | — |
| Secrets `PARTNERS_API_URL`, `PARTNERS_SYNC_TOKEN` | Settings → Secrets and variables → Actions | Set 2026-11-28 (`gh secret list`, names only) | 2026-12-14 |
| Variable `ALERT_ASSIGNEE` | Settings → Secrets and variables → Actions → **Variables** | GitHub username alert issues are assigned to (emails them). Currently `vaibhav-sharma0105` | 2026-11-15 |
| GitHub token (fine-grained PAT) used by the Resource Centre Apps Script (`pramaan-library-sheet`) | Owner's GitHub → Settings → Developer settings → Fine-grained tokens | Only this repository; **Actions: Read and write**; nothing else. **Renew by 2027-11-11** (set up 2026-11-16 + 360 days — owner rule 2026-12-14: 5 days before one year; exact date on the token's GitHub page) — put it in a calendar (created 2026-11-16 with a 1-year expiry per the setup steps). The script also emails before expiry *if* GitHub reports the date — not documented, so don't rely on it. Renew: `docs/MAINTENANCE-GITHUB-PAT-REFRESH.md` | not verified |
| GitHub token (fine-grained PAT) used by the Publications Apps Script (`publications-sheet`) | Owner's GitHub → Settings → Developer settings → Fine-grained tokens | Same rules: only this repository, **Actions: Read and write**. Created for the 2026-11-20 setup; the owner said (2026-11-21) it has Actions read/write and a calendar reminder one year out. **Renew by 2027-11-15** (set up 2026-11-20 + 360 days — owner rule 2026-12-14: 5 days before one year; exact date on the token's GitHub page) — put it in a calendar | owner, 2026-11-21 |
| GitHub token (fine-grained PAT) for the Partners Apps Script (`partners-sheet`) | Owner's GitHub → Settings → Developer settings → Fine-grained tokens | Same rules: only this repository, **Actions: Read and write**. **Exists and works:** the Partners Sheet has started the sync at its 06:00 UTC daily check every day since 2026-11-29 (`gh run list`). **Renew by 2027-11-23** (set up 2026-11-28 + 360 days — owner rule 2026-12-14: 5 days before one year; exact date on the token's GitHub page) — put it in a calendar | 2026-12-14 |
| GitHub token (fine-grained PAT) for the Social Changemakers Apps Script (`social-changemakers-sheet`) | Owner's GitHub → Settings → Developer settings → Fine-grained tokens | Same rules: only this repository, **Actions: Read and write**. **Exists and works:** the Sheet has started the sync at its 07:00 UTC daily check every day since 2026-11-24 (`gh run list`). **Renew by 2027-11-18** (set up 2026-11-23 + 360 days — owner rule 2026-12-14: 5 days before one year; exact date on the token's GitHub page) — put it in a calendar | 2026-12-14 |
| GitHub token (fine-grained PAT) for the MCC Sessions Apps Script (`mcc-sessions-sheet`) | Owner's GitHub → Settings → Developer settings → Fine-grained tokens | Only this repository; **Actions: Read and write**; nothing else. **Expires 2027-12-09** (the owner, 2026-12-10); **Renew by 2027-12-05** (set up 2026-12-10 + 360 days — owner rule 2026-12-14: 5 days before one year; exact date on the token's GitHub page) — put it in a calendar | 2026-12-10 |
| Who receives schedule-failure emails | GitHub sends them to the last person who edited the `cron:` line | After a handover the new owner changes the schedule once in each sync workflow (e.g. minute `47` → `53` in `sync-pramaan-library.yml`, `27` → `33` in `sync-publications.yml`, `7` → `13` in `sync-partners.yml`; any minute not used by the other sync) | — |
| Labels `automation-alert`, `sheet-needs-attention` | Issues → Labels | Created by the workflows | 2026-11-15 |

## Bot-owned files (never edit by hand)

| Path | Written by |
|---|---|
| `src/data/sheets/pramaan-library.json`, `src/data/pramaan-library-photos.json`, `public/assets/images/pramaan-library/*` | the Resource Centre sync (`scripts/sync-pramaan-library.js`) |
| `src/data/sheets/publications.json`, `src/data/publications-photos.json`, `public/assets/images/publications/*` | the Publications sync (`scripts/sync-publications.js`) |
| `src/data/sheets/partners.json`, `src/data/partners-photos.json`, `public/assets/images/partners/*` | the Partners sync (`scripts/sync-partners.js`) |
| `src/data/sheets/mcc-sessions.json`, `src/data/mcc-sessions-photos.json`, `public/assets/images/mcc-sessions/*` | the MCC Sessions sync (`scripts/sync-mcc-sessions.js`) |
| `src/data/*.json` (others) | `scripts/yaml-to-json.js` from `content/` |

## Dates to put in a calendar

| When | What | Action |
|---|---|---|
| PAT renewal, one date per token (set-up day + 360 days): `pramaan-library-sheet` **2027-11-11**, `publications-sheet` **2027-11-15**, `social-changemakers-sheet` **2027-11-18**, `partners-sheet` **2027-11-23**, `mcc-sessions-sheet` **2027-12-05** | GitHub token stops working | Renew 2 weeks before (`MAINTENANCE-GITHUB-PAT-REFRESH.md`) |
| Yearly | Health review | `docs/OPERATIONS-RUNBOOK.md` → yearly checklist |
| 2028-04 | Node.js 24 end of life | Bump `node-version` in all seven workflows (`deploy.yml`, `e2e-nightly.yml`, `sync-pramaan-library.yml`, `sync-publications.yml`, `sync-partners.yml`, `sync-social-changemakers.yml`, `sync-mcc-sessions.yml`) |
| ~2029 | `ubuntu-24.04` runner retirement (GitHub announces dates) | Bump `runs-on` in all seven workflows |

## Retired — no longer used by the website (since 2026-11-19)

The former Resource Centre was replaced by the Pramaan Library (`docs/PRAMAAN-HARDENING-PLAN.md` §13). Its
code is deleted from the repository (kept in the local git tag `archive/pramaan-live-read`). By owner
decision these were **left as they are** — nothing in the repository reads them; remove them whenever
convenient:

| Item | Where | Note |
|---|---|---|
| Old Pramaan Google Sheet (4 tabs, 161 resources on 2026-11-15) | Google Drive, id `1Cdx2iVkzA_-mv9b0vKXmo1eTRdz3K7HmtBSKDrM8CgQ` (from the old spec) | Keep as an archive; all 161 ids also exist in the Resource Centre Sheet |
| Its Apps Script project, triggers and Web App deployment | Sheet → Extensions → Apps Script | The web app's public listing (no token) stays reachable by anyone with its URL until the deployment is archived (Deploy → Manage deployments → Archive). Removing its triggers stops any requests to GitHub |
| Its GitHub token (fine-grained PAT) | Owner's GitHub → Developer settings | Can be deleted once the script's triggers are removed |
| GitHub secrets `VITE_ABL_API_URL`, `ABL_SYNC_TOKEN` (`VITE_ABL_CONTRIBUTE_FORM_URL` is already gone, `gh secret list` 2026-11-21) | Settings → Secrets and variables → Actions | **Deleted by the owner 2026-12-14** (`gh secret list` now shows only the 10 Sheet secrets). Dependabot security alerts turned on the same day (0 open) |
