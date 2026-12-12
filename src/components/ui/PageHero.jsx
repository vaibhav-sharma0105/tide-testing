import site from '../../data/site.json'
import Photo from './Photo'

// The banner is static: it is the first thing on the page, so it never waits to appear (motion
// rules in utils/motionPresets.js).
// No page-name badge above the title (owner decision 2026-12-12: banner and section badges removed
// site-wide). `badge` is kept only for a label that carries information — today the Resource Centre
// detail page's subject, in its type's colour (`badgeClassName`).
// `aside` (optional) sits to the right of the text on large screens and below it on small ones.
export default function PageHero({ badge, badgeClassName = 'bg-white/15 text-white/90 border-white/25', title, subtitle, children, aside }) {
  return (
    <section className="pt-28 pb-20 md:pt-36 md:pb-28 px-4 md:px-8 lg:px-16 bg-[#1c314d] relative overflow-hidden">
      {/* Background texture (a <Photo>, so it gets a copy sized for the banner like every YAML photo) */}
      <Photo
        src={site.pageBannerTexture}
        alt=""
        aria-hidden="true"
        decoding="async"
        className="absolute inset-0 h-full w-full object-cover object-center opacity-[0.06] pointer-events-none"
      />
      {/* Subtle decorative blobs */}
      <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-white/5 blur-3xl pointer-events-none" />
      <div className="absolute bottom-0 -left-16 w-64 h-64 rounded-full bg-primary/20 blur-3xl pointer-events-none" />
      <div className={`mx-auto relative ${aside ? 'max-w-6xl grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14' : 'max-w-5xl'}`}>
        <div>
          {badge && (
            <span className={`inline-block mb-5 px-3 py-1 text-xs font-body font-semibold rounded-full tracking-widest uppercase border ${badgeClassName}`}>
              {badge}
            </span>
          )}
          <h1 className="font-display text-4xl md:text-5xl lg:text-6xl font-semibold leading-tight text-balance break-words text-white">
            {title}
          </h1>
          {subtitle && (
            <p className="mt-5 text-lg md:text-xl leading-relaxed max-w-2xl text-white/75">
              {subtitle}
            </p>
          )}
          {children}
        </div>
        {aside}
      </div>
    </section>
  )
}
