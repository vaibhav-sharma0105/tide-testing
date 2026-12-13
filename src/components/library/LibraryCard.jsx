import { Link } from 'react-router-dom'
import LangText from '../ui/LangText'
import { textLang } from '../../utils/scriptLang'
import { Play, ShoppingBag, ArrowUpRight } from 'lucide-react'
import DriveImage from '../abl/DriveImage'
import LibraryTypeBadge from './LibraryTypeBadge'
import { libraryTypeColors } from '../../config/library'
import { getLibraryPhoto } from '../../utils/libraryPhotos'
import { gradeLabel, sortGrades } from '../../utils/libraryFilters'
import { safeHttpUrl } from '../../utils/safeUrl'
import data from '../../data/pramaan-library.json'
import TiltGlare from '../ui/TiltGlare'
import { tiltProps } from '../../utils/tilt'
const TILT = tiltProps()



// One resource: photo, type, subject, name, description, grades and who owns it. A resource that can
// be bought from a third-party website carries a "Buy online ↗" marker in its footer: worded, not
// an icon alone, and with the outward arrow that means "another website". The card itself still
// links to the detail page, where the purchase button and the seller's site are shown.
export default function LibraryCard({ resource }) {
  const colors = libraryTypeColors(resource.type)
  const grades = sortGrades(resource.grades)
  const shown = grades.slice(0, 3)
  const buyable = Boolean(safeHttpUrl(resource.purchaseUrl))
  return (
    // Only the name is the link (its accessible name is what the card shows, WCAG 2.5.3);
    // `.stretched-link` spreads its click area over the whole card.
    <div
      {...TILT}
      style={colors.style}
      className="tilt-3d tilt-lift group/card relative w-full bg-white rounded-3xl border border-tide-border shadow-card hover:shadow-card-hover overflow-hidden flex flex-col"
    >
      <TiltGlare />
      <span className={`absolute inset-x-0 top-0 z-10 h-1.5 ${colors.solid} opacity-75 transition-opacity duration-300 group-hover/card:opacity-100`} aria-hidden="true" />
      <div className="relative overflow-hidden">
        <DriveImage
          src={getLibraryPhoto(resource.id, 'thumb')}
          alt={resource.name ?? data.card.imageAltFallback}
          lang={textLang(resource.name)}
          imgClassName="group-hover/card:scale-105"
        />
        <div className="absolute left-3 top-4">
          <LibraryTypeBadge type={resource.type} overlay />
        </div>
        {resource.videoUrl && (
          <div
            className="absolute bottom-3 right-3 w-8 h-8 rounded-full bg-navy/60 ring-1 ring-white/30 backdrop-blur-sm flex items-center justify-center pointer-events-none"
            role="img"
            aria-label={data.card.videoAvailable}
          >
            <Play className="w-3 h-3 text-white fill-white translate-x-px" />
          </div>
        )}
      </div>

      <div className="p-5 flex flex-col gap-2 flex-1">
        {resource.subject && (
          <p className={`text-[11px] font-body font-bold uppercase tracking-widest ${colors.eyebrow}`}>{resource.subject}</p>
        )}
        <h2 className={`font-display text-base font-semibold text-tide-text leading-snug line-clamp-2 transition-colors ${colors.cardTitleHover}`}>
          <Link to={`/pramaan/resource-centre/${encodeURIComponent(resource.id)}`} className="stretched-link">
            <LangText text={resource.name} />
          </Link>
        </h2>
        {resource.description && (
          <p className="text-sm font-body text-tide-muted leading-relaxed line-clamp-3">{resource.description}</p>
        )}
        {grades.length > 0 && (
          <div className="flex flex-wrap gap-1 pt-1">
            {shown.map(g => (
              <span key={g} className="bg-primary-faint text-primary-dark text-[10px] font-bold px-2 py-0.5 rounded-full border border-primary/20">{gradeLabel(g)}</span>
            ))}
            {grades.length > 3 && (
              <span className="bg-tide-subtle text-tide-text/80 text-[10px] font-bold px-2 py-0.5 rounded-full border border-tide-border">
                {data.card.moreGradesTemplate.replace('{n}', () => grades.length - 3)}
              </span>
            )}
          </div>
        )}
        {(resource.ownership || buyable) && (
          <div className="mt-auto flex items-center gap-3 border-t border-tide-border/70 pt-3 text-xs font-body text-tide-muted">
            {resource.ownership && (
              <span className="flex min-w-0 flex-1 items-center gap-1.5">
                <span className="h-1.5 w-1.5 flex-shrink-0 rounded-full bg-primary" aria-hidden="true" />
                <span className="sr-only">{data.card.ownedBy}</span>
                <span className="line-clamp-1">{resource.ownership}</span>
              </span>
            )}
            {buyable && (
              <span className="ml-auto inline-flex flex-shrink-0 items-center gap-1 rounded-full border border-accent/40 bg-accent-faint px-2 py-0.5 font-semibold text-accent-deeper" title={data.card.buyableHint}>
                <ShoppingBag className="h-3 w-3" aria-hidden="true" />
                {data.card.buyable}
                <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                <span className="sr-only">{data.card.buyableSr}</span>
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
