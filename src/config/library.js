import { TAB_STYLE_MAP, getTypeColors } from './abl'

export const LIBRARY_PAGE_SIZE = 9

// The library's "type of material" is typed by contributors ("Worksheet", "worksheets", "Game"…).
// Map it to the Pramaan type of the same name, ignoring case and a trailing "s", so a Worksheet is
// the same colour and icon on both pages; any other type gets its registered colour and an icon picked
// from its name (config/abl.js getTypeColors, components/abl/typeIconRules.js).
const KNOWN = Object.keys(TAB_STYLE_MAP).filter(k => k !== '_default')
const singular = (s) => s.trim().toLowerCase().replace(/s$/, '')

export function libraryTypeKey(type) {
  if (typeof type !== 'string' || !type.trim()) return null
  return KNOWN.find(k => singular(k) === singular(type)) ?? null
}

// Known types wear their Pramaan colour; any other type its own registered colour (config/abl.js).
export const libraryTypeColors = (type) => getTypeColors(libraryTypeKey(type) ?? type)
