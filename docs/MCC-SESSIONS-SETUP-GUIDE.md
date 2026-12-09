# MCC Sessions (Past MCC Sessions): connecting the Sheet to the website (one-time setup)

**Who is this for?** The person who owns, or can edit, the Sheet "MCC and MCCx Overview for Website
(Responses)" (the answers of the MCC overview Google Form; owned by a TIDE team member). No coding is
needed: you copy, paste and click.
**Time:** about 30 minutes.
**What you get:** the **Past MCC Sessions** section of the MCCx page (`/education-for-harmony/mccx`) fills
itself from the Sheet: the section's figures (sessions, students, first year), search and a Year filter, and
one grid of session cards (newest **Day 1 date** first, 9 per page — page links appear once there are more
than 9). Each card shows the photo, MCC/MCCx badge, host, date, number of students, the one-line description
and the council themes; it opens the session's window with the full description, "What the councils
proposed" and the student organisers and experts. New form answers and edits show up within minutes, and you
get an email or a GitHub issue whenever something goes wrong. Nothing fails silently.

> Keep this guide in one tab and the Sheet in another. Do the steps in order. Each step ends with
> **✅ Check**. Don't move on until the check passes.
> Column rules (what the website reads, who gets published, the order): `docs/MCC-SESSIONS-SHEET-SCHEMA.md`.

> ⚠️ **Every Form answer goes live** (owner decision, 2026-12-09). A row is published as soon as it has a
> **session name** — at the next update, usually within minutes. **The student organiser and expert names
> are published as typed** (owner decision 2026-12-09); only put names there that may appear on a public
> website.
>
> **To take a session off the website:** delete the row (or clear its name). It disappears at the next update.
>
> **Don't rename the tab or the columns.** The tab must stay `Form responses 1` and every column name
> listed in `docs/MCC-SESSIONS-SHEET-SCHEMA.md` ("Fixed names") must stay as it is. A renamed one stops the
> updates until it is renamed back; the website keeps its last good copy meanwhile.
>
> **Photos must be file uploads** (through the Form, or a Drive link in the cell). A photo pasted into a
> cell as an image can't be read.

## How it works (one picture)

```
Sheet (the MCC overview Form's answers)
  └─ its own Apps Script  ── token-gated; reads only the photo, session name, Day 1 date, description,
        │                    number of students, organiser and expert names, project details
        │                    (+ Timestamp → anonymous id); never reads the email column
        │  "something changed" ping (after edits / form answers; plus a daily heartbeat at 08:00 UTC)
        ▼
GitHub Actions "Sync MCC Sessions"  (also runs every 6 hours by itself, at :37)
  └─ checks the data (safety rules) → saves data + photos in the repository → deploys the site
        ▼
Website /education-for-harmony/mccx  (reads the saved copy; no live calls to Google)
```

This is a separate connection from the Resource Centre, Publications, Partners and Social Changemakers Sheets: its own script,
its own GitHub token, its own secrets, its own workflow and its own alert issues.

## Before you start

| You need | Where |
|---|---|
| The Sheet, opened with an account that can **edit** it (the script runs as that account and must be able to open the uploaded photos) | Google Drive |
| The script file | GitHub → this repository → `apps-script/mcc-sessions/Code.gs` |
| A **new** fine-grained GitHub token for this Sheet (name `mcc-sessions-sheet`, repository: this one only, permission **Actions: Read and write**). Anyone who can edit the Sheet can read its Script Properties, so use a token made only for this Sheet | `docs/MAINTENANCE-GITHUB-PAT-REFRESH.md` Step 1 |
| Admin access to the GitHub repository | github.com |
| The MCC Sessions code already on GitHub (`main`), including `.github/workflows/sync-mcc-sessions.yml` | ask the developer — Step 8 can't work before it is there |

### The order matters (go-live order)

From `docs/SHEET-INTEGRATION-PLAYBOOK.md` §7:

1. **GitHub token → Script Properties → `setup` (+ "Notify me immediately" on each trigger) → GitHub
   secrets → confirm `ALERT_ASSIGNEE` → `testDispatch` (expect HTTP 204) → watch the first run → edit test.**
2. **The two GitHub secrets (Step 6) must exist before the data file has any session in it.** Until the
   first real run, the committed data file is **empty** and the workflow skips quietly; after it, a missing
   secret makes every run fail and alert.
3. **Never commit MCC Sessions data made on a developer's computer.** The repository is public and
   git keeps every version. Let the GitHub run publish the real data.

---

## Step 1: Create the script inside the Sheet

1. Open the Sheet → **Extensions → Apps Script**. A new tab opens with an empty `Code.gs`.
2. Rename the project ("Untitled project") to **MCC Sessions sync**.
3. Click inside `Code.gs`, press **Ctrl+A** (Mac: Cmd+A), then **Delete**.
4. On GitHub, open `apps-script/mcc-sessions/Code.gs` and click **Copy raw file**.
5. Paste it into `Code.gs` (**Ctrl+V**) and save it (**Ctrl+S**).

