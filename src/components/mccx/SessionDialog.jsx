import { useCallback, useEffect, useRef, useState } from 'react'
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion'
import { CalendarDays, ChevronLeft, ChevronRight, GraduationCap, Landmark, Lightbulb, Users, X } from 'lucide-react'
import { useFocusTrap } from '../../hooks/useFocusTrap'
import { useModalBehavior } from '../../hooks/useModalBehavior'
import { getSessionPhoto } from '../../utils/mccSessionsPhotos'
import { formatPublicationDate } from '../../utils/publicationFilters'
import { sessionFormat, sessionHost, parseProjects } from '../../utils/mccSessions'

// One Past MCC Session, opened from the list (the address keeps ?session=<id>, so a session can be
// shared or reloaded; Escape / Back / the close button shut it and focus returns to the card).
// Same window as the Past SCF profiles (FellowProfile), fitted to a session:
//   a navy band on top — MCC/MCCx · date · students, the HOST (h2, the dialog's label, focused on
//   open), the full name as written in the Sheet, previous / "3 of 10" / next (also ← / →), close;
//   then, on wide screens, two columns:
//   - a LEFT RAIL that stays in view while the right column scrolls (sticky, its own scroll when it is
//     taller than the window): the PHOTO shown whole over a blurred copy of itself (never cropped), and
//     under it "Who took part" (H student organisers, I experts — owner decision 2026-12-09 to publish
//     both). So the people are visible at once, however long the proposals are (owner request 2026-12-10).
//     On a window at least 768 px wide and 600 px tall the window has ONE fixed height (it no longer
//     resizes between sessions) and the rail is split 50/50: the photo fills the top half (shown whole),
//     "Who took part" the bottom half (scrolls inside it if the names are long); without names the photo
//     takes the whole rail (owner request 2026-12-10). Shorter windows keep the stacked, sticky rail.
//   - the READING COLUMN: "About" (F) → "Student proposals" (J, one numbered card per council, the theme
//     as the card's title; two cards per row on large screens).
// Every part is optional and simply absent when empty. Phones: a full-screen sheet in the same order —
// photo, who took part, about, proposals — so the people come right after the photo.
// Moving between sessions slides in that direction; reduced motion: fades only. `text` = YAML `past`.

const fill = (t, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, () => String(v ?? '')), t ?? '')
const headingClass = 'flex items-center gap-2.5 font-display text-lg font-semibold text-tide-text'
const EMPHASIZED_DECEL = [0.05, 0.7, 0.1, 1]
const EMPHASIZED_ACCEL = [0.3, 0, 0.8, 0.15]
const tipBase = 'pointer-events-none absolute z-30 whitespace-nowrap rounded-lg bg-white px-2.5 py-1.5 font-body text-xs font-semibold text-tide-text opacity-0 shadow-float ring-1 ring-black/5 transition duration-150 peer-focus-visible:opacity-100 [@media(hover:hover)]:peer-hover:opacity-100'

function BandButton({ onClick, label, tip, children }) {
  return (
    <span className="relative flex">
      <button type="button" onClick={onClick ?? undefined} disabled={!onClick} aria-label={label}
        className="peer flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors duration-150 hover:bg-white/15 active:bg-white/25 disabled:cursor-default disabled:text-white/30 disabled:hover:bg-transparent">
        {children}
      </button>
      {tip && <span aria-hidden="true" className={`${tipBase} right-0 top-full mt-2`}>{tip}</span>}
    </span>
  )
}

function Photo({ session, photo, text }) {
  if (!photo) {
    return (
      <div aria-hidden="true" className="relative flex h-36 w-full flex-none items-center justify-center overflow-hidden bg-gradient-to-br from-navy to-primary-dark md:h-44 [@media(min-width:768px)_and_(min-height:600px)]:h-full">
        <span className="absolute -right-10 -top-10 h-40 w-40 rounded-full bg-white/10" />
        <span className="absolute -bottom-12 -left-10 h-44 w-44 rounded-full bg-white/5" />
        <Landmark className="relative h-14 w-14 text-white/70" strokeWidth={1.25} />
      </div>
    )
  }
  return (
    <div className="relative w-full flex-none bg-navy [@media(min-width:768px)_and_(min-height:600px)]:h-full [@media(min-width:768px)_and_(min-height:600px)]:min-h-0">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <img src={photo.src} alt="" className="absolute inset-0 h-full w-full scale-125 object-cover opacity-55 blur-2xl saturate-150" />
        <span className="absolute inset-0 bg-gradient-to-b from-navy/20 via-navy/30 to-navy/50" />
      </div>
      <div className="relative flex justify-center p-4 md:p-5 [@media(min-width:768px)_and_(min-height:600px)]:h-full [@media(min-width:768px)_and_(min-height:600px)]:items-center">
        <img
          src={photo.src}
          width={photo.width}
          height={photo.height}
          alt={fill(text.photoAlt, { name: session.name })}
          className="block h-auto max-h-[30vh] w-auto max-w-full rounded-2xl object-contain shadow-[0_18px_40px_-16px_rgba(0,0,0,0.6)] ring-1 ring-white/15 md:max-h-[min(15rem,32dvh)] [@media(min-width:768px)_and_(min-height:600px)]:max-h-full"
        />
      </div>
    </div>
  )
}

