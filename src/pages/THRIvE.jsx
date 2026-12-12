import { useEffect, useId, useRef, useState } from 'react'
import { motion, useInView, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import {
  Microscope, BookOpen, TrendingUp, Lightbulb, Link2, Network, Users, ArrowRight,
  Landmark, HandHeart, Presentation, Blocks, Scale, MessagesSquare, Sprout, School,
} from 'lucide-react'
import SeoHead from '../components/ui/SeoHead'
import Button from '../components/ui/Button'
import { safeHttpUrl } from '../utils/safeUrl'
import PageHero from '../components/ui/PageHero'
import SectionHeader from '../components/ui/SectionHeader'
import ArchPortrait from '../components/ui/ArchPortrait'
import data from '../data/thrive.json'
import site from '../data/site.json'
import { imgSrc } from '../utils/imgSrc'
import { fadeUp } from '../utils/motionPresets'

const ICONS = {
  BookOpen,
  Microscope,
  TrendingUp,
  Lightbulb,
  Link2,
  Network,
  Users,
}

/* Research Foci pictures (YAML about.foci.items[].iconKey). */
const FOCUS_ICONS = { Landmark, HandHeart, Presentation, Blocks, Scale, MessagesSquare, Sprout, School }

/* ── The About statement: the page's key message (stakeholder feedback 2026-12-12: "the most
   important aspect on this page" must stand out). The text is the YAML `body` word for word.
   `highlight` (one phrase or a list, each copied exactly from `body`; a phrase not found is skipped)
   is underlined by hand: one freehand amber stroke per line a phrase occupies, measured in the
   browser (getClientRects; again on resize and once fonts load). Each stroke is a filled shape like
   a marker's — thin where the pen lands, fuller in the middle, tapering off — on a line that drifts
   and wavers a little (new each visit). Its left end is fixed and it is revealed towards the right
   (a clip that grows), the way a hand draws. Once most of the statement is on screen the strokes
   follow each other in reading order: longer lines take longer, each starts and ends gently, the
   pen lifts briefly between lines and a little longer between phrases. Once per visit.
   "Reduce motion": the strokes are simply there. ── */
const PEN = {
  start: 0.4, // s after the statement is on screen
  speed: 460, // px per second while drawing
  minDur: 0.55,
  maxDur: 1.3,
  lineLift: 0.16, // s between two lines of one phrase
  phraseLift: 0.4, // s between phrases
  ease: [0.42, 0.05, 0.28, 1],
  height: 18, // px box the stroke lives in
}

// A seeded random source, so a stroke keeps its shape across re-measures (resize).
const seeded = (seed) => {
  let k = 0
  return () => { k += 1; const v = Math.sin((seed * 1000 + k) * 12.9898) * 43758.5453; return v - Math.floor(v) }
}

// The freehand stroke `w` px long as a filled outline: a centre line that drifts (slope) and wavers
// (two slow waves + a little jitter), with a pen-pressure width profile.
function penShape(w, seed) {
  const r = seeded(seed)
  const step = 6
  const n = Math.max(4, Math.round(w / step))
  const slope = (r() * 2 - 1) * Math.min(3, w / 120)
  const a1 = 0.9 + r() * 1.1, f1 = (Math.PI * 2) / (w * (0.7 + r() * 0.6)), p1 = r() * 6
  const a2 = 0.3 + r() * 0.5, f2 = (Math.PI * 2) / (60 + r() * 60), p2 = r() * 6
  const top = [], bottom = []
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const x = 2 + t * (w - 4)
    const y = 10 + slope * (t - 0.5) + a1 * Math.sin(f1 * x + p1) + a2 * Math.sin(f2 * x + p2) + (r() - 0.5) * 0.35 - (t > 0.9 ? (t - 0.9) * 12 : 0)
    // pressure: lands thin, fills out, tapers to a light tail
    const half = 0.6 + 1.9 * Math.sin(Math.PI * Math.min(1, t * 1.15)) ** 0.6 * (1 - 0.35 * t)
    top.push([x, y - half])
    bottom.push([x, y + half])
  }
  const pts = [...top, ...bottom.reverse()]
  return `M${pts.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join(' L')} Z`
}

