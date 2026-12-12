import { useLayoutEffect, useRef } from 'react'
import { imgSrc, photoEntry, applyPhoto } from '../../utils/imgSrc'

/**
 * <img> for a photo whose path comes from the YAML CMS. In a built site it carries the photo's
 * quality-checked copies (srcset, scripts/lib/image-variants.js) and how wide it is shown (sizes,
 * measured from its own box, object-fit: cover included), so the browser downloads one copy sized
 * for the screen and its density; it re-measures if the box grows. A hidden photo (display: none)
 * gets nothing and loads nothing until it is shown. The prerendered HTML already carries srcset and
 * a measured sizes list (scripts/prerender.mjs), so the first load needs no JavaScript to pick.
 * Photos without copies (dev, unit tests, Sheet folders, external links) get their original src,
 * exactly like <img src={imgSrc()}>.
 * Pass every other <img> prop as usual; `ref` reaches the <img>. `as={motion.img}` renders it as a
 * Framer Motion element (animation props pass through).
 * Checked on every page by e2e/site/images.spec.js: a YAML photo shown through a plain <img> instead
 * fails the deploy when it downloads more than it needs.
 */
export default function Photo({ src, ref, as: Tag = 'img', ...rest }) {
  const own = useRef(null)
  const entry = photoEntry(src)
  const rel = entry ? src.replace(/^\//, '') : null

  useLayoutEffect(() => {
    const el = own.current
    if (!rel || !el) return undefined
    let done = applyPhoto(el, rel)
    const ro = new ResizeObserver(() => { done = applyPhoto(el, rel, done) })
    ro.observe(el)
    return () => ro.disconnect()
  }, [rel])

  const setRef = (el) => {
    own.current = el
    if (typeof ref === 'function') ref(el)
    else if (ref) ref.current = el
  }
  // With copies, sizes/srcset/src are set by applyPhoto (not by React), so React never resets them.
  return rel
    ? <Tag ref={setRef} data-photo={rel} data-ratio={(entry.w / entry.h).toFixed(4)} {...rest} />
    : <Tag ref={setRef} src={imgSrc(src)} {...rest} />
}