// "Who took part": one row per name column (icon, label, the names as typed).
function People({ people, heading }) {
  return (
    <section className="min-w-0 px-4 py-5 sm:px-8 md:px-5 [@media(min-width:768px)_and_(min-height:600px)]:min-h-0 [@media(min-width:768px)_and_(min-height:600px)]:overflow-y-auto [@media(min-width:768px)_and_(min-height:600px)]:overscroll-contain">
      <h3 className={headingClass}>
        <span aria-hidden="true" className="h-5 w-1 rounded-full bg-accent-dark" />
        {heading}
      </h3>
      <div className="mt-3 grid gap-4 sm:grid-cols-2 md:grid-cols-1">
        {people.map(([label, value, Icon]) => (
          <div key={label} className="flex min-w-0 gap-3">
            <span aria-hidden="true" className="flex h-8 w-8 flex-none items-center justify-center rounded-full bg-white text-accent-deeper ring-1 ring-black/5"><Icon className="h-4 w-4" /></span>
            <div className="min-w-0">
              <h4 className="font-body text-xs font-bold uppercase tracking-[0.12em] text-accent-deeper">{label}</h4>
              <p className="mt-1 break-words font-body text-sm leading-relaxed text-tide-text">{value}</p>
            </div>
          </div>
        ))}
      </div>
    </section>
  )
}

