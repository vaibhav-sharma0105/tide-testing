// The homepage "In good company" strip's data, worked out from the Partners snapshot and its logo
// manifest: the partner total and the first logos in the Partners page order (priority, then A→Z).
// Pure, with explicit .js imports: the build runs it in Node (scripts/homePartnersPlugin.js), so the
// homepage ships these few entries instead of the whole Partners list (~11 kB gz, measured 2026-12-14).
import { comparePartners } from './partnerFilters.js'

/** A logo the page can show: a self-hosted thumbnail that is not a shared placeholder picture
    (same rule as getPartnerLogo in partnerPhotos.js). */
function usableLogo(entry) {
  return Boolean(entry?.thumb) && !entry.placeholder
}

/**
 * @param {{ resources?: object[] }} snapshot  src/data/sheets/partners.json
 * @param {Record<string, object>} manifest    src/data/partners-photos.json
 * @param {number} max                         most logos to keep (HOME_LOGOS_MAX)
 * @returns {{ total: number, logos: { id: string, thumb: string, width?: number, height?: number }[] }}
 */
export function homePartners(snapshot, manifest, max) {
  const rows = snapshot?.resources ?? []
  const total = rows.filter(r => r?.name && r?.type).length
  const logos = rows
    .filter(r => r?.name && usableLogo(manifest?.[r.id]))
    .sort(comparePartners)
    .slice(0, max)
    .map(r => {
      const e = manifest[r.id]
      return { id: r.id, thumb: e.thumb, width: Number(e.thumbWidth) || undefined, height: Number(e.thumbHeight) || undefined }
    })
  return { total, logos }
}
