import { motion, useReducedMotion } from 'motion/react'

const COLORS = ['#ff4b3e', '#ffd6d6', '#ff8a65', '#ffffff', '#ffc857']

/** Little explosion when a set is checked, big one on the finish screen. */
export default function Burst({ count = 12, spread = 46 }: { count?: number; spread?: number }) {
  if (useReducedMotion()) return null
  return (
    <span className="burst" aria-hidden="true">
      {Array.from({ length: count }, (_, i) => {
        const angle = (i / count) * Math.PI * 2 + (i % 3) * 0.2
        const distance = spread * (0.65 + ((i * 7) % 10) / 20)
        const size = 4 + ((i * 3) % 5)
        return (
          <motion.i
            key={i}
            style={{ background: COLORS[i % COLORS.length], width: size, height: size }}
            initial={{ x: 0, y: 0, opacity: 1, scale: 1 }}
            animate={{ x: Math.cos(angle) * distance, y: Math.sin(angle) * distance, opacity: 0, scale: 0.3 }}
            transition={{ duration: spread > 80 ? 1.1 : 0.55, ease: 'easeOut' }}
          />
        )
      })}
    </span>
  )
}
