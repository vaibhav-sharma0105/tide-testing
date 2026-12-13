import { Link } from 'react-router-dom'
import { motion } from 'framer-motion'
import { ArrowRight, ArrowUpRight, BookOpen, Compass, HeartHandshake, Layers, Library, Network, School, Shapes, Sprout, Users } from 'lucide-react'
import SeoHead from '../../components/ui/SeoHead'
import PageHero from '../../components/ui/PageHero'
import AblNavBar from '../../components/abl/AblNavBar'
import PromoVideo from '../../components/abl/PromoVideo'
import PhotoStrip from '../../components/abl/PhotoStrip'
import CountUpText from '../../components/ui/CountUpText'
import Button from '../../components/ui/Button'
import Highlight from '../../components/ui/Highlight'
import ResourceTypeBadge from '../../components/abl/ResourceTypeBadge'
import { TypeIcon } from '../../components/abl/typeIcons'
import { getTabStyle, getTypeColors, TAB_STYLE_MAP, TYPE_COMPACT_AFTER } from '../../config/abl'
import { libraryTypeKey } from '../../config/library'
import { optionsFor } from '../../utils/libraryFilters'
import snapshot from '../../data/sheets/pramaan-library.json'
import ablData from '../../data/abl-home.json'
import site from '../../data/site.json'
import { fadeUp } from '../../utils/motionPresets'
import TiltGlare from '../../components/ui/TiltGlare'
import { tiltProps } from '../../utils/tilt'
const TILT = tiltProps()

// Icons cannot live in YAML: one per "Why ABL works" point (in order) and one per resource type.
// One per "Why Education for Harmony" point, in order: self/community/nature, foundations with
// empathy, across contexts and depths, resources from TIDE and partner organisations.
const WHY_ICONS = [Sprout, HeartHandshake, Layers, Network]
const STAT_ICONS = [Library, Shapes, Compass]
const REACH_ICONS = [School, Users]

// '' when there is no usable date, so the freshness line simply does not render
function formatDate(iso) {
  if (!iso) return ''
  try {
    return new Date(iso).toLocaleString('en-IN', {
      day: 'numeric', month: 'short', year: 'numeric',
      hour: 'numeric', minute: '2-digit',
    })
  } catch { return '' }
}

// Counts and types come from the Resource Centre's snapshot (built into the site, no live request).
// A type is shown under its Pramaan name ("Kit" → Kits) and in the Pramaan order; unknown types follow.
const resources = Array.isArray(snapshot.resources) ? snapshot.resources : []
const ORDER = Object.keys(TAB_STYLE_MAP)
const TYPES = optionsFor(resources, 'type')
  .map(o => ({ ...o, tab: libraryTypeKey(o.label) ?? o.label }))
  .sort((a, b) => (ORDER.indexOf(a.tab) + 1 || 99) - (ORDER.indexOf(b.tab) + 1 || 99) || a.label.localeCompare(b.label))

