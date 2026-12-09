# MCC Sessions Sheet — what the website reads

The **Past MCC Sessions** section of the MCCx page (`/education-for-harmony/mccx`) shows one card per
Model City Council (MCC / MCCx) session. The sessions come from the Google Sheet
**"MCC and MCCx Overview for Website (Responses)"** (the responses of a Google Form; owned by a TIDE
team member, access governed by TIDE — owner, 2026-12-09), through the Apps Script
`apps-script/mcc-sessions/Code.gs` and the GitHub sync (`scripts/sync-mcc-sessions.js`). The browser
never reads the Sheet.

Setup: `docs/MCC-SESSIONS-SETUP-GUIDE.md`.

## Fixed names: the tab and the columns

The website reads **one tab, named exactly `Form responses 1`**, and the **columns named exactly as
below** (read from the owner's export of the Sheet on 2026-12-09). Only upper/lower case and extra spaces
are ignored. **Every column in the table must exist.** If the tab or any of these columns is renamed,
deleted or appears twice, the update **stops**: the website keeps its last good copy, and a GitHub issue
names exactly which tab or column is wrong. Rename it back and the next update works.

What you **can** do safely: move columns, add new columns (they are ignored), and add other tabs (ignored).

| Col (2026-12-09) | Column name (exact) | Used for |
|---|---|---|
| A | `Timestamp` | only to make an anonymous id — never published |
| C | `1 Representative photo of the event` | the session's photo (a Form upload) |
| D | `MCCxschool FULL name event detail (format it as MCCx Apple Global School 2026)` | the session's name, e.g. "MCCx Apple Global School 2026" — **required** to publish |
| E | `Day 1 date` | the date shown, the order (newest first) and the Year filter |
| F | `1 line description for the website- can include a summary of key projects` | the line on the card and at the top of the session's window |
| G | `Number of students that participated` | "{n} students" on the card and in the section's totals |
| H | `Key student organizer names` | "Student organisers" in the session's window — **published** (owner decision 2026-12-09) |
| I | `Key expert names` | "Experts" in the session's window — **published** (owner decision 2026-12-09) |
| J | `Key project details` | "Student proposals" in the session's window |

> The list lives in `apps-script/mcc-sessions/Code.gs` (`TAB_NAME`, `COLUMNS`). To change a name on
> purpose: change it in the Sheet/Form **and** in Code.gs (paste + deploy a new version) **and** here, at
> the same time.

## Columns that are never read

`Email address` (B) is not in the list, so the script never reads it.

## Which rows are published

Every response with a **session name** (D). There is no approval column (same rule as the Publications,
Partners and Social Changemakers Sheets). To take a session off the website, delete the row or clear its
name. Rows without a name are skipped and reported.

The student organiser and expert names (H, I) are published as typed, as one line each (they are not
split into separate names, so "Dr. A, Ahmedabad University" stays intact). Only put names there that
may appear on a public website.

## How each column is shown

- **Name (D):** the page reads the start of the text: `MCCx …` shows an "MCCx" badge, `MCC …` an
  "MCC" badge; the rest, without a year at the end, is the card's title ("Apple Global School").
  Anything else is shown as typed. Keep the form's format: `MCCx <school full name> <year>`.
- **Day 1 date (E):** a date cell (or a typed `dd/mm/yyyy`). Sessions are listed newest first; a row
  without a readable date goes last and is reported. Its year feeds the Year filter (if the date is
  missing, the year at the end of the name is used).
- **Number of students (G):** a whole number. Text such as "about 50" is not shown and is reported.
- **Key project details (J):** numbered points are shown as a list, one per council:
  `1. Waste management – the idea …  2. Green city – …`. The text before the first dash (– or -) is the
  theme, shown in bold and as a small tag on the card. Text without numbers is shown as one paragraph.
  It is shown exactly as typed, so "To be updated" is shown too (owner decision 2026-12-09).
- **Description, Key student organizer names, Key expert names:** a cell that only says "To be updated",
  "TBD", "NA" or "-" is not shown and is reported until it is filled in.
- Any field that is empty is simply left out.

## Photos

Upload one photo per session through the Form (a Drive file). Photos **pasted into a cell as images** can't
be read by the script — they must be file uploads. The sync downloads each photo, turns it the right way
up, resizes it to at most 1200 px (never enlarged, never cropped) and saves it as WebP on the website. A
session without a photo shows a branded placeholder card.

## Ids

A session's id is `MCC-` + the first 10 hex characters of a SHA-256 of its Timestamp. A row typed into the
Sheet by hand (no Timestamp) gets an id from its name + date instead — so changing the name or date of such
a row changes its id (its photo is fetched again). The id is used in the address of an open session
(`?session=MCC-…`).

## Safety rules (the sync)

- More than max(10, 20%) of the sessions disappearing at once, or more than max(10, 20%) of the photos
  being deleted, publishes **nothing** until someone confirms with `allow_large_change`.
- A photo Drive can't read keeps its previous copy; photos are deleted only when their row or link is gone.
- Only the fields in this document can reach the website; an email address found in any text field is
  removed and reported.
- Problems become one GitHub Issue: "MCC Sessions Sheet: some rows need attention".
