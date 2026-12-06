import { Link } from 'react-router-dom'
import { motion } from 'motion/react'
import { Ring } from './FoodBits'
import Icon from './Icon'
import { Card } from './ui'
import { isoDate } from '../lib/dates'
import { MEALS, show, totals } from '../lib/food'
import { EMPTY_BOOK, useFood } from '../lib/foodStore'
import { openNow } from '../lib/foodUi'
import { useUser } from '../lib/store'

const RINGS = [
  { key: 'protein', label: 'Protein', color: 'var(--protein)' },
  { key: 'carbs', label: 'Carbs', color: 'var(--carb)' },
  { key: 'fat', label: 'Fat', color: 'var(--fat)' },
] as const

/** Today's calories and macros at a glance. */
export default function TodayFood() {
  const user = useUser()
  const book = useFood((s) => s.books[user]) ?? EMPTY_BOOK
  const entries = book.log.filter((e) => e.date === isoDate())
  const { sum } = totals(entries)
  const { targets } = book
  const meals = MEALS.filter((m) => entries.some((e) => e.meal === m.value)).length
  const left = targets.kcal ? Math.round(targets.kcal - sum.kcal) : null

  return (
    <Card className="today-food">
      <Link to="/food" className="today-head">
        <div>
          <h2>Food today</h2>
          <p className="muted small">{meals ? `${meals} ${meals === 1 ? 'meal' : 'meals'} logged` : 'Nothing logged yet'}</p>
        </div>
        <p className="today-kcal">
          <strong>{Math.abs(left ?? Math.round(sum.kcal)).toLocaleString('en-US')}</strong>
          <small>{left === null ? 'kcal eaten' : left >= 0 ? 'kcal left' : 'kcal over'}</small>
        </p>
      </Link>
      {targets.kcal ? (
        <div className="bar">
          <motion.i style={{ background: 'var(--accent)' }} initial={{ width: 0 }} animate={{ width: `${Math.min(100, (sum.kcal / targets.kcal) * 100)}%` }} />
        </div>
      ) : null}
      <Link to="/food" className="macro-rings">
        {RINGS.map((r) => {
          const goal = targets[r.key]
          return (
            <div key={r.key}>
              <span style={{ color: r.color }}>{r.label}</span>
              <Ring parts={[{ share: goal ? Math.min(1, sum[r.key] / goal) : 0, color: r.color }]}>
                <strong>{show(sum[r.key], r.key)}</strong>
                <small>{goal ? `/ ${goal} g` : 'g'}</small>
              </Ring>
              <small>{goal ? (sum[r.key] >= goal ? 'Reached' : `${show(goal - sum[r.key], r.key)} g left`) : 'No target'}</small>
            </div>
          )
        })}
      </Link>
      <div className="quick-add">
        <button className="quick-search" onClick={() => openNow('add')}>
          <Icon name="plus" size={20} /> Add food
        </button>
        <button className="quick-scan" onClick={() => openNow('scan')}>
          <Icon name="barcode" /> Scan
        </button>
      </div>
    </Card>
  )
}