export default function AblHome() {
  // the first sentence is the idea; the others (library, reach, ongoing work) follow beneath it
  const [lead, ...others] = ablData.about.body.split(/(?<=[.!?])\s+/)
  const rest = others.join(' ')

  return (
    <>
      <SeoHead
        title={ablData.meta.seoTitle}
        description={ablData.meta.seoDescription}
        path="/pramaan"
        breadcrumbs={[
          { name: site.breadcrumbs.home, path: '/' },
          { name: ablData.meta.breadcrumbName, path: '/pramaan' },
        ]}
      />
      <PageHero
        title={(
          <>
            {/* The three-word title is set a step below the site's banner size with tight leading, so it
                reads as one two-line block; the gold descriptor sits close beneath as part of it. Short
                landscape screens (phones on their side) get a smaller size so the banner text fits. */}
            <span className="block text-[2.5rem] leading-[1.04] tracking-[-0.01em] md:text-[3.25rem] lg:text-[3.4rem] [@media(max-height:500px)]:text-[2.25rem]">{ablData.meta.title}</span>
            <span className="mt-2.5 block font-display text-xl font-medium leading-tight text-accent md:text-2xl">{ablData.meta.descriptor}</span>
          </>
        )}
        subtitle={ablData.meta.subtitle}
        aside={<PromoVideo />}
      />
      <AblNavBar />

      {/* Stats bar */}
      <section className="py-10 bg-white border-b border-tide-border">
        <div className="max-w-5xl mx-auto px-4 md:px-8 lg:px-16">
          <div className="mx-auto grid max-w-3xl grid-cols-3 gap-4 text-center md:gap-6">
            {[
                // Only the main figure (the number of resources) counts — motion rules in utils/motionPresets.js.
                <div key="t" className="text-center">
                  <CountUpText text={String(resources.length)} className="block font-display text-4xl md:text-5xl font-bold leading-none text-primary-dark" />
                  <div className="mt-2.5 text-xs font-body font-semibold uppercase tracking-widest text-tide-muted">{ablData.stats.totalResources}</div>
                </div>,
                <div key="r" className="text-center">
                  <div className="font-display text-4xl md:text-5xl font-bold leading-none text-primary-dark tabular-nums">{TYPES.length}</div>
                  <div className="mt-2.5 text-xs font-body font-semibold uppercase tracking-widest text-tide-muted">{ablData.stats.resourceTypes}</div>
                </div>,
                // Themes: the count is the length of the YAML list, the names sit under the label
                // (commas added by CSS, so the list wraps naturally on narrow screens).
                <div key="g" className="text-center">
                  <div className="font-display text-4xl md:text-5xl font-bold leading-none text-primary-dark tabular-nums">{ablData.stats.themes.length}</div>
                  <div className="mt-2.5 text-xs font-body font-semibold uppercase tracking-widest text-tide-muted">{ablData.stats.themesLabel}</div>
                  <ul className="mx-auto mt-1.5 flex max-w-[16rem] flex-wrap justify-center gap-x-1 font-body text-xs leading-snug text-tide-muted">
                    {ablData.stats.themes.map((theme) => (
                      <li key={theme} className="[&:not(:last-child)]:after:content-[',']">{theme}</li>
                    ))}
                  </ul>
                </div>,
              ].map((cell, i) => {
                const Icon = STAT_ICONS[i]
                return (
                  <motion.div key={cell.key} {...fadeUp(i * 0.08)} className="flex flex-col items-center">
                    <span className="mb-3 flex h-9 w-9 items-center justify-center rounded-full bg-primary-light text-primary-dark" aria-hidden="true">
                      <Icon className="h-4 w-4" />
                    </span>
                    {cell}
                  </motion.div>
                )
              })}
          </div>

          {/* Freshness is reassurance, not a headline number: a quiet chip under the stats */}
          {formatDate(snapshot.lastUpdated) && (
            <motion.p {...fadeUp(0.3)} className="mt-8 flex items-center justify-center gap-2 text-center font-body text-xs text-tide-muted">
              <span className="relative flex h-2 w-2" aria-hidden="true">
                <span className="absolute inline-flex h-full w-full animate-ping [animation-iteration-count:5] rounded-full bg-emerald-500/50 motion-reduce:animate-none" />
                <span className="relative inline-flex h-2 w-2 rounded-full bg-emerald-600" />
              </span>
              <span>{ablData.stats.lastSynced} {formatDate(snapshot.lastUpdated)}</span>
            </motion.p>
          )}
        </div>
      </section>

      {/* About Education for Harmony: the idea first, then the reach, with the reasons beside it */}
      <section className="section-padding bg-tide-bg">
        <div className="max-w-6xl mx-auto grid items-start gap-12 lg:grid-cols-2 lg:items-stretch lg:gap-16">
          {/* On wide screens the button sits at the foot of the column, level with the bottom of the
              boxes beside it, so both columns share the same top and bottom edges. */}
          <motion.div {...fadeUp()} className="lg:flex lg:flex-col">
            <h2 className="mb-6 font-display text-3xl font-semibold leading-tight text-tide-text text-balance md:text-4xl">{ablData.about.title}</h2>
            {/* one block, one voice: the idea in full colour, the rest softer, same size and measure */}
            <div className="mb-9 max-w-prose space-y-4 border-l-2 border-accent pl-6 font-body text-base leading-relaxed md:text-lg">
              <p className="text-tide-text">
                <Highlight text={lead} words={ablData.about.highlights} />
              </p>
              <p className="text-tide-muted">{rest}</p>
            </div>

            <Button to="/pramaan/resource-centre" size="lg" className="lg:mt-auto lg:self-start">
              {ablData.about.browseButton}
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </motion.div>

          <div className="space-y-5">
          {/* The reach: one card, the two figures side by side, the caption saying where they come from */}
          <motion.div {...fadeUp(0.1)} className="rounded-3xl border border-tide-border bg-white px-5 py-3.5 shadow-card md:px-6">
            <div className="grid grid-cols-2 divide-x divide-tide-border">
              {ablData.about.reach.map((r, i) => {
                const Icon = REACH_ICONS[i] || School
                return (
                  <div key={r.label} className="flex items-center justify-center gap-3 px-2">
                    <span className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary-dark sm:flex" aria-hidden="true">
                      <Icon className="h-[18px] w-[18px]" />
                    </span>
                    <div>
                      <div className="font-display text-3xl font-bold leading-none text-primary-dark tabular-nums">{r.value}</div>
                      <div className="mt-1 font-body text-sm font-medium text-tide-muted">{r.label}</div>
                    </div>
                  </div>
                )
              })}
            </div>
            {ablData.about.reachCaption && (
              <p className="mt-3 border-t border-tide-border pt-2.5 text-center font-body text-sm italic text-tide-muted">{ablData.about.reachCaption}</p>
            )}
          </motion.div>

          <motion.div {...fadeUp(0.2)} className="rounded-3xl border border-tide-border bg-white px-6 py-5 shadow-card md:px-7 md:py-6">
            <h3 className="mb-2 font-display text-xl font-semibold text-tide-text">{ablData.about.whyTitle}</h3>
            <span className="mb-2 block h-0.5 w-10 bg-accent" aria-hidden="true" />
            <ul>
              {ablData.about.whyPoints.map((point, i) => {
                const Icon = WHY_ICONS[i] || BookOpen
                return (
                  <li key={point} className="group flex items-start gap-3.5 border-b border-tide-border py-3 last:border-b-0 last:pb-0">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary-dark transition-colors duration-300 group-hover:bg-primary-dark group-hover:text-white">
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <p className="pt-1 font-body text-[15px] leading-snug text-tide-text transition-transform duration-300 group-hover:translate-x-1">{point}</p>
                  </li>
                )
              })}
            </ul>
          </motion.div>
          </div>
        </div>
      </section>

      {/* Gallery: a slow strip of sessions and materials, the proof between the idea and the action */}
      <section className="overflow-hidden border-t border-tide-border bg-tide-warm py-16 md:py-20">
        <motion.div {...fadeUp()} className="mx-auto mb-10 max-w-3xl px-4 text-center md:mb-12">
          <span className="mx-auto mb-5 block h-0.5 w-10 bg-accent" aria-hidden="true" />
          <h2 className="font-display text-3xl font-semibold leading-tight text-tide-text text-balance md:text-4xl">{ablData.gallery.title}</h2>
          <p className="mx-auto mt-3 max-w-xl font-body text-base leading-relaxed text-tide-muted md:text-lg">{ablData.gallery.subtitle}</p>
        </motion.div>
        <PhotoStrip />
      </section>

      {/* Resource type cards: where it all leads */}
      <section className="section-padding bg-white border-t border-tide-border">
        <div className="max-w-5xl mx-auto">
          <motion.div {...fadeUp()} className="mb-12 text-center md:mb-14">
            <h2 className="font-display text-3xl font-semibold leading-tight text-tide-text text-balance md:text-4xl lg:text-5xl">{ablData.resourceTypes.title}</h2>
          </motion.div>

          {/* Up to TYPE_COMPACT_AFTER types: large cards, the last row centred (7 types = 4 + 3). */}
          {TYPES.length > 0 && TYPES.length <= TYPE_COMPACT_AFTER && (
            <div className="flex flex-wrap justify-center gap-6">
              {TYPES.map(({ tab, value, label, count }, i) => {
                const style = getTabStyle(tab)
                const colors = getTypeColors(tab)
                return (
                  <motion.div key={value} {...fadeUp(i * 0.08)} className="w-full sm:w-[calc(50%-12px)] lg:w-[calc(25%-18px)]">
                    <Link
                      to={`/pramaan/resource-centre?type=${encodeURIComponent(value)}`}
                      {...TILT}
                      style={colors.style}
                      className={`tilt-3d tilt-lift group relative block h-full rounded-3xl border border-tide-border bg-tide-bg p-6 shadow-card hover:shadow-card-hover ${colors.cardHover}`}
                    >
                      <TiltGlare />
                      <ArrowUpRight className={`absolute right-5 top-5 h-5 w-5 ${colors.eyebrow} opacity-0 transition-all duration-300 group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:opacity-100`} aria-hidden="true" />
                      <span className={`mb-5 flex h-12 w-12 items-center justify-center rounded-2xl border shadow-sm transition-all duration-300 group-hover:-rotate-3 group-hover:scale-110 ${colors.badge} ${colors.tileHover}`}>
                        <TypeIcon type={tab} className="h-6 w-6" />
                      </span>
                      <ResourceTypeBadge type={tab} />
                      <div className={`mt-3 font-display text-xl font-semibold text-tide-text transition-colors ${colors.titleHover}`}>
                        {TAB_STYLE_MAP[tab] ? style.pluralLabel : label}
                      </div>
                      <div className="mt-1 font-body text-sm text-tide-muted">
                        <span className="font-semibold text-tide-text">{count}</span> {count === 1 ? (ablData.resourceTypes.resourcesCountOne ?? ablData.resourceTypes.resourcesCount) : ablData.resourceTypes.resourcesCount}
                      </div>
                    </Link>
                  </motion.div>
                )
              })}
            </div>
          )}

          {/* More than TYPE_COMPACT_AFTER types: one centred wrap of pills in each type's own colour,
              largest first; a pill fills with its colour on hover. */}
          {TYPES.length > TYPE_COMPACT_AFTER && (
            <motion.ul {...fadeUp()} className="flex flex-wrap justify-center gap-2.5 md:gap-3">
              {[...TYPES].sort((a, b) => b.count - a.count || a.label.localeCompare(b.label)).map(({ tab, value, label, count }) => {
                const colors = getTypeColors(tab)
                return (
                  <li key={value} className="max-w-full">
                    <Link
                      to={`/pramaan/resource-centre?type=${encodeURIComponent(value)}`}
                      style={colors.style}
                      className={`group inline-flex min-h-12 max-w-full items-center gap-2 rounded-full border py-2 pl-2 pr-4 font-body text-[15px] font-semibold shadow-sm transition-all duration-200 hover:-translate-y-0.5 hover:shadow-card ${colors.badge} ${colors.tileHover}`}
                    >
                      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/80 transition-colors group-hover:bg-white/20">
                        <TypeIcon type={tab} className="h-4 w-4" />
                      </span>
                      <span className="min-w-0 break-words leading-tight">{TAB_STYLE_MAP[tab] ? getTabStyle(tab).pluralLabel : label}</span>
                      <span className="text-sm font-medium tabular-nums opacity-80">
                        {count}<span className="sr-only"> {count === 1 ? (ablData.resourceTypes.resourcesCountOne ?? ablData.resourceTypes.resourcesCount) : ablData.resourceTypes.resourcesCount}</span>
                      </span>
                    </Link>
                  </li>
                )
              })}
            </motion.ul>
          )}

        </div>
      </section>
    </>
  )
}
