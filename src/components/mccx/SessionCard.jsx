import { motion } from 'framer-motion'
import { ArrowRight, CalendarDays, Landmark, Users } from 'lucide-react'
import TiltGlare from '../ui/TiltGlare'
import { tiltProps } from '../../utils/tilt'
import { REVEAL, EASE_OUT, revealDelay } from '../../utils/motionPresets'
import { getSessionPhoto } from '../../utils/mccSessionsPhotos'
import { formatPublicationDate } from '../../utils/publicationFilters'
import { sessionFormat, sessionHost, sessionThemes } from '../../utils/mccSessions'
import { CARD_THEMES } from '../../config/mccSessions'

// One Past MCC Session in the list: the photo (4:3, the event leads) with the MCC / MCCx badge, then
// the date and the number of students, the HOST as the card's heading (the name without "MCCx" and the
// year — both are shown elsewhere on the card), the one-line description (3 lines at most), up to
// CARD_THEMES theme tags read from "Key project details", and one "View session" cue (YAML past.cta).
// Opening the session: a click anywhere on the card, or the heading's button with the keyboard.
// Site tilt + glare + lift. `text` = the page YAML's `past` block; `onOpen(id)` opens the session.

const TILT = tiltProps(7, 6)
const fill = (t, vars) => Object.entries(vars).reduce((s, [k, v]) => s.replace(`{${k}}`, () => String(v ?? '')), t ?? '')

export default function SessionCard({ session, text, index = 0, onOpen }) {
  const photo = getSessionPhoto(session.id)
  const format = sessionFormat(session.name)
  const host = sessionHost(session.name)
  const date = formatPublicationDate(session.date)
  const themes = sessionThemes(session)
  const shownThemes = themes.slice(0, CARD_THEMES)
  // The heading's own button already opens the session; don't open it twice. Focus the button first,
  // so closing the session returns focus to this card (the focus trap restores what was focused).
  const openFromCard = (e) => {
    if (e.target.closest('button')) return
    e.currentTarget.querySelector('h3 button')?.focus({ preventScroll: true })
    onOpen(session.id)
  }

  return (
    <motion.li
      initial={{ opacity: 0, y: REVEAL.y }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: REVEAL.margin }}
      transition={{ duration: REVEAL.duration, delay: revealDelay(index % 3), ease: EASE_OUT }}
      {...TILT}
      className="group"
    >
      <article onClick={openFromCard} className="tilt-3d tilt-lift relative flex h-full cursor-pointer flex-col overflow-hidden rounded-[1.25rem] border border-tide-border bg-white shadow-card hover:shadow-card-hover has-[:focus-visible]:shadow-card-hover">
        <TiltGlare />
        <div className="relative aspect-[4/3] overflow-hidden bg-primary-faint">
          {photo ? (
            <img
              src={photo.src}
              width={photo.width}
              height={photo.height}
              alt=""
              loading="lazy"
              decoding="async"
              className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-[1.03]"
            />
          ) : (
            <div aria-hidden="true" className="flex h-full w-full items-center justify-center bg-gradient-to-br from-navy to-primary-dark">
              <span className="absolute -right-10 -top-10 h-36 w-36 rounded-full bg-white/10" />
              <span className="absolute -bottom-12 -left-10 h-40 w-40 rounded-full bg-white/5" />
              <Landmark className="relative h-14 w-14 text-white/70" strokeWidth={1.25} />
            </div>
          )}
          {format && (
            <span className="pointer-events-none absolute left-3 top-3 rounded-full bg-navy/85 px-2.5 py-1 font-body text-[11px] font-bold tracking-[0.08em] text-white shadow-sm backdrop-blur">
              {format}
            </span>
          )}
        </div>

        <div className="flex flex-1 flex-col px-5 pb-5 pt-4">
          {(date || session.students) && (
            <p className="flex flex-wrap items-center gap-x-4 gap-y-1 font-body text-xs font-semibold text-tide-mutedOnLight">
              {date && (
                <span className="inline-flex items-center gap-1.5">
                  <CalendarDays className="h-3.5 w-3.5 text-accent-deeper" aria-hidden="true" />
                  <time dateTime={session.date}>{date}</time>
                </span>
              )}
              {session.students && (
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-accent-deeper" aria-hidden="true" />
                  {fill(text.studentsLabel, { n: session.students })}
                </span>
              )}
            </p>
          )}
          <h3 className="mt-2 font-display text-xl font-semibold leading-snug text-tide-text">
            <button
              type="button"
              onClick={() => onOpen(session.id)}
              aria-label={fill(text.openLabel, { name: host })}
              className="line-clamp-2 rounded text-left focus:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2 group-hover:text-primary-dark"
            >
              {host}
            </button>
          </h3>
          {session.description && (
            <p className="mt-2 line-clamp-3 font-body text-sm leading-relaxed text-tide-muted">{session.description}</p>
          )}
          {shownThemes.length > 0 && (
            <ul className="mt-4 flex flex-wrap gap-1.5">
              {shownThemes.map(t => (
                <li key={t} className="max-w-full truncate rounded-full bg-primary-faint px-2.5 py-1 font-body text-xs font-semibold text-primary-dark ring-1 ring-primary/10">{t}</li>
              ))}
              {themes.length > shownThemes.length && (
                <li className="rounded-full px-1.5 py-1 font-body text-xs font-semibold text-tide-mutedOnLight">{fill(text.moreThemes, { more: themes.length - shownThemes.length })}</li>
              )}
            </ul>
          )}
          <span aria-hidden="true" className="mt-auto inline-flex min-h-9 items-center gap-1.5 self-start pt-5 font-body text-sm font-semibold text-primary-dark">
            <span className="border-b border-transparent transition-colors duration-300 group-hover:border-primary-dark">{text.cta}</span>
            <ArrowRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5" />
          </span>
        </div>
      </article>
    </motion.li>
  )
}
