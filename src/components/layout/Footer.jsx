import { Link } from 'react-router-dom'
import { Heart, Mail, Phone } from 'lucide-react'
import { FacebookIcon, InstagramIcon, LinkedinIcon } from '../ui/SocialIcons'
import footerData from '../../data/footer.json'
import contactData from '../../data/contact.json'

const SOCIAL_ICONS = {
  facebook:  FacebookIcon,
  instagram: InstagramIcon,
  linkedin:  LinkedinIcon,
}

// Footer (third pass 2026-12-13, owner: as short as possible, a footer and not another page; no
// dividing lines; the TIDE / THRIvE names must not look like the icons). Two slim rows:
// 1. Brand (logo, name, tagline) · the social groups · Donate (the only coloured element).
//    Each organisation's profiles sit in one soft capsule: its name as small plain text, then its
//    icons as round buttons. The capsule does the grouping, so no separator is needed, and the
//    name never looks clickable.
// 2. Small print: copyright, then email and phone as visible links · "Made with love".
// No link columns (owner decision 2026-11-14).
// Email and phone look like links (icon, brighter text, an underline that firms up on hover), so
// they don't read as more small print beside the copyright line.
const contactLink = 'hit-44 relative inline-flex items-center gap-1.5 text-white/90 underline decoration-accent/60 decoration-[1.5px] underline-offset-4 transition-colors hover:text-white hover:decoration-accent'

export default function Footer() {
  // Evaluated in the visitor's browser on every render, so the static build never shows a stale year
  const rights = footerData.rights.replace('{year}', new Date().getFullYear())
  const phone = contactData.info.phones[0]

  return (
    <footer role="contentinfo" className="relative bg-navy text-white">
      {/* Lean amber edge: keeps the footer distinct where a page ends on a navy section (e.g. Our Team) */}
      <div className="absolute inset-x-0 top-0 h-0.5 gradient-accent" aria-hidden="true" />
      <div className="mx-auto max-w-7xl px-4 md:px-8 lg:px-16">

        {/* ── 1. Brand · social · Donate ── */}
        <div className="flex flex-col gap-5 pb-5 pt-8 lg:flex-row lg:items-center lg:justify-between">
          <Link to={footerData.logoHref} className="inline-flex items-center gap-3 self-start lg:self-auto">
            <img
              src={`${import.meta.env.BASE_URL}${footerData.logo}`}
              alt={footerData.logoAlt}
              className="h-9 w-9 rounded-lg object-cover"
            />
            <span>
              <span className="block font-display text-base font-semibold leading-tight text-white">
                {footerData.brandName} {footerData.brandSuffix}
              </span>
              <span className="block font-body text-xs text-white/70">{footerData.tagline}</span>
            </span>
          </Link>

          <div className="flex flex-wrap items-center gap-3">
            <nav aria-labelledby="footer-social-heading">
              <h2 id="footer-social-heading" className="sr-only">{footerData.socialHeading}</h2>
              <ul className="flex flex-wrap items-center gap-2">
                {footerData.socialGroups.map((group) => (
                  <li key={group.org} className="flex items-center gap-0.5 rounded-full bg-white/[0.06] py-1 pl-3.5 pr-1">
                    <span className="mr-1.5 font-body text-xs font-semibold text-white/70">{group.label}</span>
                    <ul className="flex items-center">
                      {group.links.map(({ href, platform, name }) => {
                        const Icon = SOCIAL_ICONS[platform]
                        return (
                          <li key={platform}>
                            <a
                              href={href}
                              target="_blank"
                              rel="noopener noreferrer"
                              aria-label={footerData.socialAriaLabel.replace('{org}', group.org).replace('{platform}', name)}
                              className="hit-44 relative flex h-8 w-8 items-center justify-center rounded-full text-white/85 transition-colors hover:bg-white hover:text-navy"
                            >
                              <Icon className="h-4 w-4" />
                            </a>
                          </li>
                        )
                      })}
                    </ul>
                  </li>
                ))}
              </ul>
            </nav>
            <Link
              to={footerData.donateHref}
              className="hit-44 relative inline-flex h-10 items-center gap-2 rounded-full bg-accent px-5 font-body text-sm font-semibold text-navy transition-[filter] hover:brightness-110"
            >
              <Heart className="h-4 w-4" aria-hidden="true" />
              {footerData.donateLabel}
            </Link>
          </div>
        </div>

        {/* ── 2. Small print ── */}
        <div className="flex flex-col gap-2 pb-6 pt-1 font-body text-xs text-white/70 md:flex-row md:items-center md:justify-between">
          <p className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <span>{rights}</span>
            <a href={`mailto:${contactData.info.email}`} className={contactLink}>
              <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{contactData.info.email}
            </a>
            <a href={`tel:${phone.replace(/\s/g, '')}`} className={contactLink}>
              <Phone className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />{phone}
            </a>
          </p>
          <p className="inline-flex items-center gap-1.5">
            {footerData.madeWithLove}
            <Heart className="h-3 w-3 fill-accent text-accent" aria-hidden="true" />
          </p>
        </div>
      </div>
    </footer>
  )
}