// Each line's shape, drawing time and start time, in reading order.
function penStrokes(lines, seeds) {
  const out = []
  let t = PEN.start
  lines.forEach((l, i) => {
    if (i > 0) t += l.phrase !== lines[i - 1].phrase ? PEN.phraseLift : PEN.lineLift
    const dur = Math.min(PEN.maxDur, Math.max(PEN.minDur, l.w / PEN.speed))
    out.push({ l, d: penShape(l.w, seeds[i % seeds.length]), dur, delay: t })
    t += dur
  })
  return out
}

// The body cut into plain runs and highlighted runs (phrases in reading order, no overlaps).
function splitHighlights(body, highlight) {
  const wanted = (Array.isArray(highlight) ? highlight : [highlight]).filter((h) => typeof h === 'string' && h)
  const found = wanted
    .map((h) => ({ h, at: body.indexOf(h) }))
    .filter((x) => x.at >= 0)
    .sort((a, b) => a.at - b.at)
  const parts = []
  let pos = 0
  found.forEach(({ h, at }) => {
    if (at < pos) return
    if (at > pos) parts.push({ text: body.slice(pos, at) })
    parts.push({ text: h, mark: true })
    pos = at + h.length
  })
  if (pos < body.length) parts.push({ text: body.slice(pos) })
  return parts
}

