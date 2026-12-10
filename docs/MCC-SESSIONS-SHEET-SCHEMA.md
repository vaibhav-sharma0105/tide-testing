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

## Filling in the Form — checklist for the TIDE team

The listing reads two things out of plain text, so they only look right when the text follows the format.
Rules: `src/utils/mccSessions.js` (`sessionFormat`, `sessionHost`, `parseProjects`, `sessionThemes`).

**1. The session name (D) → the MCC / MCCx badge and the card title**

Write: **`MCCx <school's full name> <year>`** or **`MCC <organisation's full name> <year>`**.

| Typed | Badge | Card title |
|---|---|---|
| `MCCx Apple Global School 2026` | MCCx | Apple Global School |
| `MCC Navjeevan Press Trust 2024` | MCC | Navjeevan Press Trust |
| `mccx: Apple Global School (2026)` | MCCx | Apple Global School (case, a `:` or `-` after the prefix and brackets round the year are fine) |
| `Model City Council at Apple Global School 2026` | none | Model City Council at Apple Global School — reported as "name-format" |
| `MCC x Apple Global School 2026` | MCC | x Apple Global School — **wrong**: no space inside "MCCx" |

- The **first word** decides the badge: exactly `MCCx` → MCCx, exactly `MCC` → MCC. Anything else: no badge.
- The **year at the end** is removed from the title (the date line already shows it). Don't add anything
  after the year.
- The full name, as typed, still appears under the title in the session's window.

**2. Key project details (J) → the numbered proposals and the theme pills on the card**

Write each council's idea as a numbered point, **numbered 1, 2, 3 … in order**, each starting with a short
theme, then a **dash with a space on both sides**, then the idea:

```
1. Waste management – Compost the leftover food from the canteen.
2. Green city – Clean the ponds with barley straw.
3. Animal welfare – A network of volunteers to feed stray animals.
```

| Rule | Why |
|---|---|
| Number with `1.` or `1)` followed by a space; count up from 1 without gaps | A number out of order (or inside a sentence, like "2.5 tonnes") is treated as text, not a new point |
| Theme, then ` – ` or ` - ` (spaces on both sides), then the idea | Only the text before the first spaced dash becomes the theme. `Waste-management` (no spaces) or `Waste management: …` (colon) gives no theme — the point is shown without a pill |
| Keep the theme short (at most 60 characters, ideally 1–3 words) | A longer "theme" is treated as part of the idea, so no pill |
| Use the same words for the same theme across sessions (e.g. always "Green city", not "Greener city" in one row and "Green cities" in another) | Each different spelling becomes a different pill; the same theme is shown only once per session (case ignored) |
| Text before `1.` (e.g. "Ideas proposed:") is kept as a separate first paragraph | Leave it out unless it adds something |

- The **card shows the first 3 themes** and "+n" for the rest; the session's window lists every point.
- Points on one line or on separate lines both work.
- Without numbers, the whole text is one paragraph and there are no pills.
- Leave the cell empty, or write "To be updated", if the details aren't ready. It is shown as typed.

**3. The other columns**

- **Day 1 date (E):** a real date. It sets the order (newest first) and the Year filter.
- **Number of students (G):** a whole number only (`52`, not `about 50` or `50+`).
- **Names (H, I):** one line, separated by commas, exactly as they should appear publicly.
- **Description (F):** one or two sentences; it is cut to 3 lines on the card.

The sync lists every row that breaks a rule in the GitHub issue "MCC Sessions Sheet: some rows need
attention", so a mistake is always visible. It still publishes the row.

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
