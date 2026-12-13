import { useState, useRef, useEffect, useId } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, ChevronDown, Check } from 'lucide-react'
import { focusRing } from '../../utils/focusRing'

// Picker field for a listing filter: one rounded field showing only the current choice; tapping
// it opens the full ordered list inline (no inner scrollbar; the page scrolls), and choosing
// closes it. Calm at rest: one line per filter until you choose.
// Keyboard: Enter/Space/↑/↓ open; ↑ ↓ Home End move; a letter jumps; Enter/Space choose;
// Esc closes. Order is the caller's (orderFilterOptions); the "All …" choice is added on top.
// Text comes from the caller's YAML: allLabel, removeTemplate ("… {name}"),
// optionCountTemplate ("{name}, {n} …").
// Multi-select (`multiple`): `value` is an array and onSelect gets the new array; choosing an
// option toggles it and the list stays open (Esc, Tab or a click outside closes it); "All …"
// clears the choice. The field shows the one choice, or "{name} +{n}" (moreTemplate) for several.
// An option with no matching resources (count 0) that isn't chosen is shown dimmed and can't be picked.
export default function PickerField({ labelId, options, value, onSelect, allLabel, total, open, onOpenChange, removeTemplate, optionCountTemplate, multiple = false, moreTemplate = '{name} +{n}', clearAllLabel }) {
  const id = useId()
  const listRef = useRef(null)
  const buttonRef = useRef(null)
  const rootRef = useRef(null)
  const items = [{ value: '', label: allLabel, count: total }, ...options]
  const values = multiple ? (value ?? []) : (value ? [value] : [])
  const isChosen = (o) => (o.value === '' ? values.length === 0 : values.includes(o.value))
  const isDisabled = (o) => o.value !== '' && o.count === 0 && !isChosen(o)
  const selectedIndex = Math.max(0, items.findIndex(o => o.value === values[0]))
  const selected = items[selectedIndex]
  const [active, setActive] = useState(selectedIndex)
  const chosen = values.length > 0
  const fieldLabel = values.length > 1 ? moreTemplate.replace('{name}', () => selected.label).replace('{n}', String(values.length - 1)) : selected.label
  const fieldCount = values.length > 1 ? null : selected.count

  useEffect(() => {
    if (!open) return undefined
    listRef.current?.focus()
    const onPointerDown = (e) => { if (!rootRef.current?.contains(e.target)) onOpenChange(false) }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
  }, [open, onOpenChange])
  useEffect(() => {
    if (open) listRef.current?.querySelector(`[data-index="${active}"]`)?.scrollIntoView?.({ block: 'nearest' })
  }, [open, active])

  const openList = () => { setActive(selectedIndex); onOpenChange(true) }
  const close = () => { onOpenChange(false); buttonRef.current?.focus() }
  const choose = (i) => {
    const o = items[i]
    if (isDisabled(o)) return
    if (!multiple) { onSelect(o.value); close(); return }
    if (o.value === '') { onSelect([]); close(); return }
    onSelect(values.includes(o.value) ? values.filter(v => v !== o.value) : [...values, o.value])
  }
  const onTriggerKeyDown = (e) => {
    if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) { e.preventDefault(); openList() }
  }
  const onListKeyDown = (e) => {
    const last = items.length - 1
    if (e.key === 'ArrowDown') { e.preventDefault(); setActive(i => Math.min(last, i + 1)) }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActive(i => Math.max(0, i - 1)) }
    else if (e.key === 'Home') { e.preventDefault(); setActive(0) }
    else if (e.key === 'End') { e.preventDefault(); setActive(last) }
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); choose(active) }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); close() }
    else if (e.key === 'Tab') onOpenChange(false)
    else if (e.key.length === 1 && /\S/.test(e.key)) {
      const k = e.key.toLowerCase()
      const order = [...items.keys()].map(n => (active + 1 + n) % items.length)
      const hit = order.find(n => items[n].label.toLowerCase().startsWith(k))
      if (hit !== undefined) setActive(hit)
    }
  }

  return (
    <div ref={rootRef}>
      <div className="relative">
        <button
          ref={buttonRef}
          type="button"
          aria-haspopup="listbox"
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-labelledby={`${labelId} ${id}-value${fieldCount !== null ? ` ${id}-count` : ''}`}
          onClick={() => (open ? onOpenChange(false) : openList())}
          onKeyDown={onTriggerKeyDown}
          className={`flex w-full min-h-11 items-center gap-2 rounded-2xl border px-3.5 text-sm font-body transition-colors duration-150 ${focusRing('focus-visible:rounded-2xl')} ${chosen ? 'pr-[4.5rem]' : 'pr-10'} ${
            chosen ? 'border-primary/30 bg-primary-faint font-semibold text-primary-dark' : 'border-tide-border bg-white text-tide-text hover:border-primary/40 hover:bg-tide-subtle'
          } ${open ? 'rounded-b-none focus-visible:rounded-b-none border-b-transparent' : ''}`}
        >
          <span id={`${id}-value`} className="flex-1 min-w-0 truncate text-left">{fieldLabel}</span>{' '}
          {fieldCount !== null && (
            <span id={`${id}-count`} className={`min-w-[2.5rem] flex-shrink-0 rounded-full px-2 py-0.5 text-center text-xs font-semibold tabular-nums ${chosen ? 'bg-white text-primary-dark ring-1 ring-primary/20' : 'bg-tide-subtle text-tide-text/80'}`}>
              {fieldCount}
            </span>
          )}
          <ChevronDown className={`pointer-events-none absolute right-3.5 top-1/2 -mt-2 h-4 w-4 text-tide-muted transition-transform duration-200 ${open ? 'rotate-180' : ''}`} aria-hidden="true" />
        </button>
        {chosen && (
          <button
            type="button"
            onClick={() => onSelect(multiple ? [] : '')}
            aria-label={values.length > 1 && clearAllLabel ? clearAllLabel : removeTemplate.replace('{name}', () => fieldLabel)}
            className={`absolute right-9 top-1/2 -translate-y-1/2 grid h-7 w-7 place-items-center rounded-full text-primary-dark hover:bg-primary-light transition-colors ${focusRing('focus-visible:rounded-full')}`}
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        )}
      </div>
      <AnimatePresence initial={false}>
        {open && (
          <motion.ul
            ref={listRef}
            id={`${id}-list`}
            role="listbox"
            tabIndex={-1}
            aria-labelledby={labelId}
            aria-multiselectable={multiple || undefined}
            aria-activedescendant={`${id}-opt-${active}`}
            onKeyDown={onListKeyDown}
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: 'auto', opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            transition={{ duration: 0.2, ease: [0.4, 0, 0.2, 1] }}
            className="rounded-b-2xl border border-t-0 border-primary/30 bg-white p-1.5 outline-none"
          >
            {items.map((o, i) => {
              const isSelected = isChosen(o)
              const disabled = isDisabled(o)
              return (
                <li
                  key={o.value || '__all'}
                  id={`${id}-opt-${i}`}
                  data-index={i}
                  role="option"
                  aria-selected={isSelected}
                  aria-disabled={disabled || undefined}
                  aria-label={optionCountTemplate.replace('{name}', () => o.label).replace('{n}', String(o.count))}
                  onPointerEnter={() => setActive(i)}
                  onClick={() => choose(i)}
                  // Same row as the THRIvE Publications filter menus: mark on the left, name, count in a
                  // fixed-width pill on the right (grey; solid blue when chosen); the row tints on hover.
                  className={`grid grid-cols-[1.125rem_minmax(0,1fr)_auto] items-start gap-x-2.5 rounded-xl px-3 py-2 text-sm font-body leading-snug transition-colors ${
                    disabled ? 'cursor-not-allowed text-tide-muted' : 'cursor-pointer hover:bg-primary-faint'
                  } ${i === active && !disabled ? 'bg-primary-faint' : ''} ${isSelected ? 'font-semibold text-primary-dark' : disabled ? '' : 'text-tide-text'}`}
                >
                  <span className="flex h-5 items-center" aria-hidden="true">
                    {multiple && o.value !== '' ? (
                      <span className={`flex h-[18px] w-[18px] items-center justify-center rounded-[5px] border-[1.5px] transition-colors duration-150 ${isSelected ? 'border-primary-dark bg-primary-dark text-white' : 'border-tide-muted/60 bg-white'}`}>
                        {isSelected && <Check className="h-3 w-3" strokeWidth={3} />}
                      </span>
                    ) : isSelected && <Check className="h-4 w-4 text-primary-dark" />}
                  </span>
                  <span className="min-w-0 break-words text-left">{o.label}</span>
                  <span className={`min-w-[2.5rem] justify-self-end rounded-full px-2 py-0.5 text-center text-xs font-semibold tabular-nums transition-colors ${
                    isSelected ? 'bg-primary-dark text-white' : 'bg-tide-subtle text-tide-text/80'
                  }`}>
                    {o.count}
                  </span>
                </li>
              )
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  )
}