✅ **Check:** the top of the file says `MCC Sessions (Past MCC Sessions on the MCCx page) — Google Apps Script, version 2.`, and saving shows no red error.

## Step 2: Turn on the Drive service (needed for photos)

Left sidebar → **Services** → **+** → **Drive API** → **Add**.

✅ **Check:** "Drive" appears under Services.

## Step 3: Make the secret key (SYNC_TOKEN)

1. Toolbar function dropdown → **`makeSyncToken`** → **Run**.
2. The first time, Google asks for permission: **Review permissions → choose your account →
   Advanced → Go to MCC Sessions sync (unsafe) → Allow**. "Unsafe" only means Google hasn't
   reviewed this private script, which is your own.
3. The **Execution log** shows a long code. **Copy it** into a temporary note; you need it in Step 6.

✅ **Check:** Project Settings (gear) → Script Properties lists `SYNC_TOKEN`.

> Running `makeSyncToken` again makes a **new** code; the GitHub secret `MCC_SESSIONS_SYNC_TOKEN`
> must then be updated too.

## Step 4: Add the other settings

Gear icon → **Script Properties** → **Edit script properties** → add each of these → **Save**:

| Property | Value |
|---|---|
| `GITHUB_PAT` | the GitHub token `mcc-sessions-sheet` (see "Before you start") |
| `GITHUB_REPO` | `vaibhav-sharma0105/tide-testing` (change it after a repository transfer) |
| `ALERT_EMAIL` | the address that should receive problem emails (if left out, they go to the script's account) |

Leave `GITHUB_WORKFLOW` out; the default is `sync-mcc-sessions.yml`. (`GITHUB_REF` and `SHEET_ID`
are also optional — leave them out.)

✅ **Check:** `SYNC_TOKEN`, `GITHUB_PAT`, `GITHUB_REPO` and `ALERT_EMAIL` are all listed.

## Step 5: Publish the script as a web app

1. **Deploy → New deployment** → gear icon next to "Select type" → **Web app**.
2. Description: `MCC Sessions v2`. **Execute as: Me**. **Who has access: Anyone**.
   *Why "Anyone" is safe here:* the script answers **nothing** without the secret key from Step 3, and
   even with the key it only sends the session columns listed in the schema doc — never the email column.
3. **Deploy** → copy the **Web app URL** (it ends in `/exec`) into your note.

✅ **Check:** open the URL in a private browser window. It must show
`{"success":false,"error":"Unknown action"}`, which proves nothing is public.

## Step 6: Give GitHub the two values

GitHub → repository → **Settings → Secrets and variables → Actions → New repository secret**, twice:

| Name | Value |
|---|---|
| `MCC_SESSIONS_API_URL` | the Web app URL from Step 5 |
| `MCC_SESSIONS_SYNC_TOKEN` | the code from Step 3 |

Then **delete the temporary note**, and in Apps Script clear the Execution log.

While you are there, open the **Variables** tab and confirm `ALERT_ASSIGNEE` holds the GitHub username
that should receive problem issues (shared with the other workflows; don't add a second one).

✅ **Check:** both secret names appear in the secrets list, and `ALERT_ASSIGNEE` is set.

## Step 7: Install the automatic triggers

1. Apps Script → function dropdown → **`setup`** → **Run** (allow permissions if asked).
2. The log prints a status block.

✅ **Check:** the log has a line `Rows: N filled rows → M would be published (…)`, and the **Triggers**
(clock icon) page shows exactly **three** rows: `onSheetChange` (On change), `onSheetChange` (On form
submit) and `tick` (every 5 minutes).
Then, for each trigger: pencil → **Failure notification settings → Notify me immediately → Save**.

> **Fewer rows "would be published" than you expected?** The same line says why: rows without a session name.

## Step 8: First update

1. Apps Script → **`testDispatch`** → **Run**. The log should say `SUCCESS (HTTP 204)` (`SUCCESS (HTTP 200)`
   also counts).
2. GitHub → **Actions → Sync MCC Sessions**: a run starts within a minute and turns green. If
   anything changed, **Deploy to GitHub Pages** starts after it.
3. Open the run's summary: it lists how many rows were published and any rows that need fixing (a missing
   or unreadable date, a student number that isn't a whole number, "To be updated" in the description or name columns, a missing photo…).

✅ **Check:** the run is green, and once the deploy finishes,
`https://vaibhav-sharma0105.github.io/tide-testing/education-for-harmony/mccx` shows the sessions under "Past MCC Sessions".

| `testDispatch` says | Meaning and fix |
|---|---|
| `FAILED (HTTP 401)` | Token wrong or expired → `docs/MAINTENANCE-GITHUB-PAT-REFRESH.md` |
| `FAILED (HTTP 403)` | Token lacks **Actions: Read and write** on this repository |
| `FAILED (HTTP 404)` | `GITHUB_REPO` is misspelled, the token can't see the repository, or `sync-mcc-sessions.yml` is not on `main` yet |
| `FAILED (HTTP 0)` + "not configured" | `GITHUB_PAT` or `GITHUB_REPO` is missing (Step 4) |

## Step 9: Real-world test (10 minutes)

Change one session's **1 line description** (add a word). Within about a minute a **Sync MCC Sessions** run
starts by itself. When it and the deploy are green, the card shows the new text. Change it back afterwards.

✅ **Check:** done. Record the setup date, the token's expiry date and the Sheet owner in
`docs/OPERATIONS-INVENTORY.md` (MCC Sessions rows), and put the token's expiry date in your calendar.

---

## How you hear about problems (nothing fails silently)

| What happens | How you find out |
|---|---|
| The sync fails (Google error, bad token, script outdated, required question renamed) | GitHub issue **"MCC Sessions sync failed — the Past MCC Sessions are not updating"** (label `automation-alert`), assigned to `ALERT_ASSIGNEE`. It closes itself after the next good run |
| An update looks unsafe (the section would suddenly be empty, many sessions or photos gone, data over 2 MB) | The same issue, saying **"Not published — the update looked unsafe"**. The page keeps the last good version |
| Some rows have problems (no session name, a missing or unreadable date, a student number that isn't a whole number, a name not starting with MCC/MCCx, "To be updated" in the description or name columns, no photo, an unreadable photo, the same name twice, two rows with the same Timestamp, an email address typed into a field) | GitHub issue **"MCC Sessions Sheet: some rows need attention"** (label `sheet-needs-attention`), listing each row. It closes itself when they're fixed |
| The Sheet can't reach GitHub (token expired or wrong) | Email **"[MCC Sessions website] GitHub refused the update"**, at most one a day. The 6-hourly run still updates the page meanwhile |
| The token expires soon (only if GitHub tells the script the date) | Email **"[MCC Sessions website] GitHub token expires in N day(s)"**. Your calendar entry is the reliable reminder |
| A trigger crashes | Google's "Apps Script failure" email (Step 7) |
| A secret is deleted after the page was published | The sync fails loudly (issue above). It is skipped quietly **only** before the very first publish |
| The deploy fails | GitHub issue **"Website deploy failed"** |

## Troubleshooting

| What you see | Fix |
|---|---|
| Error `Tab "Form responses 1": column(s) not found: "…"` (or `appearing more than once`) | A column was renamed, deleted or duplicated. The message names it: rename it back to exactly that text (the list: `docs/SOCIAL-CHANGEMAKERS-SHEET-SCHEMA.md`, "Fixed names") |
| Error `Tab "Form responses 1" not found (tabs in this Sheet: …)` | The tab was renamed. Rename it back to exactly `Form responses 1` |
| A session is missing from the page | Does the row have a session name? The "needs attention" issue lists the reason |
| A session is in the wrong place | Sessions are newest first by **Day 1 date**; a row without a readable date goes last and is listed in the "needs attention" issue |
| A session is missing from the Year filter | The year comes from the **Day 1 date**, else from the year at the end of the name. Fill in the date |
| The badge or title looks wrong | Keep the Form's format for the name: `MCCx <school full name> <year>` (or `MCC …`). The badge comes from the first word, the title is the rest without the year |
| The councils' ideas show as one paragraph | Number them in **Key project details**: `1. Theme – idea  2. Theme – idea`. The text before the dash becomes the theme |
| A photo is missing (a placeholder is shown) | Is it a file upload (not an image pasted into the cell)? Does the link open for the account that runs the script? The "needs attention" issue names the row |
| An edited Form response downloads its photo again | Normal: editing a response changes its Timestamp, which gives the row a new id |
| Run summary says "allow_large_change" is needed | Check the Sheet. If the removal is intended: Actions → Sync MCC Sessions → Run workflow → tick **allow_large_change** |
| Run summary says "N photo(s) still to download — the next run continues" | Normal after many new photos: each run downloads at most 100 so it always finishes and saves its work. The next run continues |
| Need the current state | Apps Script → **`showStatus`** → Run (never prints secret values) |

## For a developer: run the sync on your own computer

Add to `.env.development` (gitignored, never committed):

```
MCC_SESSIONS_API_URL=<Web app URL>
MCC_SESSIONS_SYNC_TOKEN=<token>
```

Then run `npm run content:sync-mcc-sessions`. It writes `src/data/sheets/mcc-sessions.json`,
`src/data/mcc-sessions-photos.json` and `public/assets/images/mcc-sessions/`, exactly as the
GitHub run does. Don't commit that output by hand — the GitHub run publishes the same data.

## Moving everything to a new owner

Follow `docs/MIGRATION-GOOGLE-SHEET-APPSCRIPT.md` (start at `docs/MIGRATION-OVERVIEW.md`): the old owner
removes their triggers, the Sheet and its Form are transferred (the script moves with the Sheet), then the
new owner repeats **Steps 2–8** here with their own accounts: new token, new deployment URL, both GitHub
secrets updated, and `ALERT_EMAIL`. The Sheet is owned by a TIDE team member and its access is governed by
TIDE (owner, 2026-12-09).
