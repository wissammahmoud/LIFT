import { motion } from 'motion/react'

const RISE = { type: 'spring', damping: 14, stiffness: 190 } as const

const LETTERS = [
  { d: 'M10 30H34V88H70V110H10Z', delay: 0.15 }, // L
  { d: 'M140 30H196V52H164V60H190V80H164V110H140Z', delay: 0.31 }, // F
  { d: 'M204 30H276V52H252V110H228V52H204Z', delay: 0.39 }, // T
]

/** Slanted wordmark where the I is an arrow lifting out of the word. */
export default function Logo() {
  return (
    <svg className="wordmark" viewBox="0 0 292 134" role="img" aria-label="LIFT">
      <defs>
        <linearGradient id="lift-fire" x1="0" y1="1" x2="0" y2="0">
          <stop offset="0" stopColor="#ff3426" />
          <stop offset="1" stopColor="#ff9160" />
        </linearGradient>
      </defs>
      <g transform="translate(18 0) skewX(-9)">
        {LETTERS.map((l) => (
          <motion.path key={l.d} d={l.d} fill="currentColor" initial={{ y: 22, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...RISE, delay: l.delay }} />
        ))}
        {/* the I */}
        <motion.g initial={{ y: 70, opacity: 0 }} animate={{ y: 0, opacity: 1 }} transition={{ ...RISE, damping: 9, delay: 0.55 }}>
          <motion.path
            d="M105 4L137 48H117V110H93V48H73Z"
            fill="url(#lift-fire)"
            animate={{ y: [0, -4, 0] }}
            transition={{ repeat: Infinity, duration: 2.4, ease: 'easeInOut', delay: 1.4 }}
          />
        </motion.g>
        <motion.rect x="12" y="120" width="264" height="7" rx="3.5" fill="url(#lift-bar)" style={{ originX: 0 }} initial={{ scaleX: 0 }} animate={{ scaleX: 1 }} transition={{ delay: 0.75, duration: 0.5, ease: 'easeOut' }} />
      </g>
      <defs>
        <linearGradient id="lift-bar" gradientUnits="userSpaceOnUse" x1="12" y1="0" x2="276" y2="0">
          <stop offset="0" stopColor="#ff3426" stopOpacity="0" />
          <stop offset="1" stopColor="#ff4b3e" />
        </linearGradient>
      </defs>
    </svg>
  )
}
