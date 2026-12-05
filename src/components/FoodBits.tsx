import { useState, type ReactNode } from 'react'
import { motion } from 'motion/react'
import { show, type Food } from '../lib/food'

export function FoodPicture({ food, big }: { food: Food; big?: boolean }) {
  const [broken, setBroken] = useState(false)
  const name = big ? 'food-pic big' : 'food-pic'
  if (!food.image || broken) return <i className={name}>🍽️</i>
  return <img className={name} src={food.image} alt="" loading="lazy" referrerPolicy="no-referrer" onError={() => setBroken(true)} />
}

/** One food in a list of choices. */
export function FoodChoice({ food, onClick }: { food: Food; onClick: () => void }) {
  return (
    <button className="choice" onClick={onClick}>
      <FoodPicture food={food} />
      <span>
        <strong>{food.name}</strong>
        <small>{[food.brand, `${show(food.per100.protein, 'protein')} g protein`].filter(Boolean).join(' · ')}</small>
      </span>
      <em>
        <b>{show(food.per100.kcal, 'kcal')}</b>
        kcal / 100 g
      </em>
    </button>
  )
}

const RADIUS = 52
const LENGTH = 2 * Math.PI * RADIUS

/** A ring made of coloured shares (0 to 1), with anything in the middle. */
export function Ring({ parts, children }: { parts: { share: number; color: string }[]; children: ReactNode }) {
  let before = 0
  const gap = parts.filter((p) => p.share > 0).length > 1 ? 3 : 0
  return (
    <div className="donut">
      <svg viewBox="0 0 120 120" aria-hidden="true">
        <circle cx="60" cy="60" r={RADIUS} className="track" />
        {parts.map((p, i) => {
          const start = before
          before += p.share
          const length = Math.max(0, p.share * LENGTH - gap)
          return (
            <motion.circle
              key={i}
              cx="60"
              cy="60"
              r={RADIUS}
              stroke={p.color}
              transform={`rotate(${start * 360 - 90} 60 60)`}
              initial={{ strokeDasharray: `0 ${LENGTH}` }}
              animate={{ strokeDasharray: `${length} ${LENGTH}`, opacity: length > 0 ? 1 : 0 }}
              transition={{ duration: 0.5, ease: 'easeOut' }}
            />
          )
        })}
      </svg>
      <div>{children}</div>
    </div>
  )
}
