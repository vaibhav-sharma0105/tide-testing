# What's Next — Open Items

> Last verified against the code: 2026-10-27; the Publications item (2) re-checked 2026-11-21; the Pramaan items (3, 4, 6 under "Content and data issues") and the Resolved list re-checked 2026-11-19; item 1 closed by audit P1 (2026-11-24). Nothing is listed from memory. The "Archive" section further down is a finished 2026-04-12 audit, kept for history only.
>
> **The 2026-11 audit (branch `audit/2026-11-site-hardening`) keeps its own list of open items and owner decisions:** `docs/audits/2026-11-site-audit.md` ("Owner decisions needed" and "Deferred / out of scope"). Read it alongside this file.

## Open items

### Decisions waiting on the site owner

0. **Partners auto-sync — do this as soon as the owner has edit access to the Sheet** (requested 2026-11-21).
   Since 2026-11-23 the Partners page and the homepage "In good company" block show a **static preview**
   (113 partners from the Sheet's public export, manifest `fileId: "preview"`; owner decision). All sync
   code is already on `main`; only the owner setup is missing. Steps, one at a time, the owner entering every
   credential: `docs/PARTNERS-SETUP-GUIDE.md` Steps 1–9 — Apps Script + Drive service → `SYNC_TOKEN` and the
   other Script Properties (GitHub token `partners-sheet`) → web app → GitHub secrets `PARTNERS_API_URL`,
   `PARTNERS_SYNC_TOKEN` (+ check `ALERT_ASSIGNEE`) → `setup` triggers → **first sync once with
   `allow_large_change`** (Actions → Sync Partners → Run workflow; the preview's ids differ from the script's,
   so a normal first run refuses) → edit test. Then update CLAUDE.md, AGENTS.md and
   `docs/STAKEHOLDER-REVIEW-2026-11-28.md` §7.5: sync live, preview gone, "never commit locally made partners
   data" applies again without exception. Until then the sync workflow skips quietly (no alerts).
0. **MCC Sessions (Past MCC Sessions on the MCCx page) — built 2026-12-09, not connected.** Code, docs and tests
   are in place with an **empty** snapshot (the section shows the old waiting row). The owner's setup is left:
   `docs/MCC-SESSIONS-SETUP-GUIDE.md` Steps 1–9 (token `mcc-sessions-sheet`, secrets `MCC_SESSIONS_API_URL` /
   `MCC_SESSIONS_SYNC_TOKEN`). Open questions: `docs/STAKEHOLDER-REVIEW-2026-11-28.md` §10.
0. **Social Changemakers (Past SCF) sync — live since 2026-11-23** (setup Steps 1–9 done, edit test passed).
   10 fellows published, no photos yet (the Sheet's photo columns are empty; the "rows need attention" issue
   lists them). Its GitHub token expires about 2027-11-23 (`docs/OPERATIONS-INVENTORY.md`). Open
   Sheet questions (photos empty, publish flag, sharing, ownership): `docs/STAKEHOLDER-REVIEW-2026-11-28.md` §8.
0. **Unused image (2026-11-23):** `public/assets/images/home/why-tide.jpg` is no longer used (the homepage mission photo is now `projects-mcc/mccx-2025-au.jpg`). Delete it only with the owner's OK.
1. ~~Images left unused by the removed pages~~ — **done 2026-10-25:** the 97 unused files (about 21 MB) were deleted with the owner's approval; recover with `git checkout a4126d1 -- <path>`. The unused legacy downloader `scripts/download-images.mjs` was deleted on 2026-10-26 (recover with `git checkout a4126d1 -- scripts/download-images.mjs`).
2. **`intro.ctaHref` in `content/pages/get-involved-volunteer.yaml`** is the placeholder `https://docs.google.com/forms`, not a real application form. Owner said keep as is for now. The page is reachable from the About menu.
3. **Unused images:** none left from the 2026-10-27 pass, apart from the six `thrive-happiness/` images (see the THRIvE item under "Content and data issues"). `home/testimonial-quote.png` (the removed Home testimonial) was deleted; recover with `git checkout HEAD~ -- public/assets/images/home/testimonial-quote.png` if needed.
4. **Placeholder photos (owner to replace):** the five guiding-principle thumbnails in `about-why-tide.yaml`, the three closing-card photos in `about-past-programs.yaml` (`cta.links[].image`), and the Home "Approach" card photos are stand-ins picked from the existing library.
5. **Unconfirmed figure:** the Home "Journey" Phase 2 total (`37,199`) was derived so the phases sum to 52,500; confirm with the stakeholder.

### Content and data issues

1. ~~**Bare-filename images are not validated.**~~ — **Done 2026-11-24 (audit P1):** `npm run content:validate` now checks every YAML value that is a local file path, whatever its key, and warns on a missing file or a bare file name with no folder. A missing file is still only a warning (the page shows the grey placeholder).
2. ~~`about-publications.yaml` (renamed `tide-publications.yaml` on 2026-11-21) empty research list and links~~ — **superseded 2026-11-20:** that content was removed; `/tide/publications` and the new `/thrive/publications` now list rows from the "TIDE THRIvE Publications (Responses)" Sheet. **Done 2026-11-20:** the owner's setup is complete; the first sync (`f524770`) published 16 TIDE + 49 THRIvE rows. Open Sheet questions are parked for 2026-11-28: `docs/STAKEHOLDER-REVIEW-2026-11-28.md`. (`meta.subtitle` in `thrive-publications.yaml` now has text; whether the owner approved that wording is not recorded.)
3. **Resource Centre Sheet rows (owner to fix in the Sheet):** the open `sheet-needs-attention` issue (#6) lists them (checked with `gh issue view 6` on 2026-11-19: duplicate ids W52 and W62). Details: `docs/PRAMAAN-HARDENING-PLAN.md` §12. (The older Pramaan Sheet items noted here on 2026-11-02 — the `Gmes` typo and the flashcard concept line — went away with that Sheet's retirement on 2026-11-19.)
4. **Contribute form link:** done 2026-11-19 — the link is now `formUrl` in `content/pages/abl-contribute.yaml` (no GitHub secret or re-run needed); steps in `docs/MAINTENANCE-CONTRIBUTE-FORM-LINK.md`.
5. **THRIvE page (`/thrive`), waiting on the stakeholder's team (Sangeeta):** better-than-site photos if she has them (the team photos now come from the older tideinternational.org/thrive-research-centre page, including Dr. Seema Nath's, which was missing; Dr. Rohini Sen, Paran Amitava and Thilanka Wijesinghe only exist there at 400-550 px wide); highest educational qualifications for each Research Associate (only Dr. Mansi Nanda's is listed); and representative photos for the four research areas. The four research-area photos in `thrive.yaml` (`researchAreas.items[].photo`) are existing site photos used as placeholders, and the Higher education one (`research-mcc.png`) is the weakest match. The feedback said "3 sub sections" but listed four, so all four are on the page. The Conferences & Publications section was removed as asked; its six images in `public/assets/images/thrive-happiness/` are now unused.
6. **Pramaan placeholders:** the ten gallery photos and their alt text (`abl-home.yaml` `gallery.items`) and the drawn promo-video poster are placeholders; the poster's "25,000+ learners in 120+ schools" repeats the About figures, so keep the two in step.

### Resolved

- 2026-10-26: the dead `gradient` prop was removed from the 10 pages that passed it; `deploy.yml` now runs lint, `content:validate` and the unit tests before building; the sync workflow starts the deploy itself (today that is `sync-pramaan-library.yml`).
- 2026-11-19: the old live-read Resource Centre (its Sheet reader, sync workflow, pages and photos) was retired; the Pramaan Library is now the Resource Centre. Archived in the local git tag `archive/pramaan-live-read`; details in `docs/PRAMAAN-HARDENING-PLAN.md` §13. Grades now live in `LIBRARY_GRADES` (`src/utils/libraryFilters.js`).
- The 16 stranded routes: removed outright, no redirects (`src/test/routing/removedRoutes.test.jsx`); pages, YAML, generated JSON and `TodoPlaceholder` are gone.
- Unused code and assets (`Badge.jsx`, `WhatsAppIcon`, `src/App.css`, `src/assets/*`, 91 images, `getDriveDownloadUrl`, `public/icons.svg`, `public/favicon.svg`): deleted with the owner's approval on 2026-10-25.
- Devanagari/Gujarati fonts: owner decided to keep them.
- Contact email and lives-impacted figure: `tidefoundation@gmail.com` and `52,500+` everywhere, from `content/shared/site.yaml`, enforced by `npm run content:validate`.
- Multilingual framework: removed (archived in the local git tag `archive/multilingual-framework`).

---

# Archive: Hardcoded UI Audit (2026-04-12) — RESOLVED

> ## STATUS (2026-10-25): RESOLVED / SUPERSEDED — kept for history only
> Every item below was re-checked against the current code and is **done**; nothing here is still pending. The file and line references in the body are obsolete (the files have changed, and several of the pages named, such as the Saral Kadam, Publications and project pages, no longer exist), so do not use them to locate code. The `t()` wording in the original proposals no longer applies: the i18n layer has since been removed and pages read the generated JSON directly.
>
> | # | Item | Current state (verified) |
> |---|------|--------------------------|
> | 1 | SEO tags never applied | Done. A `SeoHead` component (react-helmet-async) is used by 27 page files; `ComingSoon` and `NotFound` use `Helmet` directly with `noindex`. The "19 pages" count is outdated. |
> | 2 | "Click any image…" hint x6 | Done. One shared string, `clickToZoom` in `content/shared/common.yaml`, read as `common.clickToZoom`. |
> | 3 | Header donate labels | Done. `donateLabel` / `donateMobileLabel` in `content/shared/navigation.yaml`. |
> | 4 | Footer brand text and taglines | Done. `brandName`, `brandSuffix`, `tagline`, `donateLabel`, `rights`, `madeWithLove` come from `footer.json`. |
> | 5 | Contact labels and email subject | Done. Labels from `data.labels.*`; the subject came from the contact form, which has since been removed (the Contact page now shows an embedded map instead). |
> | 6 | Publications type labels | Done. `data.typeLabels` in `resources-publications.yaml`, read in `Publications.jsx`. |
> | 7 | THRIvE "Research" badge | Done at the time; the card badge was later removed when the page's research cards became the four Research Areas sections (`researchAreas` in `thrive.yaml`). |
> | 8 | "Hover over a photo" hints | Done. `common.hoverForBio` and `common.hoverForRole` in `common.yaml`. |
> | 9 | "Step N" prefix | Done. `common.step` in `common.yaml`. |
> | 10 | Saral Kadam booklet mailto | Done. `data.booklets.bookletRequestHref` in `resources-saral-kadam.yaml`. |
>
> **How this is guarded now:** `eslint.config.js` sets `react/jsx-no-literals` to `error` for `src/pages/**` and `src/components/**`, so bare visible text in JSX fails `npm run lint`. The rule ignores props (`ignoreProps: true`), but since 2026-11-24 a second rule (`no-restricted-syntax`, `CMS_TEXT_SELECTORS`) catches words in text props such as `aria-label`/`alt`/`title` and template-literal text in JSX. `npm run lint` is also run by CI (`.github/workflows/deploy.yml`), so a violation stops the deploy. The `cms-integrity` skill (`.claude/skills/cms-integrity/SKILL.md`) is the other safeguard.

> UI elements currently not covered by YAML/JSON, found during content audit on 2026-04-12.
> Ordered by priority.

---

## 🔴 Critical

### 1. SEO Meta Tags Never Applied
Every YAML file has `seoTitle` and `seoDescription` fields but no page renders a `<Helmet>` tag. The data exists — it just never reaches `<head>`.

**Fix:** Add `react-helmet-async` `<Helmet>` to each page component using `data.meta.seoTitle` and `data.meta.seoDescription`. The `HelmetProvider` is likely already in `main.jsx`.

**Affects:** All 19 pages.

---

### 2. "Click any image to view full screen." — Repeated Across 6 Pages
Identical hint text hardcoded in 6 separate JSX files. One wording change requires editing all 6.

**Files:**
- `src/pages/projects/BetterED.jsx`
- `src/pages/THRIvE.jsx`
- `src/pages/get-involved/Volunteer.jsx`
- `src/pages/resources/SaralKadam.jsx`
- `src/pages/projects/OtherProjects.jsx` (appears twice — Disha + MOI galleries)

**Fix:** Move to a shared constant or add a `hint` field in each relevant YAML section (e.g. `gallery.hint`). Or define once in a `src/constants/ui.js` file.

---

## 🟠 High

### 3. Header — Donate CTA Labels and Link Hardcoded
```jsx
// Desktop button
Donate

// Mobile button
Donate to TIDE

// Link target
/get-involved/donate
```
**File:** `src/components/layout/Header.jsx:182, 272`

**Fix:** Add to `content/shared/navigation.yaml`:
```yaml
donateCta:
  labelDesktop: "Donate"
  labelMobile: "Donate to TIDE"
  to: /get-involved/donate
```

---

### 4. Footer — Brand Text and Taglines Hardcoded
```jsx
"TIDE"                                          // logo wordmark
"Foundation"                                    // logo sub-wordmark
"Support our work"                              // donate CTA label
"© {year} TIDE Foundation. All rights reserved."
"Made with ❤️ for education in India"
```
**File:** `src/components/layout/Footer.jsx:41-42, 86, 112, 115`

**Fix:** Add to `content/shared/footer.yaml`:
```yaml
logoName: "TIDE"
logoSub: "Foundation"
donateCta: "Support our work"
copyright: "TIDE Foundation. All rights reserved."
madeWith: "Made with love for education in India"
```

---

### 5. Contact Page — Field Labels Hardcoded
The contact info *values* come from YAML correctly, but all surrounding UI labels are hardcoded:
```jsx
"Get in touch"        ← section h2
"Address"
"Phone"
"Email"
"Office Hours"
"Follow Us"
"Message from TIDE Website"   ← email subject line (also a support/ops concern)
```
**File:** `src/pages/Contact.jsx:24, 31, 40, 51, 60, 68, 97`

**Fix:** Add a `labels:` block to `content/pages/contact.yaml`:
```yaml
labels:
  heading: "Get in touch"
  address: "Address"
  phone: "Phone"
  email: "Email"
  officeHours: "Office Hours"
  followUs: "Follow Us"
  emailSubject: "Message from TIDE Website"
```

---

## 🟡 Medium

### 6. Publications — Type Labels and Link Text Hardcoded
```jsx
const typeLabel = { book: 'Book', article: 'Article', video: 'Video', talk: 'Talk', materials: 'Materials' }

{p.internal ? 'View resource' : 'Read more'}
```
**File:** `src/pages/resources/Publications.jsx`

**Fix:** Add to `content/pages/resources-publications.yaml`:
```yaml
typeLabels:
  book: "Book"
  article: "Article"
  video: "Video"
  talk: "Talk"
  materials: "Materials"
linkLabels:
  internal: "View resource"
  external: "Read more"
```

---

### 7. THRIvE — "Research" Badge on Project Cards Hardcoded
```jsx
Research   // badge shown on every research project card
```
**File:** `src/pages/THRIvE.jsx:145`

**Fix:** Add `badgeLabel` field to each item in `researchProjects.items` in `content/pages/thrive.yaml`, or add a single `researchProjects.cardBadge: "Research"` field.

---

### 8. "Hover over a photo…" Hints Hardcoded
Two variants, both hardcoded:
```jsx
// OurTeam.jsx
"Hover over a photo to read about each person."

// THRIvE.jsx
"Hover over a photo to see the role."
```
**Files:** `src/pages/about/OurTeam.jsx:91`, `src/pages/THRIvE.jsx:103`

**Fix:** Add a `hoverHint` field to the relevant YAML sections (e.g. `coreTeam.hoverHint`, `researchTeam.hoverHint`).

---

### 9. OrganizeMCCx — "Step" Prefix Hardcoded
```jsx
Step {i + 1}
```
**File:** `src/pages/get-involved/OrganizeMCCx.jsx:60`

Matters for future i18n — "Step" would need to be translated.

**Fix:** Add `steps.stepPrefix: "Step"` to `content/pages/get-involved-mccx.yaml`.

---

### 10. SaralKadam — Booklet Email Href Hardcoded on 14 Cards
The "Request Materials" button correctly uses `data.about.ctaHref`, but the 14 individual booklet cards still have the email hardcoded:
```jsx
href="mailto:info@tideinternational.org?subject=Saral Kadam Booklet Request"
```
**File:** `src/pages/resources/SaralKadam.jsx`

**Fix:** Add `booklets.bookletRequestHref` to `content/pages/resources-saral-kadam.yaml` and use it in the map.

---

## Quick Reference

| # | Item | File(s) | Priority |
|---|------|---------|----------|
| 1 | SEO `<Helmet>` tags never rendered | All 19 pages | 🔴 Critical |
| 2 | "Click any image…" hint (×6) | BetterED, THRIvE, Volunteer, SaralKadam, OtherProjects | 🔴 Critical |
| 3 | Header donate CTA label + link | Header.jsx | 🟠 High |
| 4 | Footer brand text + taglines | Footer.jsx | 🟠 High |
| 5 | Contact field labels | Contact.jsx | 🟠 High |
| 6 | Publications type labels + link text | Publications.jsx | 🟡 Medium |
| 7 | THRIvE "Research" badge | THRIvE.jsx | 🟡 Medium |
| 8 | Hover photo hints | OurTeam.jsx, THRIvE.jsx | 🟡 Medium |
| 9 | "Step N" prefix | OrganizeMCCx.jsx | 🟡 Medium |
| 10 | Booklet mailto href (×14) | SaralKadam.jsx | 🟡 Medium |
