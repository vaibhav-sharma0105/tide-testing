import { motion } from 'framer-motion'
import { fadeUp } from '../../utils/motionPresets'

// No small badge above the title (owner decision 2026-12-12: section badges removed site-wide).
export default function SectionHeader({ title, subtitle, center = false, light = false, className = '' }) {
  return (
    <motion.div
      {...fadeUp()}
      className={`mb-12 md:mb-16 ${center ? 'text-center' : ''} ${className}`}
    >
      <h2 className={`font-display text-3xl md:text-4xl lg:text-5xl font-semibold leading-tight text-balance ${light ? 'text-white' : 'text-tide-text'}`}>
        {title}
      </h2>
      {subtitle && (
        <p className={`mt-4 text-lg leading-relaxed max-w-2xl ${center ? 'mx-auto' : ''} ${light ? 'text-white/80' : 'text-tide-muted'}`}>
          {subtitle}
        </p>
      )}
    </motion.div>
  )
}
