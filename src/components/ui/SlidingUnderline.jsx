import { useEffect, useLayoutEffect, useState } from 'react'

/**
 * The bar under the current item of a row of links (the header menu, the Partners section tabs)
 * that glides to the new item when the current one changes. Plain CSS: it measures the element
 * marked `data-underline` inside `containerRef` and moves there with a transition. It replaces
 * Framer Motion's `layoutId`, which needs the library's heavy layout feature (2026-12-14, see the
 * LazyMotion note in App.jsx).
 *
 * - The container must be `position: relative`; the bar is placed in its coordinates, so it also
 *   scrolls with a sideways-scrolling row.
 * - `activeKey` changes when the current item changes (the move is then animated). The first
 *   placement, and the one after `show` comes back, is instant: the bar never flies in from the edge.
 * - `inset` trims the bar at both ends (px); `thickness` is its height (px), set on its bottom edge.
 * - Moves are skipped under "reduce motion" (motion-reduce:transition-none).
 * - Decorative (aria-hidden): the current item is announced by its own aria-current.
 */
export default function SlidingUnderline({ containerRef, activeKey, show = true, inset = 12, thickness = 2, as: Tag = 'span', className = '' }) {
  const [box, setBox] = useState(null)
  const [glide, setGlide] = useState(false)

  // A passive effect, not a layout one: on the first render the bar is a child of the container,
  // and React connects the container's ref only after its children's layout effects have run.
  useEffect(() => {
    const container = containerRef.current
    if (!show || !container) { setBox(null); setGlide(false); return undefined }
    const measure = () => {
      const anchor = container.querySelector('[data-underline]')
      if (!anchor) { setBox(null); return }
      const c = container.getBoundingClientRect()
      const a = anchor.getBoundingClientRect()
      setBox({
        left: a.left - c.left + container.scrollLeft + inset,
        top: a.bottom - c.top + container.scrollTop - thickness,
        width: Math.max(0, a.width - inset * 2),
      })
    }
    measure()
    const ro = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(measure)
    ro?.observe(container)
    const anchor = container.querySelector('[data-underline]')
    if (anchor) ro?.observe(anchor)
    window.addEventListener('resize', measure)
    return () => { ro?.disconnect(); window.removeEventListener('resize', measure) }
  }, [containerRef, activeKey, show, inset, thickness])

  // Allow the glide only after the bar has been drawn once where it belongs.
  useLayoutEffect(() => {
    if (!box || glide) return undefined
    const id = requestAnimationFrame(() => setGlide(true))
    return () => cancelAnimationFrame(id)
  }, [box, glide])

  if (!box) return null
  return (
    <Tag
      aria-hidden="true"
      className={`pointer-events-none absolute ${glide ? 'transition-[left,top,width] duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none' : ''} ${className}`}
      style={{ left: box.left, top: box.top, width: box.width, height: thickness }}
    />
  )
}
