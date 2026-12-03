import { motion } from 'motion/react'
import { heat } from './BodyMap'
import { MUSCLE_NAMES, type Muscle } from '../lib/types'

/** The heat map as numbers, so intensity never depends on colour alone. */
export default function MuscleList({ values, max }: { values: Partial<Record<Muscle, number>>; max: number }) {
  const rows = (Object.entries(values) as [Muscle, number][]).sort((a, b) => b[1] - a[1])
  if (!rows.length) return <p className="muted center">No sets logged yet.</p>
  const top = rows[0][1]
  return (
    <ul className="muscle-list">
      {rows.map(([m, v], i) => (
        <li key={m}>
          <span>{MUSCLE_NAMES[m]}</span>
          <div>
            <motion.i
              style={{ background: heat(v, max) }}
              initial={{ width: 0 }}
              animate={{ width: `${(v / top) * 100}%` }}
              transition={{ delay: 0.2 + i * 0.04 }}
            />
          </div>
          <strong>{v}</strong>
        </li>
      ))}
    </ul>
  )
}
