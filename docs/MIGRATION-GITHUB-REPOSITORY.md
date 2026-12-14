# Migrating the GitHub Repository to a New Owner

**Who is this for?** Both the current owner (developer) and the new owner, doing this together.

**Time required:** ~20 minutes, plus verification.

**Do this after** `docs/MIGRATION-GOOGLE-SHEET-APPSCRIPT.md` is fully working — see `docs/MIGRATION-OVERVIEW.md` for why the order matters.

---

## What survives a GitHub repository transfer (confirmed, not assumed)

Before writing steps a non-technical reader will follow literally, this was checked against GitHub's own documentation rather than guessed:

- ✅ **Secrets survive.** All repository secrets (`PRAMAAN_LIBRARY_API_URL`, `PRAMAAN_LIBRARY_SYNC_TOKEN`, `PUBLICATIONS_API_URL`, `PUBLICATIONS_SYNC_TOKEN`) remain attached to the repo after transfer — you do not need to re-enter them. ([Source](https://docs.github.com/en/repositories/creating-and-managing-repositories/transferring-a-repository))
- ✅ **Workflow files survive.** Everything in `.github/workflows/` moves with the repo's content, untouched.
- ✅ **The original owner is automatically added as a collaborator.** For a transfer between two personal GitHub accounts (not organizations), GitHub automatically adds the previous owner and existing collaborators to the new repository. The developer does not get locked out.
- ⚠️ **GitHub Pages settings: verify, don't assume.** These should carry over with the repo, but confirm in Step 4 rather than assuming.
- ⚠️ **The site's live URL changes.** GitHub Pages URLs include the *owner's* username (`https://OWNER.github.io/REPO/`). Transferring to a new account changes this even if the repository name stays the same. This is expected, not a bug — Step 5 covers what to update because of it.

---

## Before You Start

- [ ] The new owner has their own GitHub account.
- [ ] You (current owner) have admin access to the repository today.
- [ ] `docs/MIGRATION-GOOGLE-SHEET-APPSCRIPT.md` is complete and verified working.

---

## Step 1 — Transfer the Repository

1. Go to the repository on GitHub.
2. **Settings** tab → scroll to the bottom → **Danger Zone**.
3. Click **Transfer ownership**.
4. Type the repository name to confirm, enter the new owner's GitHub username.
5. Click **I understand, transfer this repository**.
6. The new owner will receive an email/notification to **accept** the transfer — they need to do that before it completes.

---

## Step 2 — New Owner: Accept the Transfer

1. Check email (or GitHub notifications) for the transfer invitation.
2. Click **Accept**.
3. The repository now lives at `https://github.com/<new-owner>/<repo-name>`.

---

## Step 3 — Confirm the Original Developer Still Has Access

1. New owner: go to **Settings → Collaborators**.
2. Confirm the original developer's GitHub account is listed (it should be, automatically).
3. If for any reason it's missing, click **Add people** and invite them with **Write** access.

---

## Step 4 — Verify Settings Survived

1. **Settings → Secrets and variables → Actions** — confirm the secrets listed in `docs/OPERATIONS-INVENTORY.md` are still there, and on the **Variables** tab that `ALERT_ASSIGNEE` exists. (The site needs one `*_API_URL` + `*_SYNC_TOKEN` pair per Sheet: `PRAMAAN_LIBRARY_`, `PUBLICATIONS_`, `PARTNERS_`, `SOCIAL_CHANGEMAKERS_` and `MCC_SESSIONS_` — ten secrets; any `VITE_ABL_*` / `ABL_SYNC_TOKEN` secrets are left over from the retired setup and unused — see the inventory's "Retired" table.) Confirm the secrets are still listed (you won't be able to see their values, just confirm they exist with a prior "Updated" date — that's normal and expected, secrets are never shown again after creation).
2. **Settings → Pages** — confirm it's still configured to deploy from GitHub Actions (not "branch"), matching how it was set up before.
3. **Actions** tab — confirm the workflows (`Deploy to GitHub Pages`, `Sync Pramaan Library`) are listed.

---

## Step 5 — Note the New Live URL

The site's URL is now `https://<new-owner>.github.io/<repo-name>/` instead of the old one.

**Checked 2026-10-25: no file in the repository needs editing for this.** An earlier version of this guide told you to edit an `og:image` line in `index.html`; that line no longer exists (`index.html` sets only the title and `og:site_name`, both filled in at build time from `content/shared/site.yaml`; each page sets its own Open Graph tags through the `SeoHead` component). A search of `src/`, `content/`, `index.html`, `public/`, `scripts/` and `vite.config.js` found no `github.io` address. The canonical links, Open Graph URLs, sitemap, `robots.txt`, `llms.txt` (generated at build time from `content/shared/llms.txt` and the `url` in `site.yaml`) and schema.org metadata all point at `https://tideinternational.org`, not at the GitHub Pages address, so they are unaffected by the transfer.

What *does* depend on the repository name is the build's base path: `vite.config.js` sets it to `/tide-testing/` when building on GitHub Actions. If the repository is **renamed** as part of the transfer, update `base` in `vite.config.js` to match, and the `BASE_PATH` in `playwright.site.config.js` (the built-site tests serve `dist/` under it); if only the owner changes, nothing needs to change. (Since 2026-11-24 there is no hand-written `public/404.html`: the build generates `404.html` and every page file itself. The absolute `og:image` addresses in the prerendered pages use `https://<new owner>.github.io` automatically, from GitHub's `GITHUB_REPOSITORY_OWNER`.)

> If a custom domain (like `tideinternational.org`) is ever connected to GitHub Pages via a `CNAME` file, the "URL changes when ownership changes" problem goes away — but serving from a domain root would also require changing the base path (and the test config above) and setting `SITE_ORIGIN` for the prerender. That is out of scope for this migration.

---

## Step 6 — Trigger a Fresh Deploy and Verify

1. **Actions** tab → **Deploy to GitHub Pages** → **Run workflow** (that workflow also runs on every push to `main`).
2. Once green, visit the new live URL and confirm the site loads correctly.

---

## Step 7 — Final Cleanup: Decouple the GitHub PAT

This is the step that fully removes the original developer's account from the ongoing automation (separate from their collaborator access, which is fine to keep).

1. New owner: generate your own fine-grained GitHub PAT, following Step 1 of `docs/MAINTENANCE-GITHUB-PAT-REFRESH.md` (resource owner = yourself, repository access = this one repo only, permission = Actions: Read and write only).
2. In the Apps Script editor (your migrated copy from the other guide) → Project Settings → Script Properties → update `GITHUB_PAT` with your new token.
3. Also double check `GITHUB_REPO` matches the repository's new path (`<new-owner>/<repo-name>`) — update it if the owner portion changed.
4. In the Apps Script editor run **`testDispatch`** → the log must say `SUCCESS`; then make a small test edit in the Sheet and confirm a sync run fires automatically within a couple of minutes, using your own credentials end to end.
5. **Alerts go to you:** Settings → Secrets and variables → Actions → **Variables** → `ALERT_ASSIGNEE` → set it to **your** GitHub username. In Apps Script → Script Properties set `ALERT_EMAIL` to your email. (The new owner must be the repository owner or a collaborator to be assignable.)
6. **Schedule emails go to you:** GitHub sends "scheduled workflow failed/disabled" emails to whoever last changed the `cron:` schedule. Edit `.github/workflows/sync-pramaan-library.yml` and change the minute once (e.g. `'47 */12 * * *'` → `'53 */12 * * *'`), and do the same in `.github/workflows/sync-publications.yml` (e.g. `'27 */12 * * *'` → `'33 */12 * * *'`; keep the two minutes different), commit.
7. Fill in every ⚠️ row of `docs/OPERATIONS-INVENTORY.md` with the new owner's details and today's date.

Once this passes, the migration is fully complete — nothing in the live system depends on the original developer's accounts anymore (their GitHub collaborator access is just for future code changes, not automation).

---

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| Site shows a blank/broken page at the new URL | The base path in `vite.config.js` (`/tide-testing/` on GitHub Actions) no longer matches the repository name | Confirm the repo name wasn't also changed during transfer; if it was, update `base` in `vite.config.js` and redeploy |
| Auto-sync stops working after a while | `GITHUB_PAT` expired (fine-grained tokens have an expiration date) | See `docs/MAINTENANCE-GITHUB-PAT-REFRESH.md` |
| Alert issues are created but nobody is emailed | `ALERT_ASSIGNEE` still names the old owner, or a user who isn't a collaborator (the workflow then opens the issue unassigned) | Step 7.5 |
| New owner can't see repository secrets' values | Expected — GitHub never shows a secret's value again after creation, for anyone, regardless of ownership | Not an error; only matters if you need to know the value (you shouldn't, except `PRAMAAN_LIBRARY_SYNC_TOKEN`/`GITHUB_PAT`, which you set yourself in the other guide) |

---

*Ongoing maintenance: `docs/OPERATIONS-RUNBOOK.md` (what to do when something breaks) and `docs/MAINTENANCE-GITHUB-PAT-REFRESH.md`.*