function AboutStatement({ body, highlight, className }) {
  const boxRef = useRef(null)
  const id = useId()
  const reduce = useReducedMotion()
  // "On screen" = most of the statement visible, so the reader sees the strokes being drawn.
  const drawn = useInView(boxRef, { once: true, amount: 0.7 })
  const [lines, setLines] = useState([])
  const [seeds] = useState(() => Array.from({ length: 12 }, () => Math.random()))
  const parts = splitHighlights(body, highlight)
  const key = parts.map((p) => (p.mark ? p.text : '')).join('|')

  useEffect(() => {
    const box = boxRef.current
    if (!box) return undefined
    const measure = () => {
      const b = box.getBoundingClientRect()
      const out = []
      box.querySelectorAll('[data-pen]').forEach((el, phrase) => {
        const size = parseFloat(getComputedStyle(el).fontSize) || 24
        Array.from(el.getClientRects())
          .filter((r) => r.width > 4)
          .forEach((r) => out.push({ phrase, x: r.left - b.left, y: r.bottom - b.top - size * 0.34, w: r.width }))
      })
      setLines(out)
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(box)
    document.fonts?.ready.then(measure)
    return () => ro.disconnect()
  }, [key])

  const strokes = penStrokes(lines, seeds)
  return (
    <p ref={boxRef} className={`relative ${className}`}>
      {parts.map((p, i) => (p.mark
        ? <span key={i} data-pen="" className="text-primary-dark">{p.text}</span>
        : <span key={i}>{p.text}</span>))}
      {strokes.map(({ l, d, dur, delay }, i) => {
        const clip = `${id}-pen-${i}`
        const show = drawn || reduce
        return (
          <svg
            key={i}
            aria-hidden="true"
            width={l.w}
            height={PEN.height}
            viewBox={`0 0 ${l.w} ${PEN.height}`}
            className="pointer-events-none absolute overflow-visible text-accent"
            style={{ left: l.x, top: l.y }}
          >
            <defs>
              <clipPath id={clip}>
                {/* Fixed at the left; grows to the right as the pen moves. */}
                <motion.rect
                  x="-4"
                  y="-6"
                  height={PEN.height + 12}
                  initial={{ width: reduce ? l.w + 8 : 0 }}
                  animate={{ width: show ? l.w + 8 : 0 }}
                  transition={reduce ? { duration: 0 } : { duration: dur, delay, ease: PEN.ease }}
                />
              </clipPath>
            </defs>
            <path d={d} fill="currentColor" fillOpacity="0.9" clipPath={`url(#${clip})`} />
          </svg>
        )
      })}
    </p>
  )
}

/* ── Research Foci: six keywords, each with a small contextual picture. Deliberately smaller and
   quieter than "Core Principles" below (no descriptions, only a subtle hover — they aren't links). ── */
function ResearchFoci({ foci }) {
  if (!foci?.items?.length) return null
  return (
    // A light blue panel makes the block one unit under the statement; the heading is clearly
    // larger than the cards (serif, brand blue, amber bar) and the labels are lighter, so it leads.
    <div data-foci="" className="relative mx-auto mt-14 max-w-5xl rounded-[2rem] bg-primary-faint/70 px-4 py-10 backdrop-blur-[2px] ring-1 ring-primary/10 sm:px-8 md:mt-16 md:py-12">
      <motion.div {...fadeUp()} className="text-center">
        <h3 className="font-display text-2xl font-bold leading-tight text-primary-dark md:text-[2rem]">{foci.title}</h3>
        <div className="mx-auto mt-3 h-1 w-10 rounded-full bg-accent" aria-hidden="true" />
      </motion.div>
      <ul className="mt-8 grid gap-3 sm:grid-cols-2 lg:grid-cols-3 md:mt-10 md:gap-4">
        {foci.items.map((f, i) => {
          const Icon = FOCUS_ICONS[f.iconKey] || BookOpen
          return (
            // Subtle hover (owner request 2026-12-12: minimal, not the site's tilt): the blue-tinted
            // border deepens, the card lifts 2px with a softer shadow and the icon disc fills blue.
            // The card is an inner div because the reveal sets an inline transform on the <li>.
            <motion.li key={f.label} {...fadeUp(i * 0.06)} className="group">
              <div className="flex h-full items-center gap-4 rounded-2xl border border-primary/20 bg-white px-4 py-4 text-left shadow-sm transition-[border-color,box-shadow,transform] duration-300 ease-out group-hover:border-primary/50 group-hover:shadow-[0_10px_24px_-12px_rgba(21,83,138,0.35)] motion-safe:group-hover:-translate-y-0.5">
                <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-primary-faint text-primary-dark ring-1 ring-primary/15 transition-colors duration-300 ease-out group-hover:bg-primary-dark group-hover:text-white group-hover:ring-primary-dark">
                  <Icon className="h-6 w-6" strokeWidth={1.75} aria-hidden="true" />
                </span>
                <span className="font-body text-[0.9375rem] font-medium leading-snug text-tide-text">{f.label}</span>
              </div>
            </motion.li>
          )
        })}
      </ul>
    </div>
  )
}

/* ── About backdrop: two soft colour glows (brand blue, amber), each a radial gradient that fades
   to fully transparent plus a blur, so neither has an edge. When the section comes into view
   (owner request 2026-12-12) they move once, each on its own clock, like things in the real world:
   - the blue glow glides sideways from 70% of the section's width to its right edge, easing out;
   - the amber glow falls like a slow-motion cotton ball from the top of Research Foci to the bottom
     of the section: it reaches a gentle, steady speed and sways a little from side to side as it
     drops, then lands softly;
   - both breathe (grow / shrink and brighten / dim, at different rates) while moving.
   Then they rest for good. Everything ends within 5 s (WCAG 2.2.2: motion that starts by itself).
   Distances are measured from the section (again on resize). "Reduce motion": the glows are simply
   placed where they end. Decorative: hidden from screen readers. ── */
const GLOW = {
  blue: { from: 0.7, duration: 4.4, delay: 0, ease: [0.4, 0.05, 0.3, 1] }, // from 70% of the width to the right edge
  amber: { left: 0, duration: 4.6, delay: 0.3, ease: [0.35, 0.12, 0.6, 1], sway: [0, -34, 26, -14, 6] }, // left: 0 = centred on the section's left edge, falling beside Research Foci, not behind it (owner 2026-12-12); sway in px
  breathe: {
    blue: { scale: [0.9, 1.16, 0.96, 1.1, 1], opacity: [0, 1, 0.7, 1, 0.9], duration: 4.4 },
    amber: { scale: [0.88, 1.14, 0.94, 1.08, 1], opacity: [0, 1, 0.75, 1, 0.9], duration: 4.6 },
  },
}
const BREATHE_TIMES = [0, 0.25, 0.5, 0.75, 1]

function AboutBackdrop({ sectionRef }) {
  const reduce = useReducedMotion()
  const go = useInView(sectionRef, { once: true, amount: 0.25 })
  const [box, setBox] = useState(null) // the section's size and where Research Foci starts, in px

  useEffect(() => {
    const section = sectionRef.current
    if (!section) return undefined
    const measure = () => {
      const foci = section.querySelector('[data-foci]')
      setBox({ w: section.offsetWidth, h: section.offsetHeight, fociTop: foci ? foci.offsetTop : section.offsetHeight * 0.45 })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(section)
    return () => ro.disconnect()
  }, [sectionRef])

  if (!box) return null
  const b = GLOW.blue, a = GLOW.amber
  const bb = GLOW.breathe.blue, ab = GLOW.breathe.amber
  const glide = box.w * (1 - b.from) // px from 70% to the right edge
  const drop = box.h - box.fociTop // px from the top of Research Foci to the bottom
  const breathe = (x, delay) => ({ duration: x.duration, delay, ease: 'easeInOut', times: BREATHE_TIMES })
  // Where each glow waits before it moves ("Reduce motion": where it ends, and it stays there).
  const blueStart = reduce ? { x: glide, scale: 1, opacity: 0.9 } : { x: 0, scale: bb.scale[0], opacity: 0 }
  const amberStart = reduce ? { y: drop, x: a.sway[4], scale: 1, opacity: 0.9 } : { y: 0, x: 0, scale: ab.scale[0], opacity: 0 }
  // The anchors are placed by plain layout (left/top + centring); only transforms move.
  return (
    <>
      <div aria-hidden="true" className="pointer-events-none absolute top-0 -translate-x-1/2 -translate-y-1/3" style={{ left: `${b.from * 100}%` }}>
        <motion.div
          className="h-[26rem] w-[32rem] rounded-full blur-2xl md:h-[34rem] md:w-[42rem] bg-[radial-gradient(closest-side,theme(colors.primary.DEFAULT/22%),transparent)]"
          initial={blueStart}
          animate={reduce ? blueStart : go ? { x: glide, scale: bb.scale, opacity: bb.opacity } : blueStart}
          transition={{
            x: { duration: b.duration, delay: b.delay, ease: b.ease },
            scale: breathe(bb, b.delay),
            opacity: breathe(bb, b.delay),
          }}
        />
      </div>
      <div aria-hidden="true" className="pointer-events-none absolute -translate-x-1/2 -translate-y-1/2" style={{ left: `${a.left * 100}%`, top: box.fociTop }}>
        <motion.div
          className="h-[22rem] w-[24rem] rounded-full blur-2xl md:h-[28rem] md:w-[30rem] bg-[radial-gradient(closest-side,theme(colors.accent.DEFAULT/26%),transparent)]"
          initial={amberStart}
          animate={reduce ? amberStart : go ? { y: drop, x: a.sway, scale: ab.scale, opacity: ab.opacity } : amberStart}
          transition={{
            y: { duration: a.duration, delay: a.delay, ease: a.ease },
            x: { duration: a.duration * 0.95, delay: a.delay, ease: 'easeInOut', times: [0, 0.22, 0.48, 0.74, 1] },
            scale: breathe(ab, a.delay),
            opacity: breathe(ab, a.delay),
          }}
        />
      </div>
    </>
  )
}

const AREA_ID = i => `area-${i + 1}`
const pad = i => String(i + 1).padStart(2, '0')

/* ── "Read more" under a research area. YAML readMoreUrl: a page of this site ("/…", in-app
   link) or an http(s) address (new tab, through safeHttpUrl); empty or anything else → no button.
   aria-label names the area, so four "Read more" buttons are still told apart. ── */
function ReadMore({ url, label, aria }) {
  const internal = typeof url === 'string' && url.startsWith('/') && !url.startsWith('//')
  const external = internal ? null : safeHttpUrl(url)
  if (!internal && !external) return null
  const content = (
    <>
      {label}
      <ArrowRight className="h-4 w-4 transition-transform duration-200 ease-out group-hover/rm:translate-x-1" aria-hidden="true" />
    </>
  )
  return (
    <div className="pt-2">
      {internal
        ? <Button to={url} variant="secondary" aria-label={aria} className="group/rm">{content}</Button>
        : <Button href={external} external variant="secondary" aria-label={aria} className="group/rm">{content}</Button>}
    </div>
  )
}

/* ── One research area: its own full-width band, numeral, organic photo with gentle parallax ── */
function ResearchArea({ area, index, readMore }) {
  const ref = useRef(null)
  const reduce = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start end', 'end start'] })
  const imgY = useTransform(scrollYProgress, [0, 1], ['-6%', '6%'])
  const tinted = index % 2 === 1

  return (
    <section
      ref={ref}
      id={AREA_ID(index)}
      className={`px-4 py-16 md:px-8 md:py-24 lg:px-16 ${tinted ? 'bg-white' : 'bg-tide-bg'}`}
    >
      <div className="mx-auto grid max-w-5xl gap-10 lg:grid-cols-2 lg:gap-16">
        <motion.div {...fadeUp()} className="self-start lg:sticky lg:top-40">
          <span className="block font-display text-6xl font-semibold leading-none text-primary/20" aria-hidden="true" data-a11y-decorative>{pad(index)}</span>
          <h3 className="mt-3 font-display text-2xl font-semibold leading-snug text-tide-text md:text-3xl">{area.title}</h3>
          <div className="mt-4 mb-5 h-1 w-12 rounded-full bg-accent" aria-hidden="true" />
          <p className="font-body text-lg leading-relaxed text-primary-dark">{area.overview}</p>
          <div className="relative mt-8">
            <div className="absolute -bottom-3 -right-3 h-3/4 w-3/4 rounded-[2.5rem] bg-primary-light" aria-hidden="true" />
            <div className="relative aspect-[16/10] overflow-hidden rounded-tl-[3rem] rounded-br-[3rem] rounded-tr-2xl rounded-bl-2xl border border-tide-border bg-primary-light">
              <motion.img
                src={imgSrc(area.photo)}
                alt={area.title}
                loading="lazy"
                decoding="async"
                style={reduce ? undefined : { y: imgY, scale: 1.14 }}
                className="absolute inset-0 h-full w-full object-cover"
              />
            </div>
          </div>
        </motion.div>
        <motion.div {...fadeUp(0.1)} className="space-y-5 lg:pt-[4.5rem]">
          {area.paragraphs.map((para, j) => (
            <p
              key={para}
              className={j === 0
                ? 'border-l-2 border-accent pl-5 font-body leading-relaxed text-tide-text'
                : 'font-body leading-relaxed text-tide-muted'}
            >
              {para}
            </p>
          ))}
          <ReadMore url={area.readMoreUrl} label={readMore.label} aria={readMore.template.replace('{title}', () => area.title)} />
        </motion.div>
      </div>
    </section>
  )
}

/* ── Sticky sub-navigation: jump to an area; the pill for the one being read is filled ── */
function AreaNav({ items, label, heading }) {
  const [active, setActive] = useState(0)
  useEffect(() => {
    if (typeof IntersectionObserver === 'undefined') return undefined
    const obs = new IntersectionObserver(
      entries => entries.forEach(e => {
        if (e.isIntersecting) setActive(Number(e.target.id.replace('area-', '')) - 1)
      }),
      { rootMargin: '-35% 0px -55% 0px' },
    )
    items.forEach((_, i) => {
      const el = document.getElementById(AREA_ID(i))
      if (el) obs.observe(el)
    })
    return () => obs.disconnect()
  }, [items])

  const current = items[active] || items[0]

  return (
    <nav aria-label={label} className="sticky top-[68px] z-20 border-y border-tide-border bg-white/90 px-4 backdrop-blur-md md:px-8 lg:px-16">
      <div className="mx-auto flex max-w-5xl flex-col gap-1.5 py-2.5 md:flex-row md:items-center md:gap-5">
        <p className="shrink-0 font-body text-[11px] font-semibold uppercase tracking-widest text-primary-dark md:text-xs" aria-hidden="true">{heading}</p>
        <div className="flex min-w-0 items-center gap-3 md:gap-4">
          <ol className="flex shrink-0 gap-2">
            {items.map((area, i) => (
              <li key={area.title}>
                <a
                  href={`#${AREA_ID(i)}`}
                  aria-label={area.title}
                  title={area.title}
                  aria-current={active === i ? 'true' : undefined}
                  className={`hit-44 relative flex h-9 w-9 items-center justify-center rounded-full border font-body text-xs font-semibold transition-colors ${active === i ? 'border-primary bg-primary-dark text-white' : 'border-tide-border bg-white text-primary-dark hover:border-primary'}`}
                >
                  {pad(i)}
                </a>
              </li>
            ))}
          </ol>
          <p className="min-w-0 truncate font-body text-sm font-semibold text-tide-text" aria-hidden="true">{current.title}</p>
        </div>
      </div>
    </nav>
  )
}

/* ── Core principles: the original layout (3-column grid, a rule above each item, icon tile,
   title, line), on a light band now that it follows "About THRIvE" (2026-11-28). The rule carries
   a short amber segment and the icon sits on a brand-blue tile, so the band keeps colour without
   the old navy. ── */
function Principles({ principles }) {
  return (
    <section className="relative overflow-hidden bg-white px-4 py-16 md:px-8 md:py-24 lg:px-16">
      <div className="pointer-events-none absolute -left-32 top-10 h-96 w-96 rounded-full bg-primary-light/50 blur-3xl" aria-hidden="true" />
      <div className="pointer-events-none absolute -right-32 bottom-0 h-80 w-80 rounded-full bg-accent-light/50 blur-3xl" aria-hidden="true" />
      <div className="relative mx-auto max-w-5xl">
        <SectionHeader title={principles.sectionTitle} className="!mb-12 md:!mb-16" />
        <div className="grid gap-x-10 gap-y-12 sm:grid-cols-2 lg:grid-cols-3">
          {principles.items.map((p, i) => {
            const Icon = ICONS[p.iconKey] || BookOpen
            return (
              <motion.div key={p.title} {...fadeUp(i * 0.06)} className="relative border-t border-tide-border pt-6">
                <span className="absolute -top-px left-0 h-0.5 w-10 rounded-full bg-accent" aria-hidden="true" />
                <span className="mb-5 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-faint text-primary-dark ring-1 ring-primary/10">
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <h3 className="font-display text-xl font-semibold text-tide-text">{p.title}</h3>
                <p className="mt-2 font-body text-sm leading-relaxed text-tide-muted">{p.desc}</p>
              </motion.div>
            )
          })}
        </div>
      </div>
    </section>
  )
}

export default function THRIvE() {
  const blob = 'pointer-events-none absolute rounded-full blur-3xl'
  const aboutRef = useRef(null)
  return (
    <>
      <SeoHead
        title={data.meta.seoTitle}
        description={data.meta.seoDescription}
        path="/thrive"
        breadcrumbs={[
          { name: site.breadcrumbs.home, path: '/' },
          { name: data.meta.breadcrumbName, path: '/thrive' },
        ]}
      />
      <PageHero title={data.meta.title} subtitle={data.meta.fullName} />

      {/* Statement — a quiet line under the banner, never louder than it (owner request
          2026-11-28): modest serif italic, a narrow measure, amber hanging quotes. */}
      <section className="relative overflow-hidden bg-primary-faint px-4 py-12 md:px-8 md:py-16">
        <div className={`${blob} -left-24 -top-32 h-72 w-72 bg-white/80`} aria-hidden="true" />
        <div className={`${blob} -bottom-32 -right-24 h-72 w-72 bg-accent/10`} aria-hidden="true" />
        <motion.p
          {...fadeUp()}
          className="relative mx-auto max-w-xl text-center font-display text-xl font-normal italic leading-relaxed tracking-[-0.005em] text-primary-dark text-balance md:text-2xl"
        >
          <span className="font-semibold not-italic text-accent-deeper" aria-hidden="true">“</span>
          {data.meta.tagline}
          <span className="font-semibold not-italic text-accent-deeper" aria-hidden="true">”</span>
        </motion.p>
      </section>

      {/* About */}
      <section ref={aboutRef} className="relative overflow-hidden bg-tide-bg px-4 py-16 md:px-8 md:py-24 lg:px-16">
        <AboutBackdrop sectionRef={aboutRef} />
        <motion.div {...fadeUp()} className="relative mx-auto max-w-4xl text-center">
          <h2 className="font-display text-3xl font-semibold leading-tight text-tide-text md:text-4xl">{data.about.sectionTitle}</h2>
          <div className="mx-auto mt-4 mb-8 h-1 w-12 rounded-full bg-accent" aria-hidden="true" />
          {/* The statement: serif, larger, dark navy — the loudest text of the section. */}
          <AboutStatement
            body={data.about.body}
            highlight={data.about.highlight}
            className="font-display text-[1.375rem] font-medium leading-[1.55] tracking-[-0.005em] text-tide-text text-pretty md:text-[1.75rem] md:leading-[1.5]"
          />
        </motion.div>
        <ResearchFoci foci={data.about.foci} />
      </section>

      {/* Core principles — how THRIvE works */}
      <Principles principles={data.principles} />

      {/* Research areas — each a full-width band */}
      <section className="bg-white px-4 pt-16 pb-10 md:px-8 md:pt-24 md:pb-12 lg:px-16">
        <div className="mx-auto max-w-5xl">
          <SectionHeader title={data.researchAreas.sectionTitle} className="!mb-0" />
        </div>
      </section>
      {/* The jump nav sticks only while the research areas are on screen (the team follows them). */}
      <div>
        <AreaNav items={data.researchAreas.items} label={data.researchAreas.navLabel} heading={data.researchAreas.sectionTitle} />
        {data.researchAreas.items.map((area, i) => (
          <ResearchArea
            key={area.title}
            area={area}
            index={i}
            readMore={{ label: data.researchAreas.readMore, template: data.researchAreas.readMoreLabelTemplate ?? '{title}' }}
          />
        ))}
      </div>

      {/* Our team — last on the page (owner request 2026-12-12), compact so the whole team fits one
          laptop screen (1440 × 900) without losing the portraits' character (arch, tilted colour
          frame, tilt + glare): the co-directors in a row of three, then the research team in one
          row of seven on wide screens (4 / 3 / 2 per row on smaller ones), under a hairline. */}
      <section className="relative overflow-hidden bg-tide-bg px-4 py-12 md:px-8 md:py-14 lg:px-16">
        <div className={`${blob} -left-24 top-10 h-96 w-96 bg-accent/10`} aria-hidden="true" />
        <div className={`${blob} -right-24 bottom-0 h-96 w-96 bg-primary-light`} aria-hidden="true" />
        <div className="relative mx-auto max-w-6xl">
          <SectionHeader title={data.leaders.sectionTitle} center className="!mb-8 md:!mb-10" />
          <div className="mx-auto grid max-w-4xl gap-y-8 sm:grid-cols-3 sm:gap-x-8">
            {data.leaders.members.map((l, i) => (
              <ArchPortrait key={l.name} index={i} delay={i * 0.06} {...l} photoClassName="mx-auto w-32 sm:w-36 md:w-40" className="mx-auto w-full max-w-[17rem] text-center" />
            ))}
          </div>
          <div className="mx-auto my-8 h-px max-w-3xl bg-tide-border md:my-9" aria-hidden="true" />
          {/* The research team's heading is for screen readers (thrive.yaml researchTeam.sectionBadge). */}
          <h2 className="sr-only">{data.researchTeam.sectionBadge}</h2>
          <div className="grid grid-cols-2 gap-x-4 gap-y-8 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-7 lg:gap-x-3">
            {data.researchTeam.members.map((m, i) => (
              <ArchPortrait key={m.name} size="sm" index={i + 1} delay={(i % 7) * 0.04} {...m} photoClassName="mx-auto w-28" className="mx-auto w-full max-w-[10.5rem] text-center" />
            ))}
          </div>
        </div>
      </section>
    </>
  )
}
