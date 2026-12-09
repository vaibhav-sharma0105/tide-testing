# Pramaan Library — what the Sheet must look like

The Sheet **"Contributing to Pramaan; Educators' Resource Bank (Responses)"** feeds the Pramaan
Resource Centre, `/pramaan/resource-centre` (its former address `/pramaan-library` redirects there). This page lists every rule the website applies to it. The rules are
written in code in `apps-script/pramaan-library/Code.gs`, `scripts/lib/library-snapshot.js`
and `scripts/validate-content.js`. If you change a rule there, update this page too.

## Fixed names: the tab and the columns (agreed with the TIDE team, 2026-12-09)

The website reads **one tab, named exactly `Form responses 1`**, and the **columns named exactly
as below**. Only upper/lower case and extra spaces are ignored. **Every column in the table must
exist**, including the optional ones. If the tab or any of these columns is renamed, deleted or
appears twice, the update **stops**: the website keeps its last good copy, and a GitHub issue
names exactly which tab or column is wrong. Rename it back and the next update works.

What you **can** do safely: move columns, add new columns (they are ignored), and add other tabs
(they are ignored, e.g. "Drive Video Links Form response" and "Next steps required in cleaning").

| Col (2026-11-30) | Column name (exact) | Used for | Shown on the website? |
|---|---|---|---|
| A | `Internal ID if any` | The resource ID (the page link is `/pramaan/resource-centre/<ID>`) | In the link only |
| B | `Subject` | The **Subject** filter | Yes (card and detail page) |
| C | `Name of resource` | Rows without a name are skipped and reported | Yes |
| D | `Short description` | Description | Yes |
| E | `What type of resources would you like to share?` | The **Type of material** filter and the colour of its badge | Yes |
| F | `Concepts captured` | Concept, also searchable | Detail page |
| G | `Language of materials` | Shown as a label. **Not a filter** (stakeholder decision) | Detail page |
| H | `Upload a print ready PDF of the resource (or a photo)` | Photo. A copy is stored on the website, and "Open the file" links to the original | Yes |
| I | `Link to explanation video (if you have a video file then upload to youtube or cloud storage platform and share the link).` | The first link only, if the same link is pasted several times. Drive and YouTube links play on the page; other links open in a new tab | Yes |
| J | `Any additional link/information for Pramaan Team` | Free text; any web links in it become clickable. **Still published** although the question says "for Pramaan Team" (owner decision 2026-11-30) | Detail page |
| K | `Organization / Person that owns the material` | The **Ownership** filter (the list is built from the real values) | Yes |
| L | `Timestamp` | **Private.** Used only to create an ID for rows without one; never published | **Never** |
| M–P | Email address, Name, institution, Position | **Private.** Not in the script's list: never read | **Never** |
| Q | `Do you consent to share the teaching materials you are submitting with educators worldwide through an open-access platform?` | See "Who gets published" below | No |
| R | `Do you confirm that the materials you are submitting are your original work or that you have obtained the necessary permissions to share any third-party content included?` | See below | No |
| S | `Do you confirm that the materials you are submitting are accurate, appropriate for classroom use, and align with ethical educational practices?` | See below | No |
| T–X, Z–AF | `Curricular alignment with NCERT textbook chapters [Grade 1]` … `[Grade 12]` (12 columns) | Grades and chapters (see below) | Yes (grade filter and alignment grid) |
| Y | `Curricular alignment with NCERT textbook chapters [Foundational]` | The **Foundational** grade | Yes |
| AG | `Link to a third party website to purchase materials` | The first web link in the cell becomes a **Buy on {site}** button on the resource's page (new tab, marked as an external website not run by TIDE) and a **Buy online ↗** marker on its card. Anything that isn't a web link is dropped and reported | Yes |

> The list lives in `apps-script/pramaan-library/Code.gs` (`TAB_NAME`, `COLUMNS`, `GRADE_COLUMNS`).
> To change a name on purpose: change it in the Sheet/Form **and** in Code.gs (paste + deploy a
> new version) **and** here, at the same time. Before 2026-12-09 (script v1) columns were matched by
> the start of their text and the tab by its consent column; that let a renamed optional column
> blank a field silently (the photo column on 2026-11-29).

## Who gets published

A row is published **only if Q, R and S all start with "Yes"** (case does not matter). If any of
them is blank or "No", the row stays private. The sync report shows how many rows were not
published for this reason.

## Grades and chapters (every `[Grade N]` / `[Foundational]` column)

| What the cell says | Meaning |
|---|---|
| empty | Not for this grade |
| `Doesn't fit the grade` (also `Does not fit…`, `Don't fit…`, `Not applicable`, `N/A`, `NA`, `-`; any case — `Code.gs` `NOT_THIS_GRADE`) | Not for this grade |
| `No chapter` (also `No chapters`, `No chapter mapped`; any case — `Code.gs` `NO_CHAPTER`) | **For this grade, but no textbook chapter fits.** The grade shows on the card and in the grade filter; on the resource's page its tile shows `–` and opens nothing |
| anything else, e.g. `ch 2, ch 5` | **For this grade.** The text is split at commas into chapters |

## IDs

- **Use the "Internal ID if any" column for every resource you can.** IDs may contain only letters,
  numbers, spaces, `-`, `_`, `(` and `)`. Any other ID is skipped and reported.
- If a row has **no ID**, the script creates one from the hidden timestamp, e.g. `R-3fa91c02be`. It
  stays the same as long as the timestamp is unchanged. Adding an Internal ID later **changes
  the link**.
- If a row has **no ID and no timestamp**, it is skipped and reported. Add an Internal ID.
- If **two rows share an ID**, only the first is published and the second is reported.
- Photo files are named after the ID with spaces and brackets turned into `_`, so **`K 31` and `K_31` would share one photo file**. The second one's photo is left out and reported; change one of the two IDs.

## Safety rules (nothing is published when one trips)

- If the website already shows resources and the Sheet suddenly has **none publishable** (for
  example, the consent column was renamed or cleared), the update is refused.
- If more than **max(10, 20%)** of the published resources would disappear in one update, it is refused.
- If more than **max(10, 20%)** of the photos would be deleted, it is refused.
- If the data is larger than **2 MB**, it is refused.
- Any **email address** found in a published field removes that field and is reported (in a grade column, only that chapter entry is removed). A last check
  before deploying (`npm run content:validate`) stops the deploy if an email address or an
  unexpected field is ever in the published file.

If a large removal is really intended, go to GitHub → **Actions → Sync Pramaan Library → Run
workflow** and tick **allow_large_change**.
