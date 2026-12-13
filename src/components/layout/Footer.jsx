import { Link } from 'react-router-dom'
import { FacebookIcon, InstagramIcon, LinkedinIcon } from '../ui/SocialIcons'
import footerData from '../../data/footer.json'
import contactData from '../../data/contact.json'

const SOCIAL_ICONS = {
  facebook:  FacebookIcon,
  instagram: InstagramIcon,
  linkedin:  LinkedinIcon,
}

// One text style for everything in the main row; Donate is the only coloured element.
const quietLink = 'hit-44 relative py-2 font-body text-sm text-white/70 hover:text-white transition-colors'

export default function Footer() {
  // Evaluated in the visitor's browser on every render, so the static build never shows a stale year
  const rights = footerData.rights.replace('{year}', new Date().getFullYear())

  return (
    <footer role="contentinfo" className="relative bg-navy text-white">
      {/* Lean amber edge: keeps the footer distinct where a page ends on a navy section (e.g. Our Team) */}
      <div className="absolute inset-x-0 top-0 h-0.5 gradient-accent" aria-hidden="true" />
      <div className="max-w-7xl mx-auto px-4 md:px-8 lg:px-16">

        {/* ── Main row: brand · contact · social · donate (stacks on small screens) ── */}
        <div className="flex flex-col gap-5 py-8 lg:flex-row lg:items-center lg:justify-between">

          <Link to={footerData.logoHref} className="group inline-flex items-center gap-3 self-start lg:self-auto">
            <img
              src={`${import.meta.env.BASE_URL}${footerData.logo}`}
              alt={footerData.logoAlt}
              className="h-9 w-9 rounded-lg object-cover"
            />
            <span>
              <span className="block font-body text-sm font-semibold text-white">
                {footerData.brandName} {footerData.brandSuffix}
              </span>
              <span className="mt-0.5 block font-body text-xs text-white/70">{footerData.tagline}</span>
            </span>
          </Link>

          <div className="flex flex-col gap-4 sm:flex-row sm:flex-wrap sm:items-center sm:gap-x-8">
            <div className="flex flex-col gap-2 sm:flex-row sm:gap-8">
              <a href={`mailto:${contactData.info.email}`} className={quietLink}>
                {contactData.info.email}
              </a>
              <a href={`tel:${contactData.info.phones[0].replace(/\s/g, '')}`} className={quietLink}>
                {contactData.info.phones[0]}
              </a>
            </div>

            {/* social (one labelled group per organisation, split by a hairline) + donate: one row
                from sm up; on phones the groups get their own row and Donate sits under them. Below sm the
                icons and gaps are a little tighter so both groups fit a 320 px screen (WCAG 1.4.10); the
                hit-44 area keeps each icon easy to tap */}
            <div className="flex flex-col items-start gap-4 sm:flex-row sm:items-center sm:gap-6">
              <nav aria-label={footerData.socialHeading} className="flex items-center divide-x divide-white/15">
                {footerData.socialGroups.map((group) => (
                  <div key={group.label} className="flex items-center gap-1 px-2 first:pl-0 last:pr-0 sm:gap-1.5 sm:px-3">
                    <span className="font-body text-xs font-semibold tracking-wide text-white/70" aria-hidden="true">{group.label}</span>
                    <ul className="flex items-center">
                      {group.links.map(({ href, platform, name }) => {
                        const Icon = SOCIAL_ICONS[platform]
                        return (
                          <li key={platform}>
                            <a href={href} target="_blank" rel="noopener noreferrer"
                              aria-label={footerData.socialAriaLabel.replace('{org}', group.org).replace('{platform}', name)}
                              className="hit-44 relative flex h-9 w-9 items-center justify-center rounded-full text-white/70 sm:h-10 sm:w-10 hover:bg-white/10 hover:text-white transition-colors"
                            >
                              <Icon className="h-[18px] w-[18px]" />
                            </a>
                          </li>
                        )
                      })}
                    </ul>
                  </div>
                ))}
              </nav>

              <Link
                to={footerData.donateHref}
                className="hit-44 relative rounded-full bg-accent px-5 py-2 font-body text-sm font-semibold text-navy hover:brightness-110 transition-[filter]"
              >
                {footerData.donateLabel}
              </Link>
            </div>
          </div>
        </div>

        {/* ── Bottom line ── */}
        <div className="flex flex-col gap-1 border-t border-white/[0.08] py-5 font-body text-xs text-white/70 sm:flex-row sm:justify-between">
          <p>{rights}</p>
          <p>{footerData.madeWithLove}</p>
        </div>
      </div>
    </footer>
  )
}
