import { createElement } from 'react'
import { typeIconFor } from './typeIconRules'

// The icon for a resource type: rules in typeIconRules.js.
export function TypeIcon({ type, className }) {
  return createElement(typeIconFor(type), { className, 'aria-hidden': true })
}
