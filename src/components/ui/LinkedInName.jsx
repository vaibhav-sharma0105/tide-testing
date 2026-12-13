import common from '../../data/common.json'

// A person's name on a portrait card. With a LinkedIn address the name itself is the link, and
// `.stretched-link` (src/index.css) spreads its click area over the whole card (the card needs
// `relative`). The link's accessible name starts with the visible name, then the screen-reader-only
// `common.linkedInSuffix` (", view on LinkedIn (opens in a new tab)") — WCAG 2.5.3 Label in Name.
export default function LinkedInName({ name, linkedin }) {
  if (!linkedin) return name
  return (
    <a href={linkedin} target="_blank" rel="noopener noreferrer" className="stretched-link">
      {name}
      <span className="sr-only">{common.linkedInSuffix}</span>
    </a>
  )
}
