# What's Next — Open Items

> Rewritten 2026-12-14 (repo cleanup before go-live): finished items and the resolved 2026-04 hardcoded-UI audit were removed (both are in git history). The 2026-11 audit keeps its own list of owner decisions: `docs/audits/2026-11-site-audit.md` ("Owner decisions needed", "Deferred / out of scope", "Go-live checklist").

## Before go-live (content the owner / stakeholder must supply or accept)

1. **Volunteer form link:** `intro.ctaHref` in `content/pages/get-involved-volunteer.yaml` is the placeholder `https://docs.google.com/forms`, not a real application form (owner: keep as is for now).
2. **Placeholder photos (owner to replace):** the five guiding-principle thumbnails in `about-why-tide.yaml`, the three closing-card photos in `about-past-programs.yaml` (`cta.links[].image`), and the Home "Approach" card photos are stand-ins picked from the existing library.
3. **Unconfirmed figure:** the Home "Journey" Phase 2 total (`37,199`) was derived so the phases sum to 52,500; confirm with the stakeholder.
4. **THRIvE page (`/thrive`), waiting on the stakeholder's team:** better photos of the team (Dr. Rohini Sen, Paran Amitava and Thilanka Wijesinghe exist only at 400–550 px), the highest qualification of each Research Associate (only Dr. Mansi Nanda's is listed), and photos for the four research areas (`thrive.yaml` `researchAreas.items[].photo` are placeholders; `research-mcc.png` is the weakest match). The six images in `public/assets/images/thrive-happiness/` (from the removed Conferences & Publications section) are unused but kept until the stakeholder decides (owner, 2026-12-14).
5. **Pramaan placeholders:** the ten gallery photos and their alt text (`abl-home.yaml` `gallery.items`) and the drawn promo-video poster; the poster's "25,000+ learners in 120+ schools" repeats the About figures, so keep the two in step.

## Sheet data (the TIDE team fixes these in the Sheets)

Open GitHub issues labelled `sheet-needs-attention` list the rows (checked 2026-12-14): #6 Pramaan Library, #7 Publications, #10 Social Changemakers (photo columns empty, so the fellows show initials). Open Sheet questions: `docs/STAKEHOLDER-REVIEW-2026-11-28.md`.

## Token expiry dates

Renew each Sheet's GitHub token by its date (set-up day + 360 days): Resource Centre 2027-11-11, Publications 2027-11-15, Social Changemakers 2027-11-18, Partners 2027-11-23, MCC Sessions 2027-12-05 (`docs/OPERATIONS-INVENTORY.md`). Renewal: `docs/MAINTENANCE-GITHUB-PAT-REFRESH.md`.
