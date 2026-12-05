import { useState } from 'react'
import { FoodPicture, Ring } from './FoodBits'
import Icon from './Icon'
import { ScreenPage } from './Screen'
import { NumberInput } from './ui'
import { amountGrams, energySplit, hasMacros, MEALS, NUTRIENTS, scale, servingSizes, show, splitAmount, type Food, type Meal } from '../lib/food'
import { EMPTY_BOOK, useFood } from '../lib/foodStore'
import { useUser } from '../lib/store'

const SPLIT = [
  { key: 'carbs', label: 'Carbs', color: 'var(--carb)' },
  { key: 'fat', label: 'Fat', color: 'var(--fat)' },
  { key: 'protein', label: 'Protein', color: 'var(--protein)' },
] as const

/** How much was eaten, and what that adds up to. */
export default function FoodDetail({
  food,
  grams: startGrams,
  meal: startMeal,
  logged,
  scanned,
  onBack,
  onSave,
  onCorrect,
  onRemove,
  onBetter,
}: {
  food: Food
  grams: number
  meal: Meal
  logged: boolean
  /** True when a barcode led here, so a wrong match can be swapped. */
  scanned?: boolean
  onBack: () => void
  onSave: (grams: number, meal: Meal) => void
  onCorrect: () => void
  onRemove: () => void
  onBetter: () => void
}) {
  const user = useUser()
  const check = (useFood((s) => s.books[user]) ?? EMPTY_BOOK).checks.find((c) => c.code === food.code)
  const rate = useFood((s) => s.rate)
  const [start] = useState(() => splitAmount(startGrams, food.serving))
  const [size, setSize] = useState(start.size)
  const [count, setCount] = useState<number | null>(start.count)
  const [meal, setMeal] = useState<Meal>(startMeal)

  const total = amountGrams({ size, count: count ?? 0 })
  const eaten = scale(food.per100, total)
  const split = energySplit(food.per100)
  const step = size === 1 ? 5 : 0.5
  const bump = (by: number) => setCount(Math.max(0, Math.round(((count ?? 0) + by) * 100) / 100))
  const mealName = MEALS.find((m) => m.value === meal)!.label
  const save = () => total > 0 && onSave(total, meal)

  return (
    <ScreenPage
      title={logged ? 'Edit food' : 'Add food'}
      onBack={onBack}
      right={
        <button className="icon-btn confirm" disabled={!total} onClick={save} aria-label={logged ? 'Save' : 'Add'}>
          <Icon name="check" size={26} />
        </button>
      }
      footer={
        <button className="btn primary wide big" disabled={!total} onClick={save}>
          {logged ? 'Save changes' : `Add to ${mealName.toLowerCase()}`}
        </button>
      }
    >
      {scanned && (
        <div className="matched">
          <span>Matched from the barcode</span>
          <button onClick={onBetter}>Wrong product?</button>
        </div>
      )}

      <div className="food-hero">
        <FoodPicture food={food} big />
        <div>
          <h3>{food.name}</h3>
          {food.brand && <p>{food.brand}</p>}
        </div>
      </div>

      <section className="card fields">
        <label>
          <span>Serving size</span>
          <select
            value={size}
            onChange={(e) => {
              const next = Number(e.target.value)
              // Switching to single grams keeps the same amount.
              setCount(next === 1 ? total || 100 : 1)
              setSize(next)
            }}
          >
            {servingSizes(food.serving).map((s) => (
              <option key={s.size} value={s.size}>
                {s.label}
              </option>
            ))}
          </select>
        </label>
        <div>
          <span>{size === 1 ? 'Grams or ml' : 'Number of servings'}</span>
          <div className="counter">
            <button onClick={() => bump(-step)} aria-label="Less">
              <Icon name="minus" size={18} />
            </button>
            <NumberInput value={count} onChange={setCount} label={size === 1 ? 'Grams or ml' : 'Number of servings'} />
            <button onClick={() => bump(step)} aria-label="More">
              <Icon name="plus" size={18} />
            </button>
          </div>
        </div>
        <label>
          <span>Meal</span>
          <select value={meal} onChange={(e) => setMeal(e.target.value as Meal)}>
            {MEALS.map((m) => (
              <option key={m.value} value={m.value}>
                {m.label}
              </option>
            ))}
          </select>
        </label>
      </section>

      <section className="card breakdown">
        <Ring parts={SPLIT.map((s) => ({ share: split?.[s.key] ?? 0, color: s.color }))}>
          <strong>{show(eaten.kcal, 'kcal')}</strong>
          <small>kcal</small>
        </Ring>
        {SPLIT.map((s) => (
          <div key={s.key} className="share">
            <em style={{ color: s.color }}>{split ? `${Math.round(split[s.key] * 100)}%` : '—'}</em>
            <strong>
              {show(eaten[s.key], s.key)}
              {eaten[s.key] !== undefined && ' g'}
            </strong>
            <span>
              <i style={{ background: s.color }} />
              {s.label}
            </span>
          </div>
        ))}
      </section>

      <dl className="card facts">
        {NUTRIENTS.slice(4).map((n) => (
          <div key={n.key}>
            <dt>{n.label}</dt>
            <dd>
              {show(eaten[n.key], n.key)}
              {eaten[n.key] !== undefined && ` ${n.unit}`}
            </dd>
          </div>
        ))}
        <div>
          <dt>Total weight</dt>
          <dd>{Math.round(total * 10) / 10} g</dd>
        </div>
      </dl>

      {!hasMacros(food) && <p className="error">Some main values are unknown. Check the packet and add them.</p>}
      {food.source === 'off' && check && (
        <div className="matches">
          <span>Do these match the packet?</span>
          <button aria-pressed={check.matches === true} onClick={() => rate(user, check.code, true)}>
            Yes
          </button>
          <button aria-pressed={check.matches === false} onClick={() => rate(user, check.code, false)}>
            No
          </button>
        </div>
      )}

      <button className="btn soft wide" onClick={onCorrect}>
        Edit the values
      </button>
      {logged && (
        <button className="btn ghost wide danger" onClick={onRemove}>
          Remove from log
        </button>
      )}
    </ScreenPage>
  )
}
