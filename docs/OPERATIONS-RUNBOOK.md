# Operations Runbook — what to do when something needs attention

> For the site owner, no coding needed. Find your symptom, follow the steps. Everything the site
> depends on is listed in `docs/OPERATIONS-INVENTORY.md`.
>
> The Pramaan **Resource Centre** (`/pramaan/resource-centre`) and the counts on `/pramaan` come from one
> Sheet: "Contributing to Pramaan; Educators' Resource Bank (Responses)". Its GitHub workflow is
> **Sync Pramaan Library**. (The older Pramaan Sheet and its **Sync ABL Thumbnails** workflow were retired on
> 2026-11-19 — see `docs/PRAMAAN-HARDENING-PLAN.md` §13.)
>
> The **Publications** pages (`/tide/publications` for TIDE, `/thrive/publications` for THRIvE) come from a
> second, separate Sheet: "TIDE THRIvE Publications (Responses)". Its GitHub workflow is **Sync Publications**.
> Live since 2026-11-20 (setup: `docs/PUBLICATIONS-SETUP-GUIDE.md`). The steps below work the same for it: use
> its workflow, its issue titles and its Sheet's Apps Script.

## How you'll find out something is wrong

| Signal | Means |
|---|---|
| GitHub email: issue **"Pramaan Library sync failed — the page is not updating"** (label **`automation-alert`**) assigned to you | The sync is **broken**. The site keeps showing the last good version. The issue closes itself after the next successful run. |
| GitHub email: issue **"Website deploy failed"** (label `automation-alert`) | The website build or its checks failed (since 2026-11-24 the deploy also checks the built site's links and runs the browser tests on it); the site keeps the last good version — also when a Sheet sync started that deploy, so fresh Sheet data waits until it is fixed. |
| GitHub email: issue **"Weekly end-to-end tests failed"** (`automation-alert`) | The weekly test run (Sundays) in three browsers (Chrome, Firefox, Safari engine) found a problem. Nothing was deployed or changed; the live site is as it was. Pass it to the developer; it closes itself after the next good night. |
| GitHub email: issue **"Social Changemakers sync failed — the Past SCF page is not updating"** (`automation-alert`) / **"Social Changemakers Sheet: some rows need attention"** (`sheet-needs-attention`) | Same meanings as for the other Sheets, for the Past Social Changemakers profiles. Setup and troubleshooting: `docs/SOCIAL-CHANGEMAKERS-SETUP-GUIDE.md`. |
| GitHub email: issue **"MCC Sessions sync failed — the Past MCC Sessions are not updating"** (`automation-alert`) / **"MCC Sessions Sheet: some rows need attention"** (`sheet-needs-attention`) | Same meanings as for the other Sheets, for the Past MCC Sessions on the MCCx page. Setup and troubleshooting: `docs/MCC-SESSIONS-SETUP-GUIDE.md`. |
| GitHub email: issue **"Pramaan Library Sheet: some rows need attention"** (label **`sheet-needs-attention`**) | The site updated, but some **Sheet rows** have problems (missing name, duplicate ID, bad link, unreadable photo). The issue lists them and closes itself when they're fixed. |
| GitHub email: issue **"Publications sync failed — the publications pages are not updating"** (`automation-alert`) | The Publications sync is broken; both publications pages keep the last good version. Closes itself after the next good run. |
| GitHub email: issue **"Publications Sheet: some rows need attention"** (`sheet-needs-attention`) | The publications pages updated, but some rows have problems (no title, no TIDE/THRIvE answer, bad link, unreadable date or thumbnail, the same title twice on one page — that one is still published). |
| GitHub email: issue **"Partners sync failed — the partners page is not updating"** (`automation-alert`) | The Partners sync is broken; `/about/our-partners` keeps the last good version. Closes itself after the next good run. |
| GitHub email: issue **"Partners Sheet: some rows need attention"** (`sheet-needs-attention`) | The partners page updated, but some rows have problems (no type or name, a misspelled priority, no or unreadable logo, bad website link, a name that is a web address, the same name twice in one section — published anyway). |
| Email **"[Pramaan Library website] …"**, **"[Publications website] …"**, **"[Partners website] …"**, **"[Social Changemakers website] …"** or **"[MCC Sessions website] …"** from Google | That Sheet couldn't reach GitHub, or its GitHub token expires soon. |
| Email from Google "Apps Script failure" | A script trigger crashed (set to "notify immediately" during setup). |
| The Resource Centre's "Last updated …" date is old | No content change has been published since then — fine if nobody edited the Sheet. |

## Symptom → action

| Symptom | What to do |
|---|---|
| Issue says **"Not published — the update looked unsafe"** | Open the Sheet and look at what the issue lists (e.g. many rows gone, consent answers changed). **If it was a mistake:** undo it in the Sheet (File → Version history) — the next run publishes normally. **If it was intended** (e.g. you really removed 40 resources): GitHub → **Actions → Sync Pramaan Library → Run workflow** → tick **allow_large_change** → **Run workflow**. |
| Email **"GitHub refused the update"** or **"token expires in N days"**, or the expiry date in your calendar is near | Renew the token: `docs/MAINTENANCE-GITHUB-PAT-REFRESH.md` (~10 min). The site still updates every 12 hours meanwhile (the Apps Script's own email says "every 6 hours": the schedule became 12 h on 2026-12-14 and the scripts were left as deployed, owner decision D3). |
| Issue **"Website deploy failed"** | Open the linked run, click the red step. If it says lint / tests / content check / "Check the built site" / "End-to-end tests (built site)" failed, a recent code, content or Sheet change broke the site — revert that change or ask the developer (a failed browser test leaves a report under the run's **Artifacts**, kept 5 days). If it was a GitHub outage, **Actions → Deploy to GitHub Pages → Run workflow**. |
| Edited the Sheet, nothing changed after 30 minutes | 1) GitHub → Actions: did **Sync Pramaan Library** run? If **no**: in the Sheet's Apps Script run **`showStatus`**, then **`testDispatch`** (it must say HTTP 204; meanings in `docs/PRAMAAN-LIBRARY-SETUP-GUIDE.md` Step 8). If **yes and green**: check **Deploy to GitHub Pages** ran after it and is green; then hard-refresh the page (Ctrl+F5). 2) A row is published only when its three consent answers are "Yes". |
| A photo doesn't show / shows an old photo | The `sheet-needs-attention` issue names the row if Drive couldn't be read. Check the photo link in the Sheet opens for the owner account. Changed photos can take a few minutes to appear (browser cache — hard-refresh with Ctrl+F5). |
| Run summary says **"N photo(s) still to download — the next run continues"** | Normal after many new photos: each run downloads at most 100 (about 20 minutes). Wait for the next run, or start one: Actions → **Sync Pramaan Library** → Run workflow. |
| A video shows "Sorry, the file you have requested does not exist" or "You need access" | The Drive video isn't shared publicly. Open it as its owner → **Share → General access → Anyone with the link (Viewer)**. No sync needed. |
| Contribute button opens the wrong form, or says "Form link coming soon" | Change `formUrl`: `docs/MAINTENANCE-CONTRIBUTE-FORM-LINK.md`. |
| An unwanted publication appeared (every Form answer goes live) | In the Publications Sheet delete the row, or clear its TIDE / THRIvE answer — it disappears at the next update (there is no "Hide from website" column since 2026-12-09). |
| A publication is missing or on the wrong page | Its "TIDE / THRIvE" answer decides the page; it needs a title for that choice. The "Publications Sheet: some rows need attention" issue gives the reason. More: `docs/PUBLICATIONS-SETUP-GUIDE.md` → Troubleshooting. |
| An unwanted partner appeared, or one is in the wrong place | In the Partners Sheet: fix its "Type of partner" (section) or "Priority" (order); to take a partner off the site, delete its row (there is no "Hide from website" column since 2026-12-09). Order: Extremely high → High → Medium → Low, then A→Z. More: `docs/PARTNERS-SETUP-GUIDE.md` → Troubleshooting. |
| Banner in GitHub Actions: "This scheduled workflow is disabled" | Click **Enable workflow**, then **Run workflow**. (GitHub disables schedules after 60 days without activity; the workflow's keep-alive step and the Apps Script heartbeat normally prevent this.) |
| Want to republish now | Actions → **Sync Pramaan Library**, **Sync Publications**, **Sync Partners**, **Sync Social Changemakers** or **Sync MCC Sessions** (data/photos) or **Deploy to GitHub Pages** (site code) → **Run workflow**. **Never use "Re-run" on an old run** — use Run workflow. |
| More library problems | Full table: `docs/PRAMAAN-LIBRARY-SETUP-GUIDE.md` → "How you hear about problems" and "Troubleshooting". |
| Something looks badly wrong after a change and you need the old version back | Ask the developer to `git revert` the change; every published version is in the repository history. |

## Health checklists

**Monthly (5 minutes)**
- [ ] No open issues labelled `automation-alert` on GitHub.
- [ ] GitHub → Actions → **Sync Pramaan Library**, **Sync Publications**, **Sync Partners**, **Sync Social Changemakers** and **Sync MCC Sessions** show green runs in the last day.
- [ ] The Resource Centre's "Last updated" date matches the last time the Sheet was edited.

**Yearly (30 minutes)**
- [ ] Renew each GitHub token **before** its expiry date (`pramaan-library-sheet`, `publications-sheet`, `partners-sheet`, `social-changemakers-sheet`, `mcc-sessions-sheet`; dates in `OPERATIONS-INVENTORY.md`; `MAINTENANCE-GITHUB-PAT-REFRESH.md`).
- [ ] Sign in to the Google account(s) that own the Sheets (Google may delete accounts unused for 2 years).
- [ ] Walk `docs/OPERATIONS-INVENTORY.md`; update anything that changed and the "Last verified" dates.
- [ ] Re-check `docs/PLATFORM-LIMITS.md` against the official pages (limits can change).
- [ ] Check the "Dates to put in a calendar" table in the inventory (Node.js / runner retirements).
- [ ] Repository size (the sync's run summary prints it): act if over 700 MB.

**At a handover (owner changes)**
- [ ] Follow `docs/MIGRATION-OVERVIEW.md` (Google side first, then GitHub).
- [ ] Update GitHub variable `ALERT_ASSIGNEE` and Script Property `ALERT_EMAIL` to the new owner.
- [ ] New owner creates their **own** GitHub tokens (one per Sheet) and puts each in `GITHUB_PAT` in that Sheet's script (Resource Centre, Publications, Partners, Social Changemakers, MCC Sessions).
- [ ] New owner changes the `cron:` schedule once in `.github/workflows/sync-pramaan-library.yml` (e.g. the minute `47` → `53`) in `.github/workflows/sync-publications.yml` (e.g. `27` → `33`) in `.github/workflows/sync-partners.yml` (e.g. `7` → `13`), in `.github/workflows/sync-social-changemakers.yml` (e.g. `17` → `23`) and in `.github/workflows/sync-mcc-sessions.yml` (e.g. `37` → `43`) — so GitHub's schedule emails go to them (GitHub notifies whoever last changed the cron syntax; a comment edit may not count).
- [ ] Walk `docs/OPERATIONS-INVENTORY.md` together and fill every ⚠️ row.
