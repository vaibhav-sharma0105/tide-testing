import { useCallback, useEffect, useId, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { motion, useAnimation, useInView, useReducedMotion } from 'framer-motion'
import { Mail, ArrowUpRight, Users, Vote, Lightbulb, Globe, MessagesSquare, Leaf, Landmark } from 'lucide-react'
import SeoHead from '../../components/ui/SeoHead'
import PageHero from '../../components/ui/PageHero'
import Button from '../../components/ui/Button'
import SectionHeader from '../../components/ui/SectionHeader'
import data from '../../data/get-involved-mccx.json'
import site from '../../data/site.json'
import common from '../../data/common.json'
import comingSoon from '../../data/coming-soon.json'
import { fadeUp } from '../../utils/motionPresets'
import TiltGlare from '../../components/ui/TiltGlare'
import { tiltProps } from '../../utils/tilt'
import withValue from '../../components/ui/withValue'
import SessionCard from '../../components/mccx/SessionCard'
import SessionDialog from '../../components/mccx/SessionDialog'
import { SearchBox, FilterMenu, ActiveFilters } from '../../components/publications/PublicationControls'
import PublicationsPagination from '../../components/publications/PublicationsPagination'
import { useDebouncedSearch } from '../../hooks/usePublicationControls'
import { sessionsInOrder, sessionYear, matchesSession } from '../../utils/mccSessions'
import { SESSIONS_PAGE_SIZE } from '../../config/mccSessions'
import snapshot from '../../data/sheets/mcc-sessions.json'
import Photo from '../../components/ui/Photo'
const TILT = tiltProps()

const STEP_ICONS = { Mail, Users, Lightbulb, Vote }
const HIGHLIGHT_ICONS = { MessagesSquare, Leaf, Landmark }

const PIN_SHADOW = 'shadow-[0_2px_3px_rgba(0,0,0,0.35)]'

// Where each print sits on the board, so the three overlap like photos laid on a table.
// `fit` re-centres the crop on the part of the photo that matters.
const PRINTS = [
  { pos: 'left-0 top-0 w-[64%] z-10', tilt: -2.2, aspect: 'aspect-[3/2]', fit: 'object-[45%_60%]', pin: 'bg-primary' },
  { pos: 'right-0 top-[24%] w-[44%] z-20', tilt: 3, aspect: 'aspect-square', fit: 'object-center', pin: 'bg-accent' },
  { pos: 'left-[9%] bottom-0 w-[52%] z-[15]', tilt: 1.6, aspect: 'aspect-[3/2]', fit: 'object-[78%_72%]', pin: 'bg-primary' },
]

// ---- What is MCC: the sentence, its three verbs, two actions, and a pinned photo board -------
// Same pin-and-swing as the Volunteer collage, only softer: a smaller kick and a springier,
// better-damped pendulum, so each print drifts to rest instead of rocking. It swings in once on
// scroll, straightens gently under a mouse, and swings again on a touch tap.
const SOFT_SWING = { type: 'spring', stiffness: 55, damping: 9, mass: 1 }
const SOFT_STRAIGHTEN = { type: 'spring', stiffness: 90, damping: 14 }

function PinnedPrint({ photo, spec, index, reduce }) {
  const controls = useAnimation()
  const kick = index % 2 ? -7 : 7
  const swing = (e) => {
    if (reduce || e?.pointerType === 'mouse') return
    controls.start({ rotate: [spec.tilt + kick, spec.tilt], transition: SOFT_SWING })
  }
  return (
    <motion.figure
      style={{ transformOrigin: '50% 0' }}
      initial={reduce ? { rotate: spec.tilt } : { opacity: 0, rotate: spec.tilt + kick }}
      whileInView={{ opacity: 1, rotate: spec.tilt }}
      viewport={{ once: true, margin: '-60px' }}
      transition={reduce ? undefined : { ...SOFT_SWING, delay: 0.05 + index * 0.08, opacity: { duration: 0.35, delay: 0.05 + index * 0.08 } }}
      animate={controls}
      onTap={(e) => swing(e)}
      whileHover={reduce ? undefined : { rotate: 0, transition: SOFT_STRAIGHTEN }}
      className={`absolute rounded-md bg-white p-1.5 pb-0 shadow-float md:p-2 md:pb-0 ${spec.pos}`}
    >
      <span className={`absolute left-1/2 -top-2 z-10 h-3.5 w-3.5 -translate-x-1/2 rounded-full ${spec.pin} ${PIN_SHADOW}`} aria-hidden="true" />
      <div className={`overflow-hidden rounded-sm ${spec.aspect}`}>
        <Photo src={photo.src} alt="" aria-hidden="true" loading="lazy" className={`h-full w-full object-cover ${spec.fit}`} />
      </div>
      <figcaption className="py-1.5 text-center font-hand text-lg leading-none text-tide-text md:py-2 md:text-xl">{photo.label}</figcaption>
    </motion.figure>
  )
}

function WhatIs() {
  const { whatIs } = data
  const tipId = useId()
  const reduce = useReducedMotion()
  return (
    <section className="section-padding bg-tide-bg">
      <div className="max-w-6xl mx-auto grid items-center gap-14 lg:grid-cols-[1.05fr_0.95fr] lg:gap-16">
        <motion.div {...fadeUp()}>
          <span className="mb-5 block h-0.5 w-10 bg-accent" aria-hidden="true" />
          <h2 className="mb-5 font-display text-3xl font-semibold leading-tight text-tide-text text-balance md:text-4xl lg:text-5xl">{whatIs.title}</h2>
          <p className="mb-8 max-w-prose font-body text-lg leading-relaxed text-tide-muted">{whatIs.body1}</p>

          <ul className="mb-9 grid gap-3 sm:grid-cols-3">
            {whatIs.highlights.map((h, i) => {
              const Icon = HIGHLIGHT_ICONS[h.iconKey] || Globe
              return (
                <motion.li
                  key={h.label}
                  {...fadeUp(0.1 + i * 0.08)}
                  {...TILT}
                  className="group"
                >
                  <div className="tilt-3d tilt-lift relative flex h-full items-center gap-3 rounded-2xl border border-tide-border bg-white p-4 shadow-card hover:border-primary/40 hover:bg-primary-faint hover:shadow-card-hover sm:flex-col sm:items-start sm:gap-4">
                  <TiltGlare />
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-light text-primary-dark transition-colors duration-300 group-hover:bg-primary-dark group-hover:text-white">
                    <Icon className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <span className="font-body text-sm font-semibold leading-snug text-tide-text">{h.label}</span>
                  </div>
                </motion.li>
              )
            })}
          </ul>

          <p className="mb-5 max-w-prose font-body text-base font-medium leading-relaxed text-tide-text">
            <BoldPart text={whatIs.body2} bold={whatIs.body2Bold} />
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <span className="relative flex">
              <Button href={whatIs.ctaHref} size="lg" className="peer" aria-describedby={whatIs.ctaTooltip ? tipId : undefined}>
                <Mail className="h-4 w-4" aria-hidden="true" />
                {whatIs.ctaLabel}
              </Button>
              {/* The email link's tooltip: says it opens an email app and shows the address, so a
                  visitor without one still knows where to write (stakeholder report 2026-12-13). */}
              {whatIs.ctaTooltip && (
                <span id={tipId} role="tooltip" className="pointer-events-none absolute left-0 top-full z-30 mt-2 w-max max-w-[16rem] rounded-lg bg-white px-2.5 py-1.5 font-body text-xs font-semibold text-tide-text opacity-0 shadow-float ring-1 ring-black/5 transition duration-150 peer-focus-visible:opacity-100 [@media(hover:hover)]:peer-hover:opacity-100">
                  {whatIs.ctaTooltip.replace('{email}', () => site.email)}
                </span>
              )}
            </span>
            <Button href={whatIs.learnMoreHref} external variant="secondary" size="lg" aria-label={whatIs.learnMoreAriaLabel}>
              {whatIs.learnMoreLabel}
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Button>
          </div>
        </motion.div>

        <div className="relative mx-auto aspect-square w-full max-w-[34rem] lg:max-w-none">
          {whatIs.photos.map((p, i) => (
            <PinnedPrint key={p.src} photo={p} spec={PRINTS[i]} index={i} reduce={reduce} />
          ))}
        </div>
      </div>
    </section>
  )
}

// ---- How to organise: one thread, four pins, read in order --------------------------------
// A thread runs between the steps (down the left on a phone, across on a desktop) and draws
// itself as it scrolls into view. Hovering a step, or tapping it on a phone, lights its pin.
function Step({ step, index, lit, onLight }) {
  const Icon = STEP_ICONS[step.iconKey] || Globe
  return (
    <motion.li
      {...fadeUp(index * 0.1)}
      onPointerEnter={(e) => { if (e.pointerType === 'mouse') onLight(index) }}
      onPointerLeave={(e) => { if (e.pointerType === 'mouse') onLight(null) }}
      onPointerDown={(e) => { if (e.pointerType !== 'mouse') onLight(lit ? null : index) }}
      className="relative pl-16 lg:pl-0 lg:pt-16"
    >
      <span
        className={`absolute left-0 top-0 flex h-11 w-11 items-center justify-center rounded-full font-display text-lg font-bold text-navy transition-all duration-300 lg:left-1/2 lg:-translate-x-1/2 ${
          lit ? 'scale-110 bg-accent ring-4 ring-accent/30' : 'bg-accent/90'
        } ${PIN_SHADOW}`}
      >
        <span className="sr-only">{common.step}</span>
        {index + 1}
      </span>

      <div className={`h-full rounded-2xl border bg-white p-6 transition-all duration-300 ${lit ? '-translate-y-1 border-primary/40 shadow-card' : 'border-tide-border'}`}>
        <span className="mb-4 flex h-10 w-10 items-center justify-center rounded-xl bg-primary-light text-primary-dark">
          <Icon className="h-5 w-5" aria-hidden="true" />
        </span>
        <h3 className="mb-2 font-display text-xl font-semibold text-tide-text">{step.title}</h3>
        <p className="font-body text-sm leading-relaxed text-tide-muted">{step.desc}</p>
      </div>
    </motion.li>
  )
}

function Steps() {
  const { steps } = data
  const [lit, setLit] = useState(null)
  return (
    <section className="section-padding border-t border-tide-border bg-white">
      <div className="max-w-6xl mx-auto">
        <SectionHeader title={steps.sectionTitle} subtitle={steps.sectionSubtitle} center />
        <div className="relative">
          <motion.span
            className="absolute bottom-8 left-[21px] top-5 w-0.5 bg-accent-dark/60 lg:hidden"
            aria-hidden="true"
            initial={{ clipPath: 'inset(0 0 100% 0)' }}
            whileInView={{ clipPath: 'inset(0 0 0% 0)' }}
            viewport={{ once: true, margin: '0px 0px -32px 0px' }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          />
          <motion.span
            className="absolute left-[12.5%] right-[12.5%] top-[21px] hidden h-0.5 bg-accent-dark/60 lg:block"
            aria-hidden="true"
            initial={{ clipPath: 'inset(0 100% 0 0)' }}
            whileInView={{ clipPath: 'inset(0 0% 0 0)' }}
            viewport={{ once: true, margin: '0px 0px -32px 0px' }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          />
          <ol className="relative grid gap-6 lg:grid-cols-4 lg:gap-5">
            {steps.items.map((s, i) => (
              <Step key={s.title} step={s} index={i} lit={lit === i} onLight={setLit} />
            ))}
          </ol>
        </div>
      </div>
    </section>
  )
}

const fill = (t, vars) => Object.entries(vars).reduce((acc, [k, v]) => acc.replace(`{${k}}`, () => String(v ?? '')), t ?? '')

// ---- Past sessions: a placeholder until the Sheet has published a session -------------------------
// A preview of what will live here: a row of pinned prints on a thread, still waiting for their
// photos. Each carries a pictogram of a council moment and a caption to come, and swings from its
// pin exactly like the photos above, only softer. One gentle pluck runs along the thread every few
// seconds, so the prints sway one after another and settle; a hover straightens one, a tap swings
// it. The pluck runs only while the section is on screen. Reduced motion gets the still row.
const SESSION_PRINTS = [
  { Icon: Landmark, tilt: -2.2, pin: 'bg-primary', className: '' },
  { Icon: MessagesSquare, tilt: 1.8, pin: 'bg-accent', className: '' },
  { Icon: Vote, tilt: -1.4, pin: 'bg-primary', className: '' },
  { Icon: Users, tilt: 2.2, pin: 'bg-accent', className: 'hidden md:block' },
]
const PLUCK_MS = 6400

function SessionPrint({ spec, index, beat, reduce }) {
  const controls = useAnimation()
  const kick = index % 2 ? -5 : 5
  const swing = (extra = {}) => controls.start({ rotate: [spec.tilt + kick, spec.tilt], transition: { ...SOFT_SWING, ...extra } })

  useEffect(() => {
    if (!reduce && beat) swing({ delay: index * 0.32 })
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [beat])

  return (
    <motion.figure
      style={{ transformOrigin: '50% 0' }}
      initial={reduce ? { rotate: spec.tilt } : { opacity: 0, rotate: spec.tilt + kick }}
      whileInView={{ opacity: 1, rotate: spec.tilt }}
      viewport={{ once: true, margin: '-60px' }}
      transition={reduce ? undefined : { ...SOFT_SWING, delay: 0.1 + index * 0.08, opacity: { duration: 0.35, delay: 0.1 + index * 0.08 } }}
      animate={controls}
      tabIndex={-1}   // a tap handler makes the figure focusable, and the whole row is aria-hidden
      onTap={(e) => { if (!reduce && e?.pointerType !== 'mouse') swing() }}
      whileHover={reduce ? undefined : { rotate: 0, y: -6, scale: 1.025, transition: SOFT_STRAIGHTEN }}
      className={`group relative rounded-md bg-white p-1.5 shadow-float transition-shadow duration-300 hover:shadow-[0_14px_30px_rgba(13,33,55,0.16)] md:p-2 ${spec.className}`}
    >
      <span className={`absolute left-1/2 -top-2 z-10 h-3.5 w-3.5 -translate-x-1/2 rounded-full ${spec.pin} ${PIN_SHADOW}`} aria-hidden="true" />
      <div className="flex aspect-[4/3] items-center justify-center overflow-hidden rounded-sm bg-gradient-to-br from-primary-light to-primary-faint">
        <spec.Icon className="h-8 w-8 text-primary/55 transition-all duration-500 group-hover:scale-110 group-hover:text-primary/80 md:h-10 md:w-10" strokeWidth={1.5} aria-hidden="true" />
      </div>
      {/* the caption to come: a school, a year */}
      <div className="space-y-1.5 px-1 py-2.5 md:py-3.5" aria-hidden="true">
        <span className="mx-auto block h-2 w-3/4 rounded-full bg-tide-border" />
        <span className="mx-auto block h-1.5 w-2/5 rounded-full bg-tide-subtle" />
      </div>
    </motion.figure>
  )
}

function PlaceholderSessions() {
  const { past } = data
  const reduce = useReducedMotion()
  const rowRef = useRef(null)
  const inView = useInView(rowRef, { margin: '-80px' })
  const [beat, setBeat] = useState(0)

  useEffect(() => {
    // One beat, not a loop: motion that starts by itself must not go on past five seconds (WCAG 2.2.2).
    if (reduce || !inView || beat > 0) return undefined
    const id = setTimeout(() => setBeat(1), PLUCK_MS)
    return () => clearTimeout(id)
  }, [reduce, inView, beat])

  return (
    <section className="section-padding overflow-hidden border-t border-tide-border bg-tide-warm">
      <div className="max-w-5xl mx-auto text-center">
        <motion.div {...fadeUp()} className="mb-12 md:mb-16">
          <span className="mx-auto mb-5 block h-0.5 w-10 bg-accent" aria-hidden="true" />
          <span className="mb-4 inline-block rounded-full border border-accent-dark/40 bg-accent-faint px-3 py-1 font-body text-xs font-semibold uppercase tracking-widest text-accent-deeper">
            {comingSoon.badge}
          </span>
          <h2 className="mb-4 font-display text-3xl font-semibold leading-tight text-tide-text text-balance md:text-4xl lg:text-5xl">{past.title}</h2>
          <p className="mx-auto max-w-xl font-body text-lg leading-relaxed text-tide-muted">{past.body}</p>
        </motion.div>

        <div ref={rowRef} className="relative mx-auto max-w-4xl pt-2" aria-hidden="true">
          {/* the thread the prints hang from; it draws itself once */}
          <motion.span
            className="absolute -inset-x-3 top-[7px] h-0.5 bg-accent-dark/60"
            initial={reduce ? false : { clipPath: 'inset(0 100% 0 0)' }}
            whileInView={{ clipPath: 'inset(0 0% 0 0)' }}
            viewport={{ once: true, margin: '-60px' }}
            transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
          />
          <div className="relative grid grid-cols-3 gap-4 md:grid-cols-4 md:gap-8">
            {SESSION_PRINTS.map((p, i) => (
              <SessionPrint key={p.pin + i} spec={p} index={i} beat={beat} reduce={reduce} />
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

// ---- Past sessions, from the Sheet -------------------------------------------------------------------
// Built at build time from src/data/sheets/mcc-sessions.json (written only by the sync,
// scripts/sync-mcc-sessions.js). A heading with the section's figures (sessions, students, first year),
// then search (school / theme / names — every text field) + a Year filter with counts (the Publications
// toolbar pieces), removable chips, a results line, and one grid of cards, newest first,
// SESSIONS_PAGE_SIZE (6) per page — page links appear only beyond 6. Everything is kept in the address
// (?search=, ?year=, ?page=, ?session=), so a filtered view or an open session can be shared or reloaded.
// A card opens the session's window (SessionDialog).
function PastSessions({ sessions }) {
  const text = data.past
  const [params, setParams] = useSearchParams()
  const searchRef = useRef(null)
  const query = params.get('search') ?? ''
  const commitSearch = useCallback((q) => {
    setParams(prev => {
      const p = new URLSearchParams(prev)
      if (q.trim()) p.set('search', q)
      else p.delete('search')
      p.delete('page')
      return p
    }, { replace: true, preventScrollReset: true })
  }, [setParams])
  const [input, setInput] = useDebouncedSearch(query, commitSearch)
  if (sessions.length === 0) return <PlaceholderSessions />

  const update = (changes, { replace = false } = {}) => {
    const p = new URLSearchParams(params)
    for (const [k, v] of Object.entries(changes)) {
      if (v === null || v === undefined || v === '') p.delete(k)
      else p.set(k, String(v))
    }
    setParams(p, { replace, preventScrollReset: true })
  }

  // Figures: only those the Sheet gives.
  const studentsTotal = sessions.reduce((n, s) => n + (s.students ?? 0), 0)
  const years = [...new Set(sessions.map(sessionYear).filter(y => y !== null))].sort((a, b) => b - a)
  const stats = [
    withValue(sessions.length === 1 ? text.stats.sessionsOne : text.stats.sessions, 'n', sessions.length, 'text-tide-text'),
    studentsTotal > 0 && withValue(text.stats.students, 'n', studentsTotal.toLocaleString('en-IN'), 'text-tide-text'),
    years.length > 0 && withValue(text.stats.since, 'n', years.at(-1), 'text-tide-text'),
  ].filter(Boolean)

  // Filters: Year (options only for years that have sessions; counts follow the search).
  const yearParam = params.get('year') ?? ''
  const year = years.some(y => String(y) === yearParam) ? yearParam : ''
  const searched = sessions.filter(s => matchesSession(s, query))
  const shown = year ? searched.filter(s => String(sessionYear(s)) === year) : searched
  const options = years.map(y => ({ value: String(y), label: String(y), count: searched.filter(s => sessionYear(s) === y).length }))
  const pages = Math.max(1, Math.ceil(shown.length / SESSIONS_PAGE_SIZE))
  const page = Math.min(pages, Math.max(1, Math.floor(Number(params.get('page'))) || 1))
  const pageRows = shown.slice((page - 1) * SESSIONS_PAGE_SIZE, page * SESSIONS_PAGE_SIZE)
  const filtering = !!(year || query.trim())
  const chips = [
    query.trim() && { key: 'search', label: fill(text.searchChip, { q: query.trim() }), onRemove: () => setInput('') },
    year && { key: 'year', label: year, onRemove: () => update({ year: null, page: null }) },
  ].filter(Boolean)
  const clearAll = () => { setInput(''); update({ year: null, page: null, search: null }); searchRef.current?.focus() }

  // The open session: previous / next follow the list being looked at.
  const openId = params.get('session')
  const ring = shown.some(s => s.id === openId) ? shown : sessions
  const at = ring.findIndex(s => s.id === openId)
  const current = at === -1 ? null : ring[at]
  const go = (id) => update({ session: id }, { replace: !!openId && !!id })

  const from = shown.length ? (page - 1) * SESSIONS_PAGE_SIZE + 1 : 0
  const to = Math.min(page * SESSIONS_PAGE_SIZE, shown.length)
  const resultsLine = fill(shown.length === 1 ? text.resultsOne : text.results, { from, to, count: shown.length })
  const pageHref = (n) => {
    const p = new URLSearchParams(params)
    p.delete('session')
    if (n > 1) p.set('page', String(n))
    else p.delete('page')
    const q = p.toString()
    return { search: q ? '?' + q : '', hash: '#sessions' }
  }

  return (
    <section id="past-sessions" className="section-padding border-t border-tide-border bg-tide-warm">
      <div className="mx-auto max-w-6xl">
        <motion.header {...fadeUp()} className="mb-8 max-w-3xl md:mb-10">
          <p className="mb-3 flex items-center gap-3 font-body text-xs font-bold uppercase tracking-[0.18em] text-accent-deeper">
            <span aria-hidden="true" className="h-px w-8 bg-accent-deeper" />
            {text.eyebrow}
          </p>
          <h2 className="font-display text-3xl font-semibold leading-tight text-tide-text text-balance md:text-4xl lg:text-5xl">{text.title}</h2>
          <p className="mt-4 font-body text-base leading-relaxed text-tide-muted md:text-lg">{text.intro}</p>
          <ul className="mt-5 flex flex-wrap items-center gap-y-2 font-body text-sm text-tide-mutedOnLight md:text-base">
            {stats.map((node, i) => (
              <li key={i} className={i > 0 ? 'ml-4 border-l border-tide-border pl-4' : ''}>{node}</li>
            ))}
          </ul>
        </motion.header>

        <div role="search" className="rounded-2xl border border-tide-border bg-white p-4 shadow-card sm:p-5">
          <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
            <SearchBox value={input} onChange={setInput} inputRef={searchRef} labels={text.search} className="flex-1" />
            {years.length > 1 && (
              <FilterMenu
                label={text.yearLabel}
                value={year}
                onChange={(v) => update({ year: v || null, page: null })}
                allLabel={text.allYears}
                total={searched.length}
                options={options}
                align="right"
                className="sm:w-48"
              />
            )}
          </div>
          <ActiveFilters chips={chips} removeTemplate={text.removeFilter} clearAllLabel={text.clearAll} onClearAll={clearAll} className="mt-3" />
        </div>

        <p id="sessions" tabIndex={-1} role="status" aria-live="polite" className="mb-6 mt-6 font-body text-sm font-semibold text-tide-mutedOnLight focus:outline-none">
          {resultsLine}
        </p>

        {shown.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-tide-border bg-white/60 px-6 py-14 text-center">
            <p className="font-display text-xl text-tide-text">{text.noMatch}</p>
            {filtering && (
              <button type="button" onClick={clearAll} className="mt-5 inline-flex min-h-[44px] items-center rounded-full bg-primary-dark px-5 font-body text-sm font-semibold text-white focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2">
                {text.noMatchClear}
              </button>
            )}
          </div>
        ) : (
          <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 lg:gap-8">
            {pageRows.map((s, i) => <SessionCard key={s.id} session={s} text={text} index={i} onOpen={go} />)}
          </ul>
        )}

        <PublicationsPagination page={page} totalPages={pages} hrefFor={pageHref} labels={text.pagination} />
      </div>
      <SessionDialog
        session={current}
        prev={at > 0 ? ring[at - 1] : null}
        next={at !== -1 && at < ring.length - 1 ? ring[at + 1] : null}
        text={text}
        onClose={() => go(null)}
        onGo={go}
        position={at === -1 ? null : { at: at + 1, total: ring.length }}
      />
    </section>
  )
}

// `text` with its first `bold` phrase in bold (YAML body2 / body2Bold); a phrase not found → plain text.
function BoldPart({ text, bold }) {
  const at = bold ? text.indexOf(bold) : -1
  if (at < 0) return text
  return (
    <>
      {text.slice(0, at)}
      <strong className="font-bold">{bold}</strong>
      {text.slice(at + bold.length)}
    </>
  )
}

export default function OrganizeMCCx() {
  // An open session (?session=<id>) is never listed by search engines: it names student organisers.
  const [searchParams] = useSearchParams()
  const sessionOpen = searchParams.has('session')
  const sessions = sessionsInOrder(snapshot.resources)
  return (
    <>
      <SeoHead
        title={data.meta.seoTitle}
        description={data.meta.seoDescription}
        path="/education-for-harmony/mccx"
        noindex={sessionOpen}
        breadcrumbs={[
          { name: site.breadcrumbs.home, path: '/' },
          { name: site.breadcrumbs.educationForHarmony, path: '/education-for-harmony' },
          { name: data.meta.breadcrumbName, path: '/education-for-harmony/mccx' },
        ]}
      />
      <PageHero title={data.meta.title} subtitle={data.meta.tagline} />
      <WhatIs />
      <Steps />
      <PastSessions sessions={sessions} />
    </>
  )
}
