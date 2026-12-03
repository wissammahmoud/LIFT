import { motion } from 'motion/react'
import { alternatives, describe, mix } from '../lib/compare'

const MAX_ICONS = 8

/** Drops the things you "lifted" onto a scale. */
export default function WeightScale({ volume, variant }: { volume: number; variant: number }) {
  const parts = mix(volume, variant)
  if (!parts.length)
    return <p className="center muted">No weights counted this time. Add some and the elephants will show up.</p>

  let n = 0
  const pile = parts.flatMap(({ thing, count }) =>
    Array.from({ length: Math.min(count, MAX_ICONS) }, (_, i) => ({ thing, key: thing.id + i, order: n++ })),
  )
  const landed = 0.5 + pile.length * 0.16

  return (
    <div className="scale">
      <p className="scale-lead">That's like lifting</p>
      <motion.p className="scale-words" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: landed }}>
        {describe(parts)}!
      </motion.p>
      <motion.div
        className="scale-stage"
        animate={{ y: [0, 0, 9, -3, 0] }}
        transition={{ delay: 0.7, duration: 0.8, times: [0, 0.1, 0.45, 0.75, 1] }}
      >
        <div className="scale-pile">
          {pile.map((p) => (
            <motion.span
              key={p.key}
              className={`thing thing-${p.thing.id}`}
              initial={{ y: -220, opacity: 0, rotate: p.order % 2 ? 25 : -25 }}
              animate={{ y: 0, opacity: 1, rotate: 0 }}
              transition={{ delay: 0.4 + p.order * 0.16, type: 'spring', damping: 11, stiffness: 170 }}
            >
              {p.thing.emoji}
            </motion.span>
          ))}
        </div>
        <div className="scale-plate" />
        <div className="scale-stem" />
      </motion.div>
      <div className="or">
        {alternatives(volume).map((a, i) => (
          <motion.div key={a.thing.id} initial={{ opacity: 0, scale: 0.7 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: landed + 0.2 + i * 0.1 }}>
            <span>{a.thing.emoji}</span>
            <strong>{a.amount}</strong>
            <small>{a.amount === '1' ? a.thing.one : a.thing.many}</small>
          </motion.div>
        ))}
      </div>
    </div>
  )
}
