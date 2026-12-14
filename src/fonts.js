// The site's web fonts, self-hosted (2026-12-14; before, they came from Google Fonts). Fontsource
// packages (OFL-1.1, exact versions in package.json) = the Google Fonts files, built into dist/assets
// with hashed names. Each weight's CSS declares every alphabet with its own unicode-range, so the
// browser downloads a file only when a page shows those letters (Gujarati/Devanagari only where
// used). Only the weights the site uses are listed — measured on 2026-12-14 by loading every page
// (desktop + phone) and recording the faces the browser loaded. A new weight in a design (e.g.
// font-light, a 500 italic) needs its line here, or the browser fakes it from the nearest weight.
// Families and fallbacks: tailwind.config.js `fontFamily`. Removing Google Fonts also removed two
// connections to other hosts before the first text (render-blocking, measured ~0.7 s on mobile).

// Body text (font-body): one variable file per alphabet covering every weight (the file Google
// Fonts served too; 27 KB latin) — fewer, smaller downloads than one file per weight (measured).
import '@fontsource-variable/plus-jakarta-sans/wght.css'

// Headings (font-display): variable, upright + italic.
import '@fontsource-variable/playfair-display/wght.css'
import '@fontsource-variable/playfair-display/wght-italic.css'

// Handwritten accents (font-hand): variable (75 KB against 2 × 51 KB for the two weights used).
import '@fontsource-variable/caveat/wght.css'

// Gujarati (Pramaan resource titles) and Devanagari (kept by owner decision) inside headings; the
// sans faces at the body weights for Sheet text typed in those scripts (none on 2026-12-14, but the
// files cost nothing until a page shows such letters). Only the Gujarati / Devanagari alphabet of each
// (the subset CSS files): the Noto fonts also carry English letters, and if the Latin fonts above ever
// failed to apply (seen 2026-12-14 on a dev server started before a font change) the browser would
// set English text in Noto instead of falling back to a plain system font.
import '@fontsource/noto-serif-gujarati/gujarati-600.css'
import '@fontsource/noto-serif-devanagari/devanagari-600.css'
import '@fontsource/noto-sans-gujarati/gujarati-400.css'
import '@fontsource/noto-sans-gujarati/gujarati-600.css'
import '@fontsource/noto-sans-devanagari/devanagari-400.css'
import '@fontsource/noto-sans-devanagari/devanagari-600.css'