// `position` (optional) = { at, total } — where this session is in the list being looked at.
export default function SessionDialog({ session, prev, next, text, onClose, onGo, position }) {
  const t = text.dialog
  const reduce = useReducedMotion()
  const open = !!session
  const ref = useFocusTrap(open)
  const headingRef = useRef(null)
  const bodyRef = useRef(null)
  // The left rail is sticky inside the scrolling body; it may be at most as tall as the body's visible
  // height (then it scrolls on its own). That height depends on the window and the header, so measure it.
  useEffect(() => {
    const el = bodyRef.current
    if (!open || !el || typeof ResizeObserver === 'undefined') return undefined
    const set = () => el.style.setProperty('--mcc-body-h', `${el.clientHeight}px`)
    set()
    const ro = new ResizeObserver(set)
    ro.observe(el)
    return () => ro.disconnect()
  }, [open])
  const [dir, setDir] = useState(0)
  const go = useCallback((target, d) => { if (target) { setDir(d); onGo(target.id) } }, [onGo])
  const onKey = useCallback((e) => {
    if (e.key === 'ArrowLeft') go(prev, -1)
    if (e.key === 'ArrowRight') go(next, 1)
  }, [prev, next, go])
  useModalBehavior({ active: open ? session.id : null, onClose, onKeyExtra: onKey })

  // Start on the heading (what the window is about), not on a button whose tooltip would pop up.
  useEffect(() => { if (open) headingRef.current?.focus({ preventScroll: true }) }, [open])
  // At the first / last session the button just used becomes disabled and drops focus: keep it inside.
  const id = session?.id
  useEffect(() => {
    const el = document.activeElement
    if (id && ref.current && (!ref.current.contains(el) || el?.disabled)) headingRef.current?.focus({ preventScroll: true })
  }, [id, prev, next, ref])

  const titleId = 'mcc-session-title'
  const photo = session ? getSessionPhoto(session.id) : null
  const projects = session ? parseProjects(session.projects) : []
  const people = session ? [[t.organisersLabel, session.organisers, GraduationCap], [t.expertsLabel, session.experts, Lightbulb]].filter(p => p[1]) : []
  const date = session ? formatPublicationDate(session.date) : null
  const format = session ? sessionFormat(session.name) : null
  const host = session ? sessionHost(session.name) : ''
  const hostLabel = (s) => (s ? sessionHost(s.name) : '')

  const sheet = reduce
    ? { initial: { opacity: 0 }, animate: { opacity: 1, transition: { duration: 0.2 } }, exit: { opacity: 0, transition: { duration: 0.15 } } }
    : {
        initial: { opacity: 0, y: 32, scale: 0.98 },
        animate: { opacity: 1, y: 0, scale: 1, transition: { duration: 0.42, ease: EMPHASIZED_DECEL } },
        exit: { opacity: 0, y: 16, scale: 0.99, transition: { duration: 0.2, ease: EMPHASIZED_ACCEL } },
      }
  const axis = {
    initial: (d) => (reduce ? { opacity: 0 } : { opacity: 0, x: d * 28 }),
    animate: { opacity: 1, x: 0, transition: { duration: reduce ? 0.15 : 0.3, ease: EMPHASIZED_DECEL } },
    exit: (d) => (reduce ? { opacity: 0, transition: { duration: 0.1 } } : { opacity: 0, x: d * -28, transition: { duration: 0.14, ease: EMPHASIZED_ACCEL } }),
  }

  return (
    <AnimatePresence>
      {open && (
        <motion.div key="backdrop" className="fixed inset-0 z-[90] flex items-end justify-center bg-navy/70 backdrop-blur-sm sm:items-center sm:p-4"
          initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: 0.25 }} onClick={onClose}>
          <motion.div
            ref={ref}
            role="dialog"
            aria-modal="true"
            aria-labelledby={titleId}
            {...sheet}
            onClick={(e) => e.stopPropagation()}
            className="relative flex h-[100dvh] w-full max-w-5xl flex-col overflow-hidden bg-white shadow-2xl sm:h-auto sm:max-h-[calc(100dvh-2rem)] sm:rounded-[28px] [@media(min-width:768px)_and_(min-height:600px)]:h-[min(46rem,calc(100dvh-2rem))]"
          >
            <header className="relative grid flex-none grid-cols-[minmax(0,1fr)_auto] items-start gap-x-4 overflow-hidden bg-navy px-4 pb-5 pt-3 text-white sm:px-8 md:pt-4 lg:px-10">
              <span aria-hidden="true" className="pointer-events-none absolute inset-0 bg-[radial-gradient(120%_140%_at_100%_0%,rgba(46,133,199,0.38),transparent_55%)]" />
              <p className="relative col-start-1 row-start-1 flex min-w-0 flex-wrap items-center gap-x-3 gap-y-1 self-center font-body text-xs font-semibold text-white/80 md:mt-1.5 md:self-start">
                {format && <span className="rounded-full bg-accent px-2 py-0.5 text-[11px] font-bold tracking-[0.08em] text-navy">{format}</span>}
                {date && (
                  <span className="inline-flex items-center gap-1.5">
                    <CalendarDays className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    <time dateTime={session.date}>{date}</time>
                  </span>
                )}
                {session.students && (
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-3.5 w-3.5 text-accent" aria-hidden="true" />
                    {fill(text.studentsLabel, { n: session.students })}
                  </span>
                )}
              </p>
              <div className="relative col-start-2 row-start-1 flex items-center gap-2 md:row-span-3">
                <nav aria-label={t.navLabel} className="flex flex-none items-center rounded-full bg-white/10 p-0.5 ring-1 ring-white/10">
                  <BandButton onClick={prev ? () => go(prev, -1) : null} label={prev ? `${t.prev}: ${hostLabel(prev)}` : t.prev} tip={hostLabel(prev)}>
                    <ChevronLeft className="h-5 w-5" aria-hidden="true" />
                  </BandButton>
                  {position && position.total > 1 && (
                    <span className="hidden min-w-[3.25rem] px-1 text-center font-body text-xs font-semibold tabular-nums text-white/80 sm:inline">
                      {fill(t.position, { at: position.at, total: position.total })}
                    </span>
                  )}
                  <BandButton onClick={next ? () => go(next, 1) : null} label={next ? `${t.next}: ${hostLabel(next)}` : t.next} tip={hostLabel(next)}>
                    <ChevronRight className="h-5 w-5" aria-hidden="true" />
                  </BandButton>
                </nav>
                <BandButton onClick={onClose} label={t.close}><X className="h-5 w-5" aria-hidden="true" /></BandButton>
              </div>
              <h2 id={titleId} ref={headingRef} tabIndex={-1} className="relative col-span-2 row-start-2 mt-2 font-display text-[1.75rem] font-semibold leading-tight outline-none focus-visible:shadow-none focus-visible:outline-none sm:text-3xl md:col-span-1">
                <AnimatePresence mode="wait" initial={false} custom={dir}>
                  <motion.span key={session.id} custom={dir} variants={axis} initial="initial" animate="animate" exit="exit" className="block">
                    {host}
                  </motion.span>
                </AnimatePresence>
              </h2>
              {host !== session.name && (
                <p className="relative col-span-2 row-start-3 mt-1 font-body text-sm text-white/70 md:col-span-1">{session.name}</p>
              )}
            </header>

            <div ref={bodyRef} className="min-h-0 flex-1 overflow-y-auto overflow-x-hidden overscroll-contain">
              <AnimatePresence mode="wait" initial={false} custom={dir}>
                <motion.div key={session.id} custom={dir} variants={axis} initial="initial" animate="animate" exit="exit"
                  className="md:grid md:min-h-full md:grid-cols-[18rem_minmax(0,1fr)] lg:grid-cols-[20rem_minmax(0,1fr)]">
                  {/* Left rail: the cell stretches (its colour fills the column), the inner part sticks. */}
                  <div className="bg-tide-warm md:border-r md:border-tide-border">
                    <div className={`flex flex-col md:sticky md:top-0 md:max-h-[var(--mcc-body-h,none)] md:overflow-y-auto md:overscroll-contain [@media(min-width:768px)_and_(min-height:600px)]:grid [@media(min-width:768px)_and_(min-height:600px)]:h-[var(--mcc-body-h,auto)] [@media(min-width:768px)_and_(min-height:600px)]:overflow-hidden ${people.length > 0 ? '[@media(min-width:768px)_and_(min-height:600px)]:grid-rows-2' : '[@media(min-width:768px)_and_(min-height:600px)]:grid-rows-1'}`}>
                      <Photo session={session} photo={photo} text={text} />
                      {people.length > 0 && <People people={people} heading={t.peopleHeading} />}
                    </div>
                  </div>

                  <div className="flex min-w-0 flex-col gap-7 px-4 py-6 sm:px-8 lg:px-10">
                    {session.description && (
                      <section className="min-w-0">
                        <h3 className={headingClass}>
                          <span aria-hidden="true" className="h-5 w-1 rounded-full bg-primary" />
                          {t.aboutHeading}
                        </h3>
                        <p className="mt-2 max-w-[70ch] font-body text-[0.9375rem] leading-[1.65] text-tide-text/85">{session.description}</p>
                      </section>
                    )}

                    {projects.length > 0 && (
                      <section className="min-w-0">
                        <h3 className={headingClass}>
                          <span aria-hidden="true" className="h-5 w-1 rounded-full bg-accent-dark" />
                          {t.projectsHeading}
                        </h3>
                        {projects.length > 1 ? (
                          <ol className="mt-3 grid gap-3 lg:grid-cols-2">
                            {projects.map((p, i) => (
                              <li key={i} className="relative flex min-w-0 gap-3 rounded-2xl bg-white p-4 shadow-card ring-1 ring-tide-border">
                                <span aria-hidden="true" className="flex h-7 w-7 flex-none items-center justify-center rounded-full bg-primary-faint font-body text-xs font-bold tabular-nums text-primary-dark ring-1 ring-primary/15">{i + 1}</span>
                                <div className="min-w-0">
                                  {p.theme && <h4 className="font-body text-sm font-bold leading-snug text-tide-text">{p.theme}</h4>}
                                  <p className={`${p.theme ? 'mt-1' : ''} break-words font-body text-sm leading-[1.6] text-tide-text/85`}>{p.text}</p>
                                </div>
                              </li>
                            ))}
                          </ol>
                        ) : (
                          // One entry (plain text, or "To be updated"): a paragraph, no card or number.
                          <div className="mt-2 max-w-[70ch]">
                            {projects[0].theme && <h4 className="font-body text-sm font-bold leading-snug text-tide-text">{projects[0].theme}</h4>}
                            <p className="mt-0.5 font-body text-[0.9375rem] leading-[1.65] text-tide-text/85">{projects[0].text}</p>
                          </div>
                        )}
                      </section>
                    )}

                    {!session.description && projects.length === 0 && people.length === 0 && (
                      <p className="font-display text-lg italic text-tide-mutedOnLight">{t.empty}</p>
                    )}
                  </div>
                </motion.div>
              </AnimatePresence>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  )
}
